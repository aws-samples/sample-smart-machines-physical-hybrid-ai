# KVS Video Streaming — Workstream 6

Live video monitoring of field equipment powered by Amazon Kinesis Video Streams, WebRTC, and a Bedrock AI agent. The system streams video from cameras, analyzes frames for anomalies, sends alerts via SNS, and lets operators create custom monitoring rules.

## Part 1 — The Solution

The KVS Video Monitoring page provides three features: live video streaming, AI-powered event analysis, and custom alert rules.

### 1. Live Video Stream (WebRTC)

Stream video from any connected camera in real time using WebRTC through a KVS Signaling Channel.

**How to use:**

1. Open the frontend at `http://localhost:3000/kvs-frontend`
2. Select **Master (Broadcast)** mode and choose your camera from the dropdown (built-in or external USB camera)
3. Click **Start Broadcasting** — your camera feed appears on screen
4. Open a second browser tab at the same URL
5. Select **Viewer (Watch)** mode and click **Connect** — you now see the live feed from the Master tab

![Live Stream and Events](backend/frontend-1.png)

### 2. AI Analysis Events

The system captures video frames, assembles them into grids, and sends them to a Bedrock Agent (Claude Sonnet 4.5) for multimodal analysis. Detected anomalies appear in the **Recent Analysis Events** table with severity levels (High, Soft, Normal). You can filter events by severity and see when each event occurred.

**To enable AI analysis**, you need to run the producer and consumer scripts locally (see [Running the Pipeline](#running-the-full-pipeline) below). The producer streams your webcam to KVS via ffmpeg, and the consumer reads the stream, samples frames, and sends them to the Bedrock Agent for analysis.

### 3. SNS Alert Rules

Create custom monitoring rules that the AI agent follows during video analysis. For example: "alert me when smoke is detected" or "alert me when a person is seen on camera." Choose between high priority or soft alerts, and receive notifications via email or SMS.

![Alert Rules](backend/frontend-2.png)

---

## Part 2 — How It Works

### Architecture

Two parallel paths from the same camera:

```
┌─────────────────────────────────────────────────────────────────┐
│  Path 1: Live Viewing (WebRTC — sub-second latency)             │
│                                                                 │
│  Camera → Browser (Master) → KVS Signaling Channel → Viewer    │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│  Path 2: AI Analysis (PutMedia → Bedrock Agent)                 │
│                                                                 │
│  Camera → Producer (ffmpeg) → KVS PutMedia                      │
│                                    ↓                            │
│                             Consumer Pipeline                   │
│                    (HLS → Motion Detect → Frame Sample)          │
│                                    ↓                            │
│                          Grid Assembly → S3                     │
│                                    ↓                            │
│                    Invoke Lambda → Bedrock Agent                │
│                                    ↓                            │
│                          Action Lambda                          │
│                    ├── /analyze_grid → Claude (multimodal)      │
│                    ├── /log → S3 (knowledge base)               │
│                    ├── /alert → SNS (high/soft)                 │
│                    └── /search_dates → S3 + AI                  │
└─────────────────────────────────────────────────────────────────┘
```

### Components

| Component | Service | Purpose |
|---|---|---|
| Live Viewing | KVS WebRTC Signaling | Real-time video via WebRTC (sub-second latency) |
| Video Ingestion | KVS PutMedia | Receives H.264 stream for AI analysis |
| Consumer Pipeline | Python (local) | Reads HLS, detects motion, samples frames, builds grids |
| Frame Analysis | Bedrock Agent + Claude Sonnet 4.5 | Multimodal visual analysis of equipment |
| Event Storage | S3 + Knowledge Base (Titan Embed V2) | Stores event logs, searchable via embeddings |
| Alerting | SNS (high/soft topics) | Email/SMS notifications for detected issues |
| Alert Rules | Lambda + S3 | Custom monitoring rules injected into AI analysis |
| Historical Query | S3 date-range search + Bedrock | Query past equipment events |
| Local Producer | Python + ffmpeg | Streams webcam to KVS via PutMedia |

### Project Structure

```
kvs/
├── README.md
├── ARCHITECTURE.md
├── backend/
│   ├── agent_config.json
│   ├── frontend-1.png          # Screenshot: live stream + events
│   ├── frontend-2.png          # Screenshot: alert rules
│   ├── assets/
│   │   ├── agent_api_schema/
│   │   └── knowledgebase_data_source/
│   ├── src/
│   │   ├── kvs_producer/
│   │   │   └── webcam_producer.py
│   │   ├── kvs_consumer/
│   │   │   ├── consumer.py
│   │   │   ├── hls_reader.py
│   │   │   ├── motion_detector.py
│   │   │   ├── frame_sampler.py
│   │   │   ├── grid_assembler.py
│   │   │   ├── s3_uploader.py
│   │   │   ├── lambda_invoker.py
│   │   │   └── rules_loader.py
│   │   └── lambdas/
│   │       ├── action-lambda/
│   │       ├── invoke-lambda/
│   │       ├── rules-lambda/
│   │       └── update-lambda/
│   └── tests/
```

CDK infrastructure: `infra/cdk/lib/stacks/kvs/`
Frontend page: `infra/cdk/lib/stacks/frontend/app/src/pages/KvsVideoMonitoring.tsx`

### Deployment

```bash
cd infra/cdk
CDK_DOCKER=finch npx cdk deploy "dev/smart-mach-v3-kvs" -c pipeline="" --method=direct
```

Note the stack outputs: `KvsStreamName`, `AssetsBucketName`, `InvokeLambdaName`, `RulesApiUrl`, `SignalingChannelArn`.

### Running the Full Pipeline

Three terminals running simultaneously:

**Terminal 1 — Frontend**

```bash
cd infra/cdk/lib/stacks/frontend/app
npm install && npm run dev
```

Open `http://localhost:3000/kvs-frontend` in your browser.

**Terminal 2 — Producer** (streams webcam to KVS for AI analysis)

```bash
cd kvs/backend/src
python kvs_producer/webcam_producer.py \
  --stream-name <KvsStreamName> --region us-east-1
```

Use `--device 1` if your external camera is not the default (device 0 is usually the built-in webcam).

**Terminal 3 — Consumer** (reads KVS stream, sends frames to Bedrock Agent)

```bash
cd kvs/backend/src
python -m kvs_consumer.consumer \
  --stream-name <KvsStreamName> \
  --bucket-name <AssetsBucketName> \
  --lambda-function-name <InvokeLambdaName> \
  --mode continuous --region us-east-1
```

Modes: `--mode motion` (static cameras, triggers on movement) or `--mode continuous` (always sampling).

### Prerequisites

- Python 3.12+ with `boto3` and `opencv-python`
- ffmpeg installed (`brew install ffmpeg`)
- AWS credentials configured
- Cognito env vars in `infra/cdk/lib/stacks/frontend/app/.env` (see `.env.example`)

### Security

- Rules Lambda: `AWS_IAM` auth (SigV4 signed requests)
- S3: `BLOCK_ALL`, `enforceSSL`, KMS encryption
- IAM: least privilege, scoped to specific resources
- KVS Signaling: IAM credentials required
- Bedrock Guardrail: content filtering and PII protection (configurable)
