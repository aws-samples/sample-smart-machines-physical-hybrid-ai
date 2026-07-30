# KVS Video Analysis — Architecture

## Overview

Live video from field equipment webcams is streamed to Amazon Kinesis Video Streams (KVS).
A Bedrock-powered AI agent analyzes sampled frames for anomalies, equipment issues, and safety concerns.
Remote engineers can view the live stream during WebRTC-based calls.

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│  FIELD EQUIPMENT (Edge)                                                         │
│                                                                                 │
│  ┌──────────┐    raw frames    ┌────────┐    H.264/MKV     ┌───────────────┐   │
│  │  Webcam   │ ──────────────► │ ffmpeg  │ ───────────────► │ KVS PutMedia  │   │
│  └──────────┘                  └────────┘   (SigV4 signed)  └───────┬───────┘   │
│                                                                     │           │
└─────────────────────────────────────────────────────────────────────┼───────────┘
                                                                      │
                                                                      ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│  AWS CLOUD                                                                      │
│                                                                                 │
│  ┌─────────────────────────────────────┐                                        │
│  │  Amazon Kinesis Video Streams (KVS) │                                        │
│  │  - 24h retention                    │                                        │
│  │  - video/h264 media type            │                                        │
│  └──────────┬──────────────┬───────────┘                                        │
│             │              │                                                    │
│             │              │  HLS / GetMedia                                    │
│             │              ▼                                                    │
│             │   ┌─────────────────────┐      ┌──────────────────────────┐       │
│             │   │  HLS Consumer       │      │  Remote Engineer UI      │       │
│             │   │  (OpenCV)           │      │  (WebRTC / HLS playback) │       │
│             │   └──────────┬──────────┘      └──────────────────────────┘       │
│             │              │                                                    │
│             │              ▼                                                    │
│             │   ┌─────────────────────┐                                         │
│             │   │  Motion Detection   │                                         │
│             │   │  + Frame Sampling   │                                         │
│             │   │  + Grid Aggregation │                                         │
│             │   └──────────┬──────────┘                                         │
│             │              │                                                    │
│             │              ▼                                                    │
│             │   ┌─────────────────────┐                                         │
│             │   │  Amazon S3          │                                         │
│             │   │  - Frame grids      │                                         │
│             │   │  - Event logs (KB)  │                                         │
│             │   │  - Agent assets     │                                         │
│             │   └──────────┬──────────┘                                         │
│             │              │                                                    │
│             │              ▼                                                    │
│             │   ┌──────────────────────────────────────────────────────┐        │
│             │   │  Invoke Lambda                                       │        │
│             │   │  Triggers Bedrock Agent with uploaded frame reference │        │
│             │   └──────────┬───────────────────────────────────────────┘        │
│             │              │                                                    │
│             │              ▼                                                    │
│             │   ┌──────────────────────────────────────────────────────┐        │
│             │   │  Amazon Bedrock Agent (Claude 3.5 Haiku)             │        │
│             │   │                                                      │        │
│             │   │  System prompt: "You are monitoring live video from   │        │
│             │   │  industrial field equipment. Analyze frames for       │        │
│             │   │  anomalies, safety hazards, and equipment issues."    │        │
│             │   │                                                      │        │
│             │   │  ┌─────────────────────────────────────────────┐     │        │
│             │   │  │  Knowledge Base (Titan Embed V2)            │     │        │
│             │   │  │  - Historical event logs                    │     │        │
│             │   │  │  - Equipment incident records               │     │        │
│             │   │  └─────────────────────────────────────────────┘     │        │
│             │   │                                                      │        │
│             │   │  Action Group (Lambda-backed):                       │        │
│             │   │  ┌────────────────┐  ┌──────────────────────┐       │        │
│             │   │  │ /analyze_grid  │  │ /log                 │       │        │
│             │   │  │ Claude Haiku   │  │ S3 event logging     │       │        │
│             │   │  │ multimodal     │  │                      │       │        │
│             │   │  └────────────────┘  └──────────────────────┘       │        │
│             │   │  ┌────────────────┐  ┌──────────────────────┐       │        │
│             │   │  │ /alert         │  │ /search_dates        │       │        │
│             │   │  │ SNS publish    │  │ S3 historical search │       │        │
│             │   │  │ (high / soft)  │  │ + Bedrock analysis   │       │        │
│             │   │  └────────────────┘  └──────────────────────┘       │        │
│             │   └──────────────────────────────────────────────────────┘        │
│             │                                                                   │
│             │   ┌──────────────────────────────────────────────────────┐        │
│             │   │  Amazon SNS                                          │        │
│             │   │  - High Alert Topic → email / Connect escalation     │        │
│             │   │  - Soft Alert Topic → dashboard notification         │        │
│             │   └──────────────────────────────────────────────────────┘        │
│             │                                                                   │
└─────────────┴───────────────────────────────────────────────────────────────────┘
```

## Data Flow

1. **Capture**: Webcam on field equipment → ffmpeg encodes H.264 → KVS PutMedia (SigV4 signed)
2. **Consume**: HLS consumer (OpenCV) reads the stream, detects motion, samples frames into grids
3. **Upload**: Frame grids uploaded to S3
4. **Analyze**: Invoke Lambda triggers Bedrock Agent with the S3 image reference
5. **Agent Actions**: Agent uses multimodal Claude to analyze the grid, then logs events, sends alerts via SNS, or queries historical data
6. **Live View**: Remote engineer gets HLS streaming URL to watch the live feed during a support call

## Key Components

| Component | Service | Purpose |
|---|---|---|
| Video Ingestion | KVS | Receives H.264 stream from field webcam |
| Frame Analysis | Bedrock Agent + Claude 3.5 Haiku | AI-powered visual analysis of equipment |
| Event Storage | S3 + Knowledge Base | Stores event logs, searchable via embeddings |
| Alerting | SNS (high/soft topics) | Notifies operators of detected issues |
| Historical Query | S3 date-range search + Bedrock | Query past equipment events |
| Live Playback | KVS HLS endpoint | Remote engineer views live stream |
| Local Producer | Python + ffmpeg | Runs on field device, streams webcam to KVS |

## Deployment

The KVS backend is a standalone Python CDK stack (`kvs/backend/`).
It will also be integrated into the main TypeScript CDK pipeline via `infra/cdk/lib/stacks/kvs/`.
