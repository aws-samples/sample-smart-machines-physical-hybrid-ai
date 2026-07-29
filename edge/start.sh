#!/bin/bash
# Start the Edge Vision Server on NVIDIA Jetson
# Usage: bash /ssd/start.sh

echo "🔧 Stopping old processes..."
pkill -f vision_server 2>/dev/null
pkill -f gst-launch 2>/dev/null
sleep 2

echo "📷 Restarting camera daemon..."
sudo systemctl restart nvargus-daemon
sleep 2

echo "🚀 Starting vision server..."
nohup python3 /ssd/vision_server.py --port 8080 > /ssd/vision_server.log 2>&1 &
sleep 10

if curl -s http://localhost:8080/health | grep -q '"status": "ok"'; then
    IP=$(hostname -I | awk '{print $1}')
    echo "✅ Server running!"
    echo "   Stream:  http://$IP:8080/stream"
    echo "   Health:  http://$IP:8080/health"
    echo "   Frontend: enter $IP in the Edge Intelligence page"
else
    echo "❌ Server failed to start. Check /ssd/vision_server.log"
    tail -10 /ssd/vision_server.log
fi
