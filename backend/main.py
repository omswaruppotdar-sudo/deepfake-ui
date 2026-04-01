# backend/main.py
import time, sys
from contextlib import asynccontextmanager
from typing import Optional, List
from fastapi import FastAPI, File, UploadFile, HTTPException, Depends, Request, Header, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from loguru import logger
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded
from sqlalchemy import select, func, desc
from sqlalchemy.ext.asyncio import AsyncSession
from pydantic import BaseModel

from config import settings
from database import init_db, get_db, Detection
from model.loader import get_manager
from utils.pipeline import run

logger.remove()
logger.add(sys.stderr, level="INFO", format="{time:HH:mm:ss} | {level} | {message}")
logger.add("./logs/app.log", rotation="10 MB", retention="7 days", level="DEBUG")

ALLOWED_TYPES = {
    "image/jpeg","image/png","image/webp","image/jpg",
    "video/mp4","video/avi","video/quicktime","video/x-msvideo","video/mkv",
}

@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_db()
    mgr = get_manager()
    logger.info(f"Ready — {'Neural' if mgr.neural_mode else 'Forensic'} mode")
    yield

limiter = Limiter(key_func=get_remote_address)
app = FastAPI(title="DeepShield API", version="2.0", lifespan=lifespan)
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)
app.add_middleware(CORSMiddleware, allow_origins=settings.cors_list,
                   allow_credentials=True, allow_methods=["*"], allow_headers=["*"])


# ── Schemas ────────────────────────────────────────────────────────────────

class FrameOut(BaseModel):
    index: int
    fake_probability: float
    label: str
    confidence: float
    face_b64: Optional[str] = None
    signals: dict = {}

class PredictOut(BaseModel):
    uid: str
    label: str
    confidence: float
    fake_probability: float
    frames_analyzed: int
    faces_detected: int
    processing_ms: float
    model_mode: str
    explanation: str
    signals: dict
    video_meta: dict = {}
    frame_results: List[FrameOut] = []
    error: Optional[str] = None

class HistoryOut(BaseModel):
    id: int; uid: str; filename: str; file_type: str
    label: str; confidence: float; fake_probability: float
    frames_analyzed: int; processing_ms: float
    model_mode: str; created_at: str

class StatsOut(BaseModel):
    total: int; fake: int; real: int
    avg_confidence: float; avg_ms: float
    images: int; videos: int; neural_pct: float


# ── Helpers ────────────────────────────────────────────────────────────────

def _admin(x_api_key: Optional[str] = Header(None)):
    if x_api_key != settings.admin_key:
        raise HTTPException(403, "Invalid admin key")
    return x_api_key

def _validate(file: UploadFile, data: bytes):
    if file.content_type not in ALLOWED_TYPES:
        raise HTTPException(400, f"Unsupported type: {file.content_type}")
    if len(data) > settings.max_upload_bytes:
        raise HTTPException(413, f"File too large (max {settings.max_upload_mb} MB)")


# ── Routes ─────────────────────────────────────────────────────────────────

@app.get("/health")
async def health():
    m = get_manager()
    return {"status":"ok","mode":"neural" if m.neural_mode else "forensic",
            "device":m.device_str,"version":"2.0","ts":time.time()}


@app.post("/api/predict", response_model=PredictOut)
@limiter.limit("20/minute")
async def predict(request: Request, file: UploadFile = File(...),
                  db: AsyncSession = Depends(get_db)):

    from predict import predict_image
    import tempfile, os, time

    data = await file.read()

    # SAVE TEMP FILE
    with tempfile.NamedTemporaryFile(delete=False, suffix=".jpg") as f:
        f.write(data)
        temp_path = f.name

    try:
        result = predict_image(temp_path)
    except Exception as e:
        raise HTTPException(500, str(e))
    finally:
        try:
            os.unlink(temp_path)
        except:
            pass

    uid = "direct-" + str(int(time.time()))

    label = result.get("label", "UNKNOWN")
    confidence = float(result.get("confidence", 0))
    fake_probability = float(result.get("fake_probability", 0))

    # ✅ DB SAVE
    db.add(Detection(
        uid=uid,
        filename=file.filename or "unknown",
        file_type="image",
        file_size_kb=round(len(data)/1024, 2),
        label=label,
        confidence=confidence,
        fake_probability=fake_probability,
        frames_analyzed=1,
        faces_detected=1,
        processing_ms=100,
        model_mode="Direct Model",
        explanation="Using predict.py",
    ))

    await db.commit()

    # ✅ RESPONSE
    return PredictOut(
        uid=uid,
        label=label,
        confidence=confidence,
        fake_probability=fake_probability,
        frames_analyzed=1,
        faces_detected=1,
        processing_ms=100,
        model_mode="Direct Model",
        explanation="Using predict.py",
        signals={},
        video_meta={},
        frame_results=[],
        error=None
    )


@app.get("/api/history", response_model=List[HistoryOut])
async def history(page:int=Query(1,ge=1), limit:int=Query(20,le=100),
                  label:Optional[str]=None, file_type:Optional[str]=None,
                  db:AsyncSession=Depends(get_db)):
    q = select(Detection).order_by(desc(Detection.created_at))
    if label: q = q.where(Detection.label == label.upper())
    if file_type: q = q.where(Detection.file_type == file_type.lower())
    q = q.offset((page-1)*limit).limit(limit)
    rows = (await db.execute(q)).scalars().all()
    return [HistoryOut(id=r.id, uid=r.uid, filename=r.filename, file_type=r.file_type,
        label=r.label, confidence=r.confidence, fake_probability=r.fake_probability,
        frames_analyzed=r.frames_analyzed, processing_ms=r.processing_ms,
        model_mode=r.model_mode, created_at=r.created_at.isoformat()) for r in rows]


@app.get("/api/stats", response_model=StatsOut)
async def stats(_=Depends(_admin), db:AsyncSession=Depends(get_db)):
    total = (await db.execute(select(func.count(Detection.id)))).scalar() or 0
    fake  = (await db.execute(select(func.count(Detection.id)).where(Detection.label=="FAKE"))).scalar() or 0
    avg_c = (await db.execute(select(func.avg(Detection.confidence)))).scalar() or 0
    avg_m = (await db.execute(select(func.avg(Detection.processing_ms)))).scalar() or 0
    imgs  = (await db.execute(select(func.count(Detection.id)).where(Detection.file_type=="image"))).scalar() or 0
    neural= (await db.execute(select(func.count(Detection.id)).where(Detection.model_mode.like("%Neural%")))).scalar() or 0
    return StatsOut(total=total, fake=fake, real=total-fake,
        avg_confidence=round(float(avg_c),1), avg_ms=round(float(avg_m),1),
        images=imgs, videos=total-imgs,
        neural_pct=round(neural/total*100,1) if total else 0)


@app.delete("/api/history/{rid}")
async def delete_record(rid:int, _=Depends(_admin), db:AsyncSession=Depends(get_db)):
    row=(await db.execute(select(Detection).where(Detection.id==rid))).scalar_one_or_none()
    if not row: raise HTTPException(404,"Not found")
    await db.delete(row); await db.commit()
    return {"deleted":rid}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host=settings.host, port=settings.port,
                reload=settings.debug, log_level="info")
