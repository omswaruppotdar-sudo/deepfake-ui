# backend/utils/pipeline.py
import uuid, time, base64, tempfile, os
from pathlib import Path
from typing import List, Optional
import numpy as np
import cv2
from loguru import logger
from predict import predict_image, predict_video

from config import settings
from model.loader import get_manager
from utils.vision import get_detector, extract_frames, annotate


FORENSIC_THRESH = 0.33
NEURAL_THRESH   = 0.60


class FrameResult:
    __slots__ = ["idx","fake_prob","label","conf","b64","signals"]
    def __init__(self, idx, fake_prob, label, conf, b64=None, signals=None):
        self.idx=idx; self.fake_prob=fake_prob; self.label=label
        self.conf=conf; self.b64=b64; self.signals=signals or {}


class Result:
    def __init__(self):
        self.uid           = str(uuid.uuid4())
        self.label         = "UNKNOWN"
        self.confidence    = 0.0
        self.fake_prob_pct = 0.0
        self.frames        = 0
        self.faces         = 0
        self.ms            = 0.0
        self.model_mode    = ""
        self.explanation   = ""
        self.signals       = {}
        self.video_meta    = {}
        self.frame_results: List[FrameResult] = []
        self.error: Optional[str] = None


def _thresh(neural: bool) -> float:
    return NEURAL_THRESH if neural else FORENSIC_THRESH


def _aggregate(probs, neural):
    # If no predictions
    if not probs:
        return 0.2, "REAL", 80.0

    arr = np.array(probs)

    # Remove outliers (same as before)
    k = max(1, len(arr)//7) if len(arr) >= 6 else 0
    trimmed = np.sort(arr)[k:len(arr)-k] if k else arr

    # Weighted average
    avg = 0.55 * float(np.mean(trimmed)) + 0.45 * float(np.median(arr))

    # 🔥 IMPORTANT: interpret probabilities
    fake_prob = avg
    real_prob = 1 - avg

    # 🔥 YOUR OLD LOGIC (MATCHED EXACTLY)
    if real_prob > 0.6:
        label = "REAL"
        confidence = real_prob
    elif fake_prob > 0.6:
        label = "FAKE"
        confidence = fake_prob
    else:
        label = "UNCERTAIN"
        confidence = max(fake_prob, real_prob)

    # Convert to percentage
    conf = float(np.clip(confidence * 100, 50.0, 99.9))

    return float(fake_prob), label, round(conf, 1)


def _explain(label, conf, sigs, neural):
    src = "Neural classifier" if neural else "Forensic analysis"
    sig_names = {
        "laplacian":"over-smoothed face","frequency":"GAN spectral artifact",
        "noise":"PRNU noise mismatch","checkerboard":"upsampling artifact",
        "texture":"unnatural skin texture","eye":"eye synthesis failure",
        "color":"color channel anomaly","gradient":"gradient direction anomaly",
        "neural":"neural classifier score",
    }
    if label=="FAKE":
        if conf>=85:
            top = sorted(sigs.items(),key=lambda x:x[1],reverse=True)[:2]
            detail = " + ".join(sig_names.get(k,k) for k,v in top if v>0.25)
            return f"{src} — {detail}" if detail else "Multiple manipulation indicators"
        if conf>=65: return f"{src} — manipulation indicators detected"
        return "Borderline — possible manipulation, review recommended"
    if conf>=80: return "No significant manipulation artifacts detected"
    return "Probably authentic — signals within natural variation"


def _b64(face_rgb, label, conf):
    bgr = cv2.cvtColor(face_rgb, cv2.COLOR_RGB2BGR)
    ann = annotate(bgr, label, conf/100.)
    _, buf = cv2.imencode(".jpg", ann, [cv2.IMWRITE_JPEG_QUALITY, 82])
    return base64.b64encode(buf).decode()


async def run(file_bytes: bytes, filename: str, ctype: str) -> Result:
    res = Result(); t0 = time.perf_counter()
    suffix = Path(filename).suffix.lower() or ".bin"
    is_video = ctype.startswith("video/")
    with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as f:
        f.write(file_bytes); tmp = f.name
    try:
        if is_video: await _video(tmp, res)
        else:        await _image(tmp, res)
    finally:
        try: os.unlink(tmp)
        except: pass
    m = get_manager()
    res.ms       = round((time.perf_counter()-t0)*1000, 1)
    res.model_mode = "Neural EfficientNet" if m.neural_mode else "Forensic Engine"
    res.explanation = _explain(res.label, res.confidence, res.signals, m.neural_mode)
    logger.info(f"[{res.uid[:8]}] {res.label} {res.confidence:.1f}% {res.ms:.0f}ms")
    return res


async def _image(path, res):
    try:
        output = predict_image(path)

        res.label = output["label"]
        res.confidence = output["confidence"]
        res.fake_prob_pct = output["fake_probability"]

        res.frames = 1
        res.faces = 1
        res.signals = {}
        res.frame_results = []
        res.model_mode = "Your ResNet Model"

    except Exception as e:
        res.error = str(e)


async def _video(path, res):
    try:
        output = predict_video(path)

        res.label = output["label"]
        res.confidence = output["confidence"]
        res.fake_prob_pct = output["fake_probability"]

        res.frames = output.get("frames_analyzed", 0)
        res.faces = output.get("faces_detected", 0)
        res.signals = {}
        res.frame_results = []

    except Exception as e:
        res.error = str(e)
