# Edge Intelligence — NVIDIA Jetson Orin Nano

Real-time object detection (YOLOWorld) + on-demand scene understanding (Moondream VLM) running entirely on the edge.

> **License Note:** This component uses [ultralytics](https://github.com/ultralytics/ultralytics) (AGPL-3.0) for YOLOWorld inference. If you distribute modified versions of this code, you must comply with AGPL-3.0 terms. See [THIRD_PARTY_LICENSES.md](../THIRD_PARTY_LICENSES.md) for details.

## Architecture

```
Camera (CSI) → gst-launch (persistent) → JPEG frames → YOLOWorld (real-time) → annotated MJPEG stream
                                                      → Moondream VLM (on-demand) → scene explanation / rule compilation
```

Two-tier inference:
1. **YOLOWorld** — runs every frame, detects objects (excavator, person, truck, etc.), enforces rules. ~200ms/frame on Jetson GPU.
2. **Moondream VLM** (via Ollama) — invoked on-demand to explain scenes or compile natural language into YOLO-enforceable detection rules. Never in the real-time loop.

## Hardware

- **NVIDIA Jetson Orin Nano** (8GB RAM, CUDA 12.6)
- **CSI Camera** (IMX219 or similar, connected via ribbon cable)
- **1TB NVMe SSD** mounted at `/ssd`

## Prerequisites (already installed)

- Ollama with `moondream` model
- Python 3.10 with `ultralytics`, `opencv 4.8`, `requests`, `clip-anytorch`
- GStreamer with `nvarguscamerasrc`

## Quick Start

### From SSH (no GUI needed)

```bash
ssh user@<JETSON_IP>
# password: <your-jetson-password>

pkill -f vision_server; pkill -f gst-launch
sleep 2
sudo systemctl restart nvargus-daemon
sleep 2
nohup python3 /ssd/vision_server.py --port 8080 > /ssd/vision_server.log 2>&1 &

# Verify
curl http://localhost:8080/health
```

### From the Jetson GUI terminal

```bash
pkill -f vision_server; pkill -f gst-launch
sleep 2
sudo systemctl restart nvargus-daemon
sleep 2
python3 /ssd/vision_server.py --port 8080
```

### Access from your laptop

| Endpoint | URL |
|----------|-----|
| Live stream (MJPEG + YOLO boxes) | `http://<JETSON_IP>:8080/stream` |
| Health check | `http://<JETSON_IP>:8080/health` |
| Current detections | `http://<JETSON_IP>:8080/detections` |
| Active rules | `http://<JETSON_IP>:8080/rules` |
| Triggered alerts | `http://<JETSON_IP>:8080/alerts` |
| Explain scene (VLM) | `POST http://<JETSON_IP>:8080/explain` |
| Add detection rule (VLM) | `POST http://<JETSON_IP>:8080/rule` |
| Clear all rules | `DELETE http://<JETSON_IP>:8080/rules` |

### Frontend

Navigate to `/edge` in the Smart Machines app. Enter the Jetson IP, click Connect.

## API Examples

### Explain scene
```bash
curl -X POST http://<JETSON_IP>:8080/explain \
  -H "Content-Type: application/json" \
  -d '{}'
```

### Add a detection rule (natural language → YOLO rule)
```bash
curl -X POST http://<JETSON_IP>:8080/rule \
  -H "Content-Type: application/json" \
  -d '{"rule": "Alert if a person gets close to the excavator"}'
```

### Clear all rules
```bash
curl -X DELETE http://<JETSON_IP>:8080/rules
```

## Detection Classes (YOLOWorld)

The model detects these custom classes via open-vocabulary matching:

- `toy excavator`, `excavator`, `construction vehicle`
- `person`, `hand`
- `truck`, `car`

Classes can be changed in `CUSTOM_CLASSES` in `vision_server.py`.

## Troubleshooting

### Camera failed to open
```bash
sudo systemctl restart nvargus-daemon
sleep 2
# Then retry
```

### Camera buffers exhausted / "not enough buffering"
```bash
sudo reboot
# Wait 30s, then start the server again
```

### Stream works but /health or /detections don't load
The server uses `ThreadingMixIn` — this should not happen. If it does, restart the server.

### Image is upside down
The server applies `cv2.flip(frame, -1)` to correct the CSI camera orientation. If your camera is mounted differently, edit the flip parameter in `vision_server.py`:
- `-1` = flip both axes
- `0` = flip vertically only
- `1` = flip horizontally only

### CUDA errors with YOLOWorld
If you see "CUDA initialization, nvidia driver too old", the pip-installed PyTorch may conflict with the Jetson's CUDA. The server falls back to YOLOv8n automatically.

### Ollama not running
```bash
sudo systemctl start ollama
ollama list  # should show moondream
```

## File Locations on Jetson

| File | Path |
|------|------|
| Vision server | `/ssd/vision_server.py` |
| Server log | `/ssd/vision_server.log` |
| Frame capture dir | `/ssd/frames/` |
| Ollama models | `~/.ollama/models/` |
| YOLO weights | auto-downloaded to working dir |

## Network

The Jetson must be on the same network as your laptop.

| Interface | MAC Address | Notes |
|-----------|-------------|-------|
| WiFi (`wlP1p1s0`) | `f8:3d:c6:56:c8:c1` | Primary — use this to find the Jetson |
| Ethernet (`enP8p1s0`) | `3c:6d:66:b4:57:f8` | Wired fallback |

Default IP: `172.20.10.3` (may change on different networks).

### Finding the Jetson IP

**Option 1 — mDNS (easiest):**
```bash
ping <jetson-hostname>.local
```

**Option 2 — MAC address scan:**
```bash
arp -a | grep "f8:3d:c6:56:c8:c1"
```

**Option 3 — Network scan:**
```bash
nmap -sn 172.20.10.0/24
```

**Option 4 — Phone hotspot:** Connect the Jetson to your phone's WiFi for a predictable IP range.

## Demo Story

1. Show the live stream with YOLO bounding boxes — it detects people, trucks, generic objects
2. Show the excavator — YOLO may misclassify it (e.g. "airplane") because COCO doesn't have excavator
3. Click "Explain Scene" — the VLM (Moondream) correctly identifies "excavator"
4. Add a rule: "Alert if a person gets close to the excavator"
5. The VLM compiles it into a YOLO-enforceable rule
6. Walk into frame — alert fires

**The pitch**: "YOLO doesn't know excavators out of the box. The VLM does. Our training loop on AWS uses the VLM to label images, fine-tunes YOLO on SageMaker, and redeploys to the edge. Next time, YOLO detects excavators natively at 15ms."
