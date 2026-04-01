# 🛡️ DeepShield — Futuristic Deepfake Detection System

## Folder Structure

```
deepfake-ui/
├── backend/
│   ├── main.py                   ← FastAPI app
│   ├── config.py                 ← Settings (env-based)
│   ├── database.py               ← SQLite detection log
│   ├── requirements.txt
│   ├── Dockerfile
│   ├── .env.example
│   ├── model/
│   │   ├── loader.py             ← YOUR model loads here
│   │   └── weights/              ← PUT YOUR .pth FILE HERE
│   └── utils/
│       ├── vision.py             ← MTCNN + frame extraction
│       └── pipeline.py           ← Inference orchestration
│
├── frontend/
│   ├── src/
│   │   ├── App.js                ← Routing + HUD navbar
│   │   ├── index.css             ← Full futuristic design system
│   │   ├── pages/
│   │   │   ├── DetectPage.js     ← Upload + radar scan + result
│   │   │   ├── HistoryPage.js    ← Detection log table
│   │   │   └── AdminPage.js      ← Stats dashboard
│   │   ├── components/detection/
│   │   │   ├── RadarChart.js     ← Signal breakdown bars
│   │   │   ├── ConfBar.js        ← Confidence meter
│   │   │   └── FrameGrid.js      ← Frame gallery + lightbox
│   │   └── services/api.js
│   └── package.json
│
└── docker-compose.yml
```

---

## ⚡ Quick Start

### Step 1 — Add your model weights

Copy your trained `.pth` file into:
```
backend/model/weights/your_model.pth
```

### Step 2 — Configure environment

```bash
cd backend
cp .env.example .env
```

Edit `.env` to match your model:
```env
MODEL_PATH=./model/weights/your_model.pth
MODEL_ARCH=efficientnet_b4    # change if you used a different arch
FAKE_THRESHOLD=0.50           # tune for your model
```

### Step 3 — Start backend

```bash
pip install -r requirements.txt
python main.py
# → http://localhost:8000
# → http://localhost:8000/docs  (Swagger UI)
```

You'll see one of:
```
✅ Neural mode — efficientnet_b4 on cuda    ← your model loaded
✅ Forensic mode (12 signals)               ← no weights found
```

### Step 4 — Start frontend

```bash
cd frontend
npm install
npm start
# → http://localhost:3000
```

---

## 🧠 Connecting Your Model

The loader supports any model saved as a PyTorch state dict.

### If your model uses EfficientNet-B4 (standard)
```env
MODEL_ARCH=efficientnet_b4
```
Works out of the box.

### If your model uses a different architecture
Change `MODEL_ARCH` to any valid `timm` model name:
```env
MODEL_ARCH=xception
MODEL_ARCH=efficientnet_b7
MODEL_ARCH=resnet50
MODEL_ARCH=vit_base_patch16_224
```

### If your model outputs softmax (2 classes) instead of sigmoid
Edit `backend/model/loader.py`, find the `_run_neural` method and uncomment:
```python
# probs = torch.softmax(logits, dim=1)[:, 1].cpu().numpy()
```

### If your model was saved with a different key
The loader tries these automatically:
- `model_state_dict` (standard checkpoint)
- `state_dict` (Lightning / HuggingFace style)
- Raw state dict (direct `torch.save(model.state_dict(), ...)`)

### If your model needs different preprocessing
Edit `get_transform()` in `backend/model/loader.py`:
```python
def get_transform(img_size=224):
    return transforms.Compose([
        transforms.ToPILImage(),
        transforms.Resize((img_size, img_size)),
        transforms.ToTensor(),
        transforms.Normalize(mean=[...], std=[...]),  # ← change here
    ])
```

---

## 🎛️ Tuning the Threshold

If your model is marking too many real images as fake, **raise** the threshold:
```env
FAKE_THRESHOLD=0.60
```

If it's missing obvious deepfakes, **lower** it:
```env
FAKE_THRESHOLD=0.40
```

---

## 🐳 Docker

```bash
docker-compose up --build
# Frontend → http://localhost:3000
# Backend  → http://localhost:8000
```

---

## 🌐 API

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Status + model mode |
| POST | `/api/predict` | Upload file → detection result |
| GET | `/api/history` | Detection log (paginated) |
| GET | `/api/stats` | Platform stats (needs X-Api-Key) |
| DELETE | `/api/history/{id}` | Delete record (needs X-Api-Key) |

**Example:**
```bash
curl -X POST http://localhost:8000/api/predict \
  -F "file=@photo.jpg"
```

---

## 🔑 Admin Panel

- URL: `http://localhost:3000/admin`
- Default key: `change-me-in-production` (set in `.env` → `ADMIN_KEY`)
