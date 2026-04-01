# backend/utils/vision.py
import cv2
import numpy as np
from pathlib import Path
from typing import List, Tuple
from loguru import logger

try:
    from facenet_pytorch import MTCNN
    import torch
    MTCNN_OK = True
except ImportError:
    MTCNN_OK = False

from config import settings


class FaceDetector:
    def __init__(self):
        self._mtcnn = None
        self._haar = None
        if MTCNN_OK:
            try:
                dev = "cuda" if torch.cuda.is_available() else "cpu"
                self._mtcnn = MTCNN(
                    image_size=224, margin=20, min_face_size=40,
                    thresholds=[0.6, 0.7, 0.7], keep_all=True,
                    device=dev, post_process=False,
                )
                logger.info("✅ MTCNN face detector")
            except Exception as e:
                logger.warning(f"MTCNN failed: {e}")
        if self._mtcnn is None:
            casc = cv2.data.haarcascades + "haarcascade_frontalface_default.xml"
            self._haar = cv2.CascadeClassifier(casc)
            logger.info("Using Haar cascade face detector")

    def detect(self, bgr: np.ndarray, max_faces=2) -> List[Tuple[np.ndarray, float]]:
        if self._mtcnn:
            return self._mtcnn_detect(bgr, max_faces)
        return self._haar_detect(bgr, max_faces)

    def _mtcnn_detect(self, bgr, max_faces):
        rgb = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)
        try:
            boxes, probs, _ = self._mtcnn.detect(rgb, landmarks=True)
        except Exception:
            boxes, probs = None, None
        if boxes is None or len(boxes) == 0:
            return self._full_frame(bgr)
        results = []
        h, w = bgr.shape[:2]
        for box, prob in zip(boxes[:max_faces], probs[:max_faces]):
            if prob < 0.85: continue
            x1,y1,x2,y2 = [int(v) for v in box]
            m = int((x2-x1)*0.12)
            x1,y1,x2,y2 = max(0,x1-m),max(0,y1-m),min(w,x2+m),min(h,y2+m)
            crop = rgb[y1:y2, x1:x2]
            if crop.size == 0: continue
            results.append((cv2.resize(crop,(224,224)), float(prob)))
        return results or self._full_frame(bgr)

    def _haar_detect(self, bgr, max_faces):
        gray = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY)
        faces = self._haar.detectMultiScale(gray, 1.1, 5, minSize=(60,60))
        if len(faces) == 0:
            return self._full_frame(bgr)
        rgb = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)
        results = []
        for x,y,w,h in sorted(faces, key=lambda f: f[2]*f[3], reverse=True)[:max_faces]:
            m = int(min(w,h)*0.12)
            x1,y1 = max(0,x-m), max(0,y-m)
            x2,y2 = min(bgr.shape[1],x+w+m), min(bgr.shape[0],y+h+m)
            crop = rgb[y1:y2, x1:x2]
            if crop.size == 0: continue
            results.append((cv2.resize(crop,(224,224)), 0.85))
        return results or self._full_frame(bgr)

    @staticmethod
    def _full_frame(bgr):
        rgb = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)
        return [(cv2.resize(rgb,(224,224)), 0.5)]


def extract_frames(path: str, max_frames: int = 32) -> Tuple[List[np.ndarray], dict]:
    cap = cv2.VideoCapture(path)
    if not cap.isOpened():
        return [], {}
    total = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    fps   = cap.get(cv2.CAP_PROP_FPS) or 25.
    w     = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    h_px  = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    meta  = {"total_frames": total, "fps": round(fps,2),
             "duration_s": round(total/fps,2) if fps>0 else 0,
             "resolution": f"{w}×{h_px}"}
    if total <= 0:
        cap.release(); return [], meta
    indices = np.linspace(0, total-1, min(max_frames, total), dtype=int)
    frames = []
    for idx in indices:
        cap.set(cv2.CAP_PROP_POS_FRAMES, int(idx))
        ret, frame = cap.read()
        if ret and frame is not None:
            frames.append(frame)
    cap.release()
    meta["extracted"] = len(frames)
    return frames, meta


def annotate(bgr: np.ndarray, label: str, conf: float) -> np.ndarray:
    out = bgr.copy()
    color = (0,210,90) if label=="REAL" else (30,30,220)
    text = f"{label} {conf:.0%}"
    cv2.putText(out, text, (8,28), cv2.FONT_HERSHEY_SIMPLEX, 0.8, color, 2)
    return out


_detector = None
def get_detector() -> FaceDetector:
    global _detector
    if _detector is None:
        _detector = FaceDetector()
    return _detector
