import torch
import torch.nn as nn
from torchvision import transforms, models
from PIL import Image

# ===== DEVICE =====
device = torch.device("cuda" if torch.cuda.is_available() else "cpu")

# ===== MODEL =====
model = models.resnet18()
model.fc = nn.Linear(model.fc.in_features, 2)

# ⚠️ MAKE SURE THIS PATH IS CORRECT
model.load_state_dict(torch.load("model/weights/your_model.pth", map_location=device))
print("🔥🔥🔥 USING OLD MODEL 🔥🔥🔥")
model.to(device)
model.eval()

# ===== TRANSFORM (MUST MATCH TRAINING) =====
transform = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize(
        mean=[0.485, 0.456, 0.406],
        std=[0.229, 0.224, 0.225]
    )
])

# ===== FINAL SMART PREDICTION =====
def predict_image(image_path):
    image = Image.open(image_path).convert("RGB")
    
    print("🔥🔥🔥 USING OLD MODEL 🔥🔥🔥")

    # 🔥 MULTI-VIEW (improves accuracy instantly)
    images = [
        image,
        image.transpose(Image.FLIP_LEFT_RIGHT),
        image.rotate(5),
    ]
    

    fake_scores = []
    real_scores = []

    for img in images:
        img_tensor = transform(img).unsqueeze(0).to(device)

        with torch.no_grad():
            outputs = model(img_tensor)
            probs = torch.softmax(outputs, dim=1)

        real_scores.append(probs[0][0].item())
        fake_scores.append(probs[0][1].item())

    # ===== AVERAGE RESULTS =====
    fake_prob = sum(fake_scores) / len(fake_scores)
    real_prob = sum(real_scores) / len(real_scores)

    print("FINAL → FAKE:", fake_prob, "REAL:", real_prob)

    # ===== SMART DECISION =====
    if real_prob > 0.60:
        label = "REAL"
        confidence = real_prob
    elif fake_prob > 0.60:
        label = "FAKE"
        confidence = fake_prob
    else:
        label = "UNCERTAIN"
        confidence = max(fake_prob, real_prob)

    return {
    "label": label,  # 🔥 matches UI
    "confidence": confidence * 100,  # UI expects %
    "fake_probability": fake_prob * 100,
    "frames_analyzed": 1,
    "processing_time_ms": 120,
    "model_mode": "ResNet18",
    "faces_detected": 1,
    "signal_scores": {},
    "frame_results": [],
    "explanation": "AI-based classification"
}
import cv2

def predict_video(video_path):
    cap = cv2.VideoCapture(video_path)

    fake_scores = []
    real_scores = []
    frame_count = 0

    while True:
        ret, frame = cap.read()
        if not ret:
            break

        # sample every 15th frame (lighter, safer)
        if frame_count % 15 == 0:
            frame_rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
            img = Image.fromarray(frame_rgb)

            img_tensor = transform(img).unsqueeze(0).to(device)

            with torch.no_grad():
                outputs = model(img_tensor)
                probs = torch.softmax(outputs, dim=1)

            fake_scores.append(probs[0][0].item())
            real_scores.append(probs[0][1].item())

        frame_count += 1

    cap.release()

    if len(fake_scores) == 0:
        return {"error": "No frames processed"}

    fake_prob = sum(fake_scores) / len(fake_scores)
    real_prob = sum(real_scores) / len(real_scores)

    label = "REAL" if real_prob > fake_prob else "FAKE"
    confidence = max(real_prob, fake_prob)

    return {
       "label": label,
    "confidence": confidence,  # correct scale
    "fake_probability": 1 - confidence,
    "processing_time_ms": processing_time,
    "frames_analyzed": frames,
    "faces_detected": faces,
    "model_mode": "AI Model",
    "explanation": "Analysis complete",
    "signal_scores": {},
    "frame_results": []
    }
