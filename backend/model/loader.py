import cv2
import numpy as np
from pathlib import Path
from typing import List, Tuple, Optional
from loguru import logger
from PIL import Image

import torch
import torch.nn as nn
import torchvision.models as models
from torchvision import transforms

from config import settings


# ── MODEL ───────────────────────────────────────────────────────────────

def get_transform():
    return transforms.Compose([
        transforms.ToPILImage(),
        transforms.Resize((224, 224)),
        transforms.ToTensor(),
        transforms.Normalize(
            mean=[0.485, 0.456, 0.406],
            std=[0.229, 0.224, 0.225]
        ),
    ])


# ── MODEL MANAGER ───────────────────────────────────────────────────────

class ModelManager:
    _inst = None

    @classmethod
    def get(cls):
        if cls._inst is None:
            cls._inst = cls()
            cls._inst._load()
        return cls._inst

    def _load(self):
        import torchvision.models as models
        import torch.nn as nn

        self._model = None
        self._transform = get_transform()
        self._device = torch.device("cuda" if torch.cuda.is_available() else "cpu")

        weights_path = Path(settings.model_path)

        if weights_path.exists():
            try:
                logger.info(f"🔥 Loading YOUR model: {weights_path}")

                # ✅ MATCH YOUR TRAINED MODEL
                model = models.resnet18()
                model.fc = nn.Linear(model.fc.in_features, 2)

                # ✅ LOAD WEIGHTS
                state = torch.load(weights_path, map_location=self._device)
                model.load_state_dict(state)

                model.to(self._device)
                model.eval()

                self._model = model
                self._neural = True

                logger.info("✅ YOUR MODEL LOADED SUCCESSFULLY")

            except Exception as e:
                logger.error(f"❌ Model load failed: {e}")
                self._neural = False
        else:
            logger.warning("❌ No weights found → fallback disabled")
            self._neural = False

    @property
    def neural_mode(self):
        return self._neural

    @property
    def device_str(self):
        return str(self._device)

    # ── MAIN PREDICT ────────────────────────────────────────────────────

    def predict_batch(self, faces: List[np.ndarray]) -> List[Tuple[float, dict]]:
        if not faces:
            return []

        results = []

        for face in faces:
            img = Image.fromarray(face)

            # 🔥 MULTI VIEW (SAME AS YOUR OLD CODE)
            images = [
                img,
                img.transpose(Image.FLIP_LEFT_RIGHT),
                img.rotate(5),
            ]

            fake_scores = []
            real_scores = []

            for im in images:
                tensor = self._transform(im).unsqueeze(0).to(self._device)

                with torch.no_grad():
                    outputs = self._model(tensor)

                    # ✅ SOFTMAX (CORRECT)
                    probs = torch.softmax(outputs, dim=1)

                fake_scores.append(probs[0][1].item())
                real_scores.append(probs[0][0].item())

            # 🔥 AVERAGE
            fake_prob = sum(fake_scores) / len(fake_scores)
            real_prob = sum(real_scores) / len(real_scores)

            print("🔥 DEBUG → FAKE:", fake_prob, "REAL:", real_prob)

            results.append((fake_prob, {
                "fake": round(fake_prob, 4),
                "real": round(real_prob, 4)
            }))

        return results


_mgr: Optional[ModelManager] = None


def get_manager() -> ModelManager:
    global _mgr
    if _mgr is None:
        _mgr = ModelManager.get()
    return _mgr