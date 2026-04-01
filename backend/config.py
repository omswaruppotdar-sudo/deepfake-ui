# backend/config.py
from pydantic_settings import BaseSettings
from typing import List
import os


class Settings(BaseSettings):
    port: int = 8000
    host: str = "0.0.0.0"
    debug: bool = False

    # Model
    model_path: str = "./model/weights/your_model.pth"
    model_arch: str = "efficientnet_b4"
    device: str = "auto"
    batch_size: int = 8
    max_frames: int = 32
    fake_threshold: float = 0.50

    # Upload
    max_upload_mb: int = 200
    upload_dir: str = "./uploads"

    # Security
    admin_key: str = "change-me-in-production"
    cors_origins: str = "http://localhost:3000,http://localhost:5173"

    @property
    def cors_list(self) -> List[str]:
        return [o.strip() for o in self.cors_origins.split(",")]

    @property
    def max_upload_bytes(self) -> int:
        return self.max_upload_mb * 1024 * 1024

    class Config:
        env_file = ".env"
        case_sensitive = False


settings = Settings()
os.makedirs(settings.upload_dir, exist_ok=True)
os.makedirs("./model/weights", exist_ok=True)
os.makedirs("./logs", exist_ok=True)
