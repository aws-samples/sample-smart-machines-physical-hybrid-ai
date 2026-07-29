# Demo Guide

A walkthrough of each page in the Smart Machines demo after deployment.

## Getting Started

1. Deploy the CDK stacks (see [DEPLOYMENT.md](DEPLOYMENT.md))
2. Create a user: `./scripts/setup/create-user.sh --email you@example.com`
3. Open the CloudFront URL and sign in

---

## Intro

### Home

The landing page shows the key AWS services powering the demo and feature cards with status badges (Implemented, Work in Progress). This gives an overview of the platform's capabilities.

### Admin

Start and stop machine simulators. Currently only excavators are fully functional — select "Start" to begin generating telemetry. The EV and Robot Arm are shown as Work in Progress. The page also shows running state machines and how many machines are online.

![Admin](docs/demo-pages/admin_page.png)

### Demo Setup

Configure the demo in detail:
- Select a **city** for GPS simulation (Las Vegas, Hannover, Madrid, Sydney, Dubai, Tokyo, London)
- Choose how many machines of each type to run (use the slider)
- Expand subsystem trees to enable/disable specific sensors
- Click **Start Demo** to begin telemetry generation

![Demo Setup](docs/demo-pages/demo-setup_page.png)

### Scenario Builder

Modify live machine telemetry using natural language:
- "Make Excavator-001's engine overheat to 110°C"
- "Set Excavator-003 fuel level to 5%"
- "Clear all scenarios"

The agent writes overrides to S3, and the simulator applies them on the next tick. Watch the Dashboard and Machines pages update in real-time.

![Scenario Builder](docs/demo-pages/scenario-builder_page.png)

---

## Fleet Operations

### Dashboard

The main operational view:
- **Map** showing machine GPS positions with color-coded status markers (green = operational, yellow = warning, red = critical)
- Click any machine marker to see a popup with telemetry and alerts
- Below the map: **AI Assistant** tab (chat with the agent about a specific machine), **Remote Control** tab, and **Visual Intelligent Monitoring** tab (links to edge and cloud video pages)

![Dashboard](docs/demo-pages/dashboard_page.png)

### Machines

Fleet table with all active machines. Shows status, type, location, and key metrics. Sortable and filterable. Click column headers to sort by status (critical machines appear first).

![Machines](docs/demo-pages/machines_page.png)

### Analytics

Live time-series charts for machine telemetry. Select a machine from the heatmap to see its sensor data over time. Useful for spotting trends before they become alerts.

![Analytics](docs/demo-pages/analytics_page.png)

### Alerts

Unified alert management:
- **Summary cards** showing total, critical, high, and unacknowledged alerts
- **Alert rule chat** — create threshold rules using natural language (e.g., "Alert me if any engine temperature exceeds 95°C")
- **Report Issue** — manually create an alert for a specific machine
- **Alert cards** — view, acknowledge, analyze with AI, or create tickets from alerts

![Alerts](docs/demo-pages/alerts_page.png)

### Ticketing

Maintenance work order management:
- Create tickets manually or from alerts
- Track status (open → in progress → resolved → closed)
- Filter by status, search by title/machine/category
- Tickets can be auto-populated from the AI Assistant's diagnosis

![Ticketing](docs/demo-pages/ticketing_page.png)

### Predictive ML

Reference architecture page showing how classical ML models (Random Forest, XGBoost, LSTM, etc.) could be deployed on Amazon SageMaker for predictive maintenance. The data shown is simulated — no real SageMaker endpoint is connected. Select different algorithms to see how anomaly scores would vary.

![Predictive ML](docs/demo-pages/predictive-ml_page.png)

---

## AI & Knowledge

### AI Assistant

Chat with the multi-agent orchestrator. The agent can:
- Read live telemetry from any active machine
- Search the knowledge base for troubleshooting procedures
- Diagnose root causes by combining telemetry + documentation
- Create alerts and maintenance tickets

Example queries:
- "Diagnose Excavator-001"
- "What's the engine temperature on Excavator-005?"
- "Create a ticket for the hydraulic issue on Excavator-003"

![AI Assistant](docs/demo-pages/ai-assistant_page.png)

### Knowledge Base

Two sections:
1. **Knowledge Sources** (top) — upload equipment manuals, SOPs, and guides. Click "Sync" after uploading to make them searchable.
2. **Chat** (below) — ask questions about your equipment documentation. The AI responds with answers and source citations.

Example queries:
- "What is the replacement interval for the turbo encabulator?"
- "How do I troubleshoot a hydraulic pressure drop?"
- "What are the safety procedures for engine maintenance?"

![Knowledge Base](docs/demo-pages/knowledge-base_page.png)

---

## Physical Machines

### Excavator Control

Digital twin interface:
- Directional buttons to move the excavator (forward, back, rotate)
- Voice commands via microphone ("Move forward", "Rotate left")
- SVG visualization shows the excavator responding to commands
- State stored in DynamoDB, controllable via REST API

![Excavator Control](docs/demo-pages/excavator-control_page.png)

### Edge Monitoring (NVIDIA)

Real-time computer vision on NVIDIA Jetson *(work in progress)*:
- Connect to the Jetson's IP address
- Live MJPEG stream with YOLO bounding boxes
- Add natural language detection rules ("Alert if a person gets close to the excavator")
- The VLM compiles rules into YOLO-enforceable detection classes

### Cloud Monitoring (KVS)

Live video monitoring powered by Amazon KVS + Bedrock:
1. Click **Start Broadcasting** — your webcam activates
2. Every 6 seconds, a 2×3 grid of frames is sent to Bedrock Claude for AI analysis
3. Detected events appear in the **Events** table below
4. Create **SNS Alert Rules** to get email/SMS notifications for specific conditions

![Cloud Monitoring](docs/demo-pages/kvs_page.png)

---

## Know More

### How We Built This

Architecture walkthrough with two detail levels:
- **L100** — high-level overview, key capabilities, AWS services used
- **L300** — detailed technical breakdown of each component (agents, simulators, data layer, edge devices)
