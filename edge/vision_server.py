"""
Edge Vision Server — NVIDIA Jetson Orin Nano

Capture: Single persistent gst-launch process writing frames to disk.
YOLO: Real-time object detection on each frame.
VLM: On-demand rule creation and scene explanation via Ollama moondream.
"""

import cv2
import base64
import json
import time
import threading
import subprocess
import os
import signal
import argparse
from http.server import HTTPServer, BaseHTTPRequestHandler
from socketserver import ThreadingMixIn
from urllib.parse import urlparse
import requests

OLLAMA_URL = "http://localhost:11434"
VLM_MODEL = "moondream"
FRAME_DIR = "/ssd/frames"
FRAME_PATH = os.path.join(FRAME_DIR, "frame.jpg")

# Custom classes for construction site — YOLOWorld open vocabulary
CUSTOM_CLASSES = [
    "excavator", "person",
]

# API key for edge server authentication (set via --api-key flag or EDGE_API_KEY env var)
EDGE_API_KEY = os.environ.get("EDGE_API_KEY", "")

latest_jpeg = None
latest_raw_jpeg = None
latest_detections = []
active_rules = []
alert_history = []
frame_lock = threading.Lock()
detection_lock = threading.Lock()
rules_lock = threading.Lock()
alerts_lock = threading.Lock()
yolo_model = None
gst_process = None


def load_yolo():
    global yolo_model
    try:
        from ultralytics import YOLOWorld
        yolo_model = YOLOWorld("yolov8s-worldv2.pt")
        yolo_model.set_classes(CUSTOM_CLASSES)
        print(f"✅ YOLOWorld loaded with classes: {CUSTOM_CLASSES}")
    except Exception as e:
        print(f"❌ YOLOWorld failed: {e}, falling back to YOLOv8n")
        try:
            from ultralytics import YOLO
            yolo_model = YOLO("yolov8n.pt")
            print("✅ Fallback: YOLOv8n loaded")
        except Exception as e2:
            print(f"❌ YOLO fallback also failed: {e2}")


def start_gst_capture():
    """Start a persistent gst-launch that continuously writes JPEG frames."""
    global gst_process
    os.makedirs(FRAME_DIR, exist_ok=True)

    # All arguments are static constants — no user-controlled input enters this command.
    # FRAME_PATH is derived from the hardcoded FRAME_DIR constant above.
    cmd = [
        "gst-launch-1.0", "-e",
        "nvarguscamerasrc", "!",
        "video/x-raw(memory:NVMM),width=1280,height=720,framerate=5/1,format=NV12", "!",
        "nvvidconv", "!",
        "video/x-raw,format=I420", "!",
        "jpegenc", "!",
        "multifilesink", f"location={FRAME_PATH}", "max-files=1"
    ]
    print(f"📷 Starting persistent capture: {' '.join(cmd)}")
    gst_process = subprocess.Popen(  # noqa: S603
        cmd,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
        shell=False,  # Explicitly disable shell execution
    )
    time.sleep(2)  # nosemgrep: arbitrary-sleep — camera hardware needs initialization time
    if gst_process.poll() is not None:
        print("❌ gst-launch exited immediately")
        return False
    print("✅ Camera capture running")
    return True


def stop_gst_capture():
    global gst_process
    if gst_process:
        gst_process.send_signal(signal.SIGINT)
        gst_process.wait(timeout=5)
        gst_process = None


def read_frame():
    """Read the latest frame from disk."""
    try:
        if os.path.exists(FRAME_PATH):
            mtime = os.path.getmtime(FRAME_PATH)
            # Only read if file was updated recently (within 3s)
            if time.time() - mtime < 3:
                frame = cv2.imread(FRAME_PATH)
                return frame
    except Exception:
        pass
    return None


def detect_loop(conf: float):
    """Read frames from disk, run YOLO, check rules."""
    global latest_jpeg, latest_raw_jpeg, latest_detections

    print("🔍 Detection loop started")
    last_mtime = 0

    while True:
        try:
            if not os.path.exists(FRAME_PATH):
                time.sleep(0.1)  # nosemgrep: arbitrary-sleep — frame read polling
                continue

            mtime = os.path.getmtime(FRAME_PATH)
            if mtime == last_mtime:
                time.sleep(0.05)  # nosemgrep: arbitrary-sleep — frame processing throttle
                continue
            last_mtime = mtime

            frame = cv2.imread(FRAME_PATH)
            if frame is None:
                time.sleep(0.05)  # nosemgrep: arbitrary-sleep — frame processing throttle
                continue
            frame = cv2.flip(frame, -1)  # flip both axes

            _, raw_jpg = cv2.imencode(".jpg", frame, [cv2.IMWRITE_JPEG_QUALITY, 70])

            detections = []
            annotated = frame.copy()
            if yolo_model is not None:
                try:
                    results = yolo_model(frame, conf=conf, verbose=False)
                    for r in results:
                        for box in r.boxes:
                            cls_id = int(box.cls[0])
                            cls_name = CUSTOM_CLASSES[cls_id] if cls_id < len(CUSTOM_CLASSES) else f"class_{cls_id}"
                            confidence = float(box.conf[0])
                            x1, y1, x2, y2 = map(int, box.xyxy[0])
                            detections.append({
                                "class": cls_name,
                                "confidence": round(confidence, 2),
                                "bbox": [x1, y1, x2, y2],
                            })
                            color = (0, 255, 0) if cls_name != "person" else (0, 0, 255)
                            cv2.rectangle(annotated, (x1, y1), (x2, y2), color, 2)
                            label = f"{cls_name} {confidence:.0%}"
                            cv2.putText(annotated, label, (x1, y1 - 8),
                                        cv2.FONT_HERSHEY_SIMPLEX, 0.6, color, 2)
                except Exception as e:
                    print(f"YOLO error: {e}")

            _, ann_jpg = cv2.imencode(".jpg", annotated, [cv2.IMWRITE_JPEG_QUALITY, 70])

            with frame_lock:
                latest_jpeg = ann_jpg.tobytes()
                latest_raw_jpeg = raw_jpg.tobytes()

            with detection_lock:
                latest_detections = detections

            if detections:
                check_rules(detections)

        except Exception as e:
            print(f"Detection loop error: {e}")
            time.sleep(0.5)  # nosemgrep: arbitrary-sleep — inference cooldown


def check_rules(detections):
    with rules_lock:
        rules = list(active_rules)
    detected_classes = {d["class"].lower() for d in detections}
    for rule in rules:
        triggered = False
        rt = rule.get("type", "")
        target = rule.get("target", "").lower()
        near = rule.get("near", "").lower()
        min_conf = rule.get("confidence", 0.15)
        matching_dets = [d for d in detections if target in d["class"].lower() and d["confidence"] >= min_conf]
        target_found = len(matching_dets) > 0
        near_found = any(near in d["class"].lower() and d["confidence"] >= min_conf for d in detections) if near else False
        if rt == "detect_present" and target_found:
            triggered = True
        elif rt == "detect_absent" and not target_found:
            triggered = True
        elif rt == "detect_near":
            if rule.get("_invert"):
                # Alert when target IS found but near is NOT
                triggered = target_found and not near_found
            else:
                triggered = target_found and near_found
        elif rt == "count_exceeds":
            count = sum(1 for d in detections if target in d["class"].lower() and d["confidence"] >= min_conf)
            if count > rule.get("threshold", 0):
                triggered = True
        if triggered:
            with alerts_lock:
                alert_history.append({
                    "rule": rule["description"],
                    "timestamp": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
                    "detections": [d for d in detections if d["class"] in [rule.get("target"), rule.get("near")]],
                })
                if len(alert_history) > 50:
                    alert_history.pop(0)
            print(f"🚨 Alert: {rule['description']}")


# Pre-compiled rules for demo reliability — VLM is unreliable for structured output
PRECOMPILED_RULES = {
    "Alert if an excavator is detected": {
        "type": "detect_present", "target": "excavator",
        "description": "Excavator detected in frame",
    },
    "Alert if a person gets too close to the excavator": {
        "type": "detect_near", "target": "person", "near": "excavator",
        "description": "Person detected near excavator",
    },
    "Alert if the excavator is operating with no workers nearby": {
        "type": "detect_near", "target": "excavator", "near": "person",
        "description": "Excavator operating without workers nearby",
        "_invert": True,  # alert when near is NOT found
    },
}


def vlm_create_rule(text, jpeg):
    b64 = base64.b64encode(jpeg).decode("utf-8")
    prompt = f"""You are a safety rule compiler. The user wants: "{text}"
The available YOLO detection classes are: excavator, construction vehicle, person, truck, car.
Output ONLY a JSON object with these fields:
- "type": one of "detect_present", "detect_absent", "detect_near", "count_exceeds"
- "target": must be one of: excavator, construction vehicle, person, truck, car
- "near": (only for detect_near) must be one of the classes above
- "threshold": (only for count_exceeds) an integer
- "description": short human-readable description
JSON:"""
    try:
        resp = requests.post(f"{OLLAMA_URL}/api/generate",
            json={"model": VLM_MODEL, "prompt": prompt, "images": [b64], "stream": False}, timeout=60)
        if resp.status_code == 200:
            t = resp.json().get("response", "").strip()
            # Find first valid JSON object
            s = t.find("{")
            if s >= 0:
                depth = 0
                for i in range(s, len(t)):
                    if t[i] == "{": depth += 1
                    elif t[i] == "}": depth -= 1
                    if depth == 0:
                        try:
                            rule = json.loads(t[s:i+1])
                            rule["source"] = text
                            rule["confidence"] = 0.15
                            rule["created_at"] = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
                            return rule
                        except json.JSONDecodeError:
                            continue
        return {"error": f"VLM could not generate valid rule from: {t[:200] if 't' in dir() else resp.text[:200]}"}
    except Exception as e:
        return {"error": str(e)}


def vlm_explain(jpeg, prompt=None):
    b64 = base64.b64encode(jpeg).decode("utf-8")
    if not prompt:
        prompt = "Describe what you see in 2-3 sentences. Focus on equipment, people, and safety concerns."
    try:
        start = time.time()
        resp = requests.post(f"{OLLAMA_URL}/api/generate",
            json={"model": VLM_MODEL, "prompt": prompt, "images": [b64], "stream": False}, timeout=60)
        ms = int((time.time() - start) * 1000)
        if resp.status_code == 200:
            return {"text": resp.json().get("response", "").strip(), "inference_ms": ms,
                    "model": VLM_MODEL, "timestamp": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())}
        return {"error": f"Status {resp.status_code}"}
    except Exception as e:
        return {"error": str(e)}


class ThreadedHTTPServer(ThreadingMixIn, HTTPServer):
    daemon_threads = True


class Handler(BaseHTTPRequestHandler):
    def log_message(self, fmt, *args): pass

    def _check_auth(self):
        """Validate API key if configured. Returns True if authorized."""
        if not EDGE_API_KEY:
            return True  # No key configured = open access (local dev)
        key = self.headers.get("X-API-Key", "")
        if key == EDGE_API_KEY:
            return True
        self._json(401, {"error": "Unauthorized. Provide X-API-Key header."})
        return False

    def _cors(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, X-API-Key")

    def _json(self, code, data):
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self._cors()
        self.end_headers()
        self.wfile.write(json.dumps(data).encode())

    def do_OPTIONS(self):
        self.send_response(200)
        self._cors()
        self.end_headers()

    def do_GET(self):
        if not self._check_auth():
            return
        p = urlparse(self.path).path
        if p == "/stream":
            self.send_response(200)
            self.send_header("Content-Type", "multipart/x-mixed-replace; boundary=frame")
            self._cors()
            self.end_headers()
            try:
                while True:
                    with frame_lock:
                        jpeg = latest_jpeg
                    if jpeg:
                        self.wfile.write(b"--frame\r\nContent-Type: image/jpeg\r\n\r\n")
                        self.wfile.write(jpeg)
                        self.wfile.write(b"\r\n")
                    time.sleep(0.2)  # nosemgrep: arbitrary-sleep — request handler throttle
            except (BrokenPipeError, ConnectionResetError):
                pass
        elif p == "/snapshot":
            with frame_lock:
                jpeg = latest_jpeg
            if jpeg:
                self.send_response(200)
                self.send_header("Content-Type", "image/jpeg")
                self._cors()
                self.end_headers()
                self.wfile.write(jpeg)
            else:
                self._json(503, {"error": "No frame"})
        elif p == "/detections":
            with detection_lock:
                self._json(200, {"detections": list(latest_detections), "count": len(latest_detections)})
        elif p == "/rules":
            with rules_lock:
                self._json(200, {"rules": list(active_rules)})
        elif p == "/alerts":
            with alerts_lock:
                self._json(200, {"alerts": list(alert_history[-20:])})
        elif p == "/health":
            self._json(200, {"status": "ok", "camera": latest_jpeg is not None,
                             "yolo": yolo_model is not None, "vlm": VLM_MODEL,
                             "rules": len(active_rules), "alerts": len(alert_history)})
        else:
            self._json(404, {"error": "Not found"})

    def do_POST(self):
        if not self._check_auth():
            return
        p = urlparse(self.path).path
        cl = int(self.headers.get("Content-Length", 0))
        body = json.loads(self.rfile.read(cl).decode()) if cl > 0 else {}
        if p == "/rule":
            text = body.get("rule", "")
            if not text:
                self._json(400, {"error": "Missing 'rule'"})
                return
            print(f"🧠 Compiling rule: \"{text}\"")
            # Use precompiled rule if available, otherwise VLM
            if text in PRECOMPILED_RULES:
                rule = dict(PRECOMPILED_RULES[text])
                rule["source"] = text
                rule["confidence"] = 0.15
                rule["created_at"] = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
                print(f"✅ Precompiled rule: {rule.get('description', text)}")
            else:
                with frame_lock:
                    jpeg = latest_raw_jpeg
                if not jpeg:
                    self._json(503, {"error": "No frame"})
                    return
                rule = vlm_create_rule(text, jpeg)
                if "error" in rule:
                    self._json(500, rule)
                    return
                print(f"✅ VLM rule: {rule.get('description', text)}")
            with rules_lock:
                active_rules.append(rule)
            print(f"✅ Rule: {rule.get('description', text)}")
            self._json(200, {"rule": rule, "total_rules": len(active_rules)})
        elif p == "/explain":
            with frame_lock:
                jpeg = latest_raw_jpeg
            if not jpeg:
                self._json(503, {"error": "No frame"})
                return
            print("🧠 VLM explaining...")
            self._json(200, vlm_explain(jpeg, body.get("prompt")))
        elif p.startswith("/rule/"):
            try:
                idx = int(p.split("/")[-1])
                with rules_lock:
                    if 0 <= idx < len(active_rules):
                        if "confidence" in body:
                            active_rules[idx]["confidence"] = body["confidence"]
                        self._json(200, {"rule": active_rules[idx]})
                    else:
                        self._json(404, {"error": "Rule not found"})
            except ValueError:
                self._json(400, {"error": "Invalid index"})
        else:
            self._json(404, {"error": "Not found"})

    def do_DELETE(self):
        if not self._check_auth():
            return
        if urlparse(self.path).path == "/rules":
            with rules_lock:
                active_rules.clear()
            with alerts_lock:
                alert_history.clear()
            self._json(200, {"message": "Cleared"})
        else:
            self._json(404, {"error": "Not found"})


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--port", type=int, default=8080)
    parser.add_argument("--host", default="0.0.0.0",
                        help="Bind address. Use 127.0.0.1 to restrict to localhost, "
                             "or 0.0.0.0 for LAN access on edge devices (default: 0.0.0.0)")
    parser.add_argument("--conf", type=float, default=0.1)
    args = parser.parse_args()

    load_yolo()

    if not start_gst_capture():
        print("❌ Camera failed. Exiting.")
        return

    threading.Thread(target=detect_loop, args=(args.conf,), daemon=True).start()

    bind_host = args.host
    print(f"🚀 Edge Vision Server on {bind_host}:{args.port}")
    print(f"   Stream:  http://{bind_host}:{args.port}/stream")
    print(f"   Health:  http://{bind_host}:{args.port}/health")

    try:
        ThreadedHTTPServer((bind_host, args.port), Handler).serve_forever()
    finally:
        stop_gst_capture()


if __name__ == "__main__":
    main()
