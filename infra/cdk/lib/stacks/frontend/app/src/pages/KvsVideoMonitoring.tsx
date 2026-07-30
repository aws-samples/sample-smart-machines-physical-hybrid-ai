import { useState, useRef, useEffect, useCallback } from "react";
import { fetchAuthSession } from "aws-amplify/auth";
import {
  KinesisVideoClient,
  GetSignalingChannelEndpointCommand,
} from "@aws-sdk/client-kinesis-video";
import {
  KinesisVideoSignalingClient,
  GetIceServerConfigCommand,
} from "@aws-sdk/client-kinesis-video-signaling";
// KVS WebRTC SDK loaded dynamically from CDN on first use (avoids Node.js EventEmitter crash)
declare global {
  interface Window {
    KVSWebRTC: {
      SignalingClient: any;
      Role: { MASTER: string; VIEWER: string };
    };
  }
}

let kvsWebRtcLoaded = false;
async function loadKvsWebRtcSdk(): Promise<typeof window.KVSWebRTC> {
  if (window.KVSWebRTC) return window.KVSWebRTC;
  if (kvsWebRtcLoaded) throw new Error("KVS WebRTC SDK failed to load");
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://unpkg.com/amazon-kinesis-video-streams-webrtc/dist/kvs-webrtc.min.js";
    script.onload = () => { kvsWebRtcLoaded = true; resolve(window.KVSWebRTC); };
    script.onerror = () => { kvsWebRtcLoaded = true; reject(new Error("Failed to load KVS WebRTC SDK")); };
    document.head.appendChild(script);
  });
}

import { SignatureV4 } from "@smithy/signature-v4";
import { Sha256 } from "@aws-crypto/sha256-js";
import { HttpRequest } from "@smithy/protocol-http";
import {
  ContentLayout,
  Header,
  Container,
  SpaceBetween,
  Box,
  Table,
  Badge,
  FormField,
  Input,
  Button,
  Alert,
  Textarea,
  Select,
  Modal,
  StatusIndicator,
} from "@cloudscape-design/components";
import type { SelectProps } from "@cloudscape-design/components";
import { useI18n } from "../i18n";
import { AUTH_DISABLED } from "../auth";

const RULES_API_URL = (import.meta.env.VITE_KVS_RULES_API_URL || "").replace(/\/+$/, "");
const SIGNALING_CHANNEL_ARN = import.meta.env.VITE_KVS_SIGNALING_CHANNEL_ARN || "";
const AWS_REGION = import.meta.env.VITE_REGION || "us-east-1";

// ── Credential helper: Cognito first, env vars fallback for local dev ───
async function getAwsCredentials() {
  if (!AUTH_DISABLED) {
    try {
      const session = await fetchAuthSession();
      if (session.credentials) return session.credentials;
    } catch { /* fall through to env vars */ }
  }
  const ak = import.meta.env.VITE_AWS_ACCESS_KEY_ID;
  const sk = import.meta.env.VITE_AWS_SECRET_ACCESS_KEY;
  const st = import.meta.env.VITE_AWS_SESSION_TOKEN;
  if (ak && sk) {
    return { accessKeyId: ak, secretAccessKey: sk, sessionToken: st };
  }
  throw new Error("No AWS credentials. Set VITE_AWS_ACCESS_KEY_ID/SECRET_ACCESS_KEY in .env, or enable Cognito auth.");
}

// ── SigV4-signed fetch for Lambda Function URL (AWS_IAM auth) ───
async function signedFetch(url: string, init: RequestInit = {}): Promise<Response> {
  const creds = await getAwsCredentials();
  const parsedUrl = new URL(url);
  const method = (init.method ?? "GET").toUpperCase();
  const body = init.body as string | undefined;

  const signer = new SignatureV4({
    service: "lambda",
    region: AWS_REGION,
    credentials: {
      accessKeyId: creds.accessKeyId,
      secretAccessKey: creds.secretAccessKey,
      sessionToken: creds.sessionToken,
    },
    sha256: Sha256,
  });

  const signed = await signer.sign(new HttpRequest({
    method,
    protocol: parsedUrl.protocol,
    hostname: parsedUrl.hostname,
    path: parsedUrl.pathname,
    query: Object.fromEntries(parsedUrl.searchParams),
    headers: {
      host: parsedUrl.hostname,
      ...(body ? { "content-type": "application/json" } : {}),
    },
    ...(body ? { body } : {}),
  }));

  const headers: Record<string, string> = {};
  for (const [k, v] of Object.entries(signed.headers)) if (k !== "host") headers[k] = String(v);

  const res = await fetch(url, { method, headers, body: signed.body as string | undefined });
  if (!res.ok) {
    const errBody = await res.text();
    console.error(`[KVS] ${res.status} for ${parsedUrl.pathname}:`, errBody);
  }
  return res;
}

// ── WebRTC Hook (inlined per CONTRIBUTING.md — all KVS code in this page file) ──

type SignalingEventEmitter = {
  on(event: string, listener: (...args: any[]) => void): void;
  open(): void;
  close(): void;
  sendSdpOffer(sdpOffer: RTCSessionDescription, recipientClientId?: string): void;
  sendSdpAnswer(sdpAnswer: RTCSessionDescription, recipientClientId?: string): void;
  sendIceCandidate(iceCandidate: RTCIceCandidate, recipientClientId?: string): void;
};

type ConnectionState = "idle" | "connecting" | "connected" | "failed" | "closed";

const ARN_PATTERN = /^arn:aws:kinesisvideo:[a-z0-9-]+:\d{12}:channel\/[^/]+\/\d+$/;

function useKvsWebRtc(options: {
  channelArn: string;
  region: string;
  role: "MASTER" | "VIEWER";
  localStream?: MediaStream;
}) {
  const { channelArn, region, role, localStream } = options;

  const [connectionState, setConnectionState] = useState<ConnectionState>("idle");
  const [error, setError] = useState<string | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);

  const signalingClientRef = useRef<any>(null);
  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
  const cleanedUpRef = useRef(false);

  const cleanup = useCallback(() => {
    if (cleanedUpRef.current) return;
    cleanedUpRef.current = true;
    try { signalingClientRef.current?.close(); } catch { /* safe */ }
    signalingClientRef.current = null;
    try { peerConnectionRef.current?.close(); } catch { /* safe */ }
    peerConnectionRef.current = null;
  }, []);

  const disconnect = useCallback(() => {
    cleanup();
    setConnectionState((prev) => (prev === "idle" || prev === "closed") ? prev : "closed");
    setRemoteStream(null);
  }, [cleanup]);

  const connect = useCallback(async () => {
    if (!channelArn || !ARN_PATTERN.test(channelArn)) {
      setError("Invalid or missing channel ARN"); setConnectionState("failed"); return;
    }
    if (!region?.trim()) {
      setError("Region is required"); setConnectionState("failed"); return;
    }

    setConnectionState("connecting");
    setError(null);
    cleanedUpRef.current = false;

    try {
      const creds = await getAwsCredentials();

      const credObj = { accessKeyId: creds.accessKeyId, secretAccessKey: creds.secretAccessKey, sessionToken: creds.sessionToken };

      const kvsClient = new KinesisVideoClient({ region, credentials: credObj });
      const epResp = await kvsClient.send(new GetSignalingChannelEndpointCommand({
        ChannelARN: channelArn,
        SingleMasterChannelEndpointConfiguration: { Protocols: ["WSS", "HTTPS"], Role: role },
      }));
      const eps = epResp.ResourceEndpointList ?? [];
      const wss = eps.find((e) => e.Protocol === "WSS")?.ResourceEndpoint;
      const https = eps.find((e) => e.Protocol === "HTTPS")?.ResourceEndpoint;
      if (!wss || !https) throw new Error("Failed to get signaling endpoints");

      const sigApiClient = new KinesisVideoSignalingClient({ region, credentials: credObj, endpoint: https });
      const iceResp = await sigApiClient.send(new GetIceServerConfigCommand({ ChannelARN: channelArn }));
      const iceServers: RTCIceServer[] = [
        { urls: `stun:stun.kinesisvideo.${region}.amazonaws.com:443` },
        ...(iceResp.IceServerList ?? []).map((s) => ({ urls: s.Uris ?? [], username: s.Username, credential: s.Password })),
      ];

      const pc = new RTCPeerConnection({ iceServers });
      peerConnectionRef.current = pc;
      pc.oniceconnectionstatechange = () => {
        const st = pc.iceConnectionState;
        if (st === "connected" || st === "completed") setConnectionState("connected");
        else if (st === "failed") { setError("ICE connection failed."); setConnectionState("failed"); cleanup(); }
      };

      const KVSWebRTC = await loadKvsWebRtcSdk();

      const sigClient = new KVSWebRTC.SignalingClient({
        channelARN: channelArn, channelEndpoint: wss,
        role: role === "MASTER" ? KVSWebRTC.Role.MASTER : KVSWebRTC.Role.VIEWER,
        region, credentials: credObj,
        ...(role === "VIEWER" ? { clientId: crypto.randomUUID() } : {}),
      }) as unknown as SignalingEventEmitter;
      signalingClientRef.current = sigClient;

      if (role === "MASTER") {
        localStream?.getTracks().forEach((t) => pc.addTrack(t, localStream));
        sigClient.on("sdpOffer", async (offer: RTCSessionDescriptionInit, rid: string) => {
          await pc.setRemoteDescription(offer);
          const ans = await pc.createAnswer();
          await pc.setLocalDescription(ans);
          sigClient.sendSdpAnswer(pc.localDescription!, rid);
        });
        sigClient.on("iceCandidate", (c: RTCIceCandidate) => pc.addIceCandidate(c));
        pc.onicecandidate = ({ candidate }) => { if (candidate) sigClient.sendIceCandidate(candidate); };
      } else {
        const remote = new MediaStream();
        setRemoteStream(remote);
        pc.ontrack = (ev) => { remote.addTrack(ev.track); setRemoteStream(new MediaStream(remote.getTracks())); };
        sigClient.on("open", async () => {
          const offer = await pc.createOffer({ offerToReceiveVideo: true, offerToReceiveAudio: false });
          await pc.setLocalDescription(offer);
          sigClient.sendSdpOffer(pc.localDescription!);
        });
        sigClient.on("sdpAnswer", async (ans: RTCSessionDescriptionInit) => { await pc.setRemoteDescription(ans); });
        sigClient.on("iceCandidate", (c: RTCIceCandidate) => pc.addIceCandidate(c));
        pc.onicecandidate = ({ candidate }) => { if (candidate) sigClient.sendIceCandidate(candidate); };
      }

      sigClient.on("error", (err: Error) => { setError(`Signaling: ${err.message}`); setConnectionState("failed"); cleanup(); });
      sigClient.on("close", () => { if (!cleanedUpRef.current) setConnectionState("closed"); });
      sigClient.open();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Connection failed");
      setConnectionState("failed");
      cleanup();
    }
  }, [channelArn, region, role, localStream, cleanup]);

  useEffect(() => () => { cleanup(); }, [cleanup]);

  return { remoteStream, connectionState, error, connect, disconnect };
}

// ── End WebRTC Hook ─────────────────────────────────────────────

interface AlertRule {
  id: string;
  condition: string;
  priority: "high" | "soft";
  notificationMethod: "email" | "sms";
  endpoint: string;
  createdAt: string;
}

interface MonitoringEvent {
  timestamp: string;
  alertLevel: number;
  reason: string;
  briefDescription: string;
  fullDescription: string;
}

// Demo events for local testing
const DEMO_EVENTS: MonitoringEvent[] = [
  {
    timestamp: "2026-03-25 09:12:34",
    alertLevel: 2,
    reason: "Smoke detected near exhaust valve",
    briefDescription: "Visible smoke emission from exhaust valve assembly on compressor unit C-04.",
    fullDescription: "At 09:12:34 UTC, the monitoring agent detected visible smoke originating from the exhaust valve assembly on compressor unit C-04. The smoke appeared white-grey and was intermittent across 3 consecutive frame grids. No flame was observed. The surrounding temperature indicators appeared elevated based on visual cues. Recommended for immediate on-site inspection.",
  },
  {
    timestamp: "2026-03-25 08:45:11",
    alertLevel: 1,
    reason: "Minor fluid leak near hydraulic pump",
    briefDescription: "Small fluid accumulation observed beneath hydraulic pump HP-02.",
    fullDescription: "At 08:45:11 UTC, a small pool of fluid was detected beneath hydraulic pump HP-02. The fluid appears dark, consistent with hydraulic oil. The accumulation is approximately 15cm in diameter and was not present in frames from 30 minutes prior. Rate of accumulation appears slow. No immediate safety risk but should be inspected during next maintenance window.",
  },
  {
    timestamp: "2026-03-25 07:30:00",
    alertLevel: 0,
    reason: "Routine check — normal operations",
    briefDescription: "All monitored equipment operating within normal parameters.",
    fullDescription: "Routine frame analysis at 07:30:00 UTC. All visible equipment components are in expected positions. No anomalies, leaks, smoke, or unusual conditions detected. Lighting conditions normal. No personnel in frame.",
  },
];

function SeverityBadge({ level }: { level: number }) {
  const { t } = useI18n();
  if (level >= 2) return <Badge color="red">{t("kvs.events.high")}</Badge>;
  if (level === 1) return <Badge color="blue">{t("kvs.events.soft")}</Badge>;
  return <Badge color="green">{t("kvs.events.normal")}</Badge>;
}

function ConnectionStatusIndicator({ state }: { state: ConnectionState }) {
  const { t } = useI18n();
  const map: Record<ConnectionState, { type: "stopped" | "pending" | "success" | "error" | "info"; label: string }> = {
    idle: { type: "stopped", label: t("kvs.webrtc.stateIdle") },
    connecting: { type: "pending", label: t("kvs.webrtc.stateConnecting") },
    connected: { type: "success", label: t("kvs.webrtc.stateConnected") },
    failed: { type: "error", label: t("kvs.webrtc.stateFailed") },
    closed: { type: "info", label: t("kvs.webrtc.stateClosed") },
  };
  const { type, label } = map[state];
  return <StatusIndicator type={type}>{label}</StatusIndicator>;
}

function LiveStreamSection() {
  const { t } = useI18n();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisActive, setAnalysisActive] = useState(false);
  const analysisIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const frameBufferRef = useRef<string[]>([]);
  const frameIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Camera device selection
  const [videoDevices, setVideoDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<SelectProps.Option | null>(null);

  // Grid config: 2 rows x 3 cols = 6 frames, captured 1 frame/sec
  const GRID_ROWS = 2;
  const GRID_COLS = 3;
  const GRID_CAPACITY = GRID_ROWS * GRID_COLS;
  const FRAME_INTERVAL_MS = 1000; // 1 frame per second
  const CELL_WIDTH = 320;
  const CELL_HEIGHT = 240;

  // Enumerate cameras on mount and when devices change
  useEffect(() => {
    const enumerate = async () => {
      try {
        const tempStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        tempStream.getTracks().forEach((t) => t.stop());
        const devices = await navigator.mediaDevices.enumerateDevices();
        const cameras = devices.filter((d) => d.kind === "videoinput");
        setVideoDevices(cameras);
        if (cameras.length > 0 && !selectedDeviceId) {
          setSelectedDeviceId({ label: cameras[0].label || "Camera 1", value: cameras[0].deviceId });
        }
      } catch { /* permission denied — handled at connect time */ }
    };
    enumerate();
    navigator.mediaDevices.addEventListener("devicechange", enumerate);
    return () => navigator.mediaDevices.removeEventListener("devicechange", enumerate);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const { connectionState, error, connect, disconnect } = useKvsWebRtc({
    channelArn: SIGNALING_CHANNEL_ARN,
    region: AWS_REGION,
    role: "MASTER",
    localStream: localStream ?? undefined,
  });

  // Display local stream on the video element
  useEffect(() => {
    if (!videoRef.current) return;
    if (localStream) {
      videoRef.current.srcObject = localStream;
    }
  }, [localStream]);

  // Capture a single frame from the video element as base64 JPEG
  const captureFrame = useCallback((): string | null => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return null;
    const canvas = document.createElement("canvas");
    canvas.width = CELL_WIDTH;
    canvas.height = CELL_HEIGHT;
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(video, 0, 0, CELL_WIDTH, CELL_HEIGHT);
    // Add timestamp overlay
    const ts = new Date().toISOString().replace("T", " ").slice(0, 19) + " UTC";
    ctx.font = "12px monospace";
    ctx.fillStyle = "black";
    ctx.fillText(ts, 9, 19);
    ctx.fillText(ts, 11, 19);
    ctx.fillText(ts, 9, 21);
    ctx.fillText(ts, 11, 21);
    ctx.fillStyle = "white";
    ctx.fillText(ts, 10, 20);
    return canvas.toDataURL("image/jpeg", 0.7);
  }, []);

  // Assemble frames into a 2x3 grid and return base64 JPEG
  const assembleGrid = useCallback((frames: string[]): Promise<string> => {
    return new Promise((resolve, reject) => {
      const gridCanvas = document.createElement("canvas");
      gridCanvas.width = GRID_COLS * CELL_WIDTH;
      gridCanvas.height = GRID_ROWS * CELL_HEIGHT;
      const ctx = gridCanvas.getContext("2d")!;
      // Fill with black (for empty cells)
      ctx.fillStyle = "black";
      ctx.fillRect(0, 0, gridCanvas.width, gridCanvas.height);

      let loaded = 0;
      const total = frames.length;
      if (total === 0) { reject(new Error("No frames")); return; }

      frames.forEach((dataUrl, idx) => {
        const img = new Image();
        img.onload = () => {
          const row = Math.floor(idx / GRID_COLS);
          const col = idx % GRID_COLS;
          ctx.drawImage(img, col * CELL_WIDTH, row * CELL_HEIGHT, CELL_WIDTH, CELL_HEIGHT);
          loaded++;
          if (loaded === total) {
            const gridDataUrl = gridCanvas.toDataURL("image/jpeg", 0.7);
            const base64 = gridDataUrl.split(",")[1];
            resolve(base64);
          }
        };
        img.onerror = () => { loaded++; if (loaded === total) { resolve(gridCanvas.toDataURL("image/jpeg", 0.7).split(",")[1]); } };
        img.src = dataUrl;
      });
    });
  }, []);

  // Send grid to the /analyze endpoint
  const sendGridForAnalysis = useCallback(async (gridBase64: string) => {
    try {
      setAnalyzing(true);
      const res = await signedFetch(`${RULES_API_URL}/analyze`, {
        method: "POST",
        body: JSON.stringify({ imageBase64: gridBase64 }),
      });
      if (!res.ok) {
        const errText = await res.text();
        console.error("[KVS] Analysis failed:", errText);
      }
      // Events will appear via the EventsSection polling — no need to handle result here
    } catch (err) {
      console.error("[KVS] Analysis request error:", err);
    } finally {
      setAnalyzing(false);
    }
  }, []);

  // Start the automated frame capture + analysis cycle
  const startAnalysis = useCallback(() => {
    setAnalysisActive(true);
    frameBufferRef.current = [];

    // Capture a frame every second
    frameIntervalRef.current = setInterval(() => {
      const frame = captureFrame();
      if (frame) {
        frameBufferRef.current.push(frame);
      }

      // When we have enough frames, assemble grid and send
      if (frameBufferRef.current.length >= GRID_CAPACITY) {
        const frames = frameBufferRef.current.slice(0, GRID_CAPACITY);
        frameBufferRef.current = [];
        assembleGrid(frames).then(sendGridForAnalysis).catch(console.error);
      }
    }, FRAME_INTERVAL_MS);
  }, [captureFrame, assembleGrid, sendGridForAnalysis]);

  // Stop the analysis cycle
  const stopAnalysis = useCallback(() => {
    setAnalysisActive(false);
    if (frameIntervalRef.current) {
      clearInterval(frameIntervalRef.current);
      frameIntervalRef.current = null;
    }
    if (analysisIntervalRef.current) {
      clearInterval(analysisIntervalRef.current);
      analysisIntervalRef.current = null;
    }
    frameBufferRef.current = [];
  }, []);

  const handleConnect = async () => {
    setCameraError(null);
    try {
      const videoConstraints: MediaTrackConstraints = { width: 640, height: 480, frameRate: 15 };
      if (selectedDeviceId?.value) {
        videoConstraints.deviceId = { exact: selectedDeviceId.value };
      }
      const stream = await navigator.mediaDevices.getUserMedia({ video: videoConstraints, audio: false });
      setLocalStream(stream);
    } catch (err) {
      const name = err instanceof DOMException ? err.name : "";
      if (name === "NotAllowedError" || name === "NotFoundError") {
        setCameraError(t("kvs.webrtc.cameraAccessDenied"));
      } else {
        setCameraError(err instanceof Error ? err.message : "Failed to access camera");
      }
    }
  };

  // Auto-connect WebRTC as master once webcam is captured
  useEffect(() => {
    if (localStream && connectionState === "idle") {
      connect();
    }
  }, [localStream, connectionState, connect]);

  // Start analysis as soon as the camera is active (don't wait for WebRTC viewer)
  useEffect(() => {
    if (localStream && !analysisActive) {
      // Small delay to ensure video element has frames
      const timer = setTimeout(() => startAnalysis(), 1000);
      return () => clearTimeout(timer);
    }
  }, [localStream, analysisActive, startAnalysis]);

  const handleDisconnect = () => {
    stopAnalysis();
    disconnect();
    if (localStream) {
      localStream.getTracks().forEach((track) => track.stop());
      setLocalStream(null);
    }
  };

  const isActive = localStream !== null;
  const isConnectable = !isActive && (connectionState === "idle" || connectionState === "closed" || connectionState === "failed");

  const cameraOptions: SelectProps.Options = videoDevices.map((d, i) => ({
    label: d.label || `Camera ${i + 1}`,
    value: d.deviceId,
  }));

  return (
    <Container
      header={
        <Header variant="h2" description={t("kvs.liveStream.description")}>
          {t("kvs.liveStream.title")}
        </Header>
      }
    >
      <SpaceBetween size="m">
        {error && (
          <Alert type="error" dismissible onDismiss={() => {}}>
            {error}
          </Alert>
        )}
        {cameraError && (
          <Alert type="error" dismissible onDismiss={() => setCameraError(null)}>
            {cameraError}
          </Alert>
        )}

        {/* Camera selector — only shown when not streaming */}
        {!isActive && cameraOptions.length > 0 && (
          <FormField label={t("kvs.liveStream.cameraLabel")}>
            <Select
              selectedOption={selectedDeviceId}
              onChange={({ detail }) => setSelectedDeviceId(detail.selectedOption)}
              options={cameraOptions}
            />
          </FormField>
        )}

        {localStream ? (
          <div style={{ background: "#000", borderRadius: 8, overflow: "hidden" }}>
            <video
              ref={videoRef}
              autoPlay
              muted
              playsInline
              style={{ width: "100%", maxHeight: 480, display: "block" }}
            />
          </div>
        ) : (
          <Box variant="p" color="text-body-secondary" textAlign="center" padding="l">
            {t("kvs.liveStream.noStream")}
          </Box>
        )}

        {analysisActive && (
          <Box variant="small" color="text-body-secondary">
            <StatusIndicator type={analyzing ? "pending" : "success"}>
              {analyzing ? t("kvs.analyzing") : t("kvs.analysisActive")}
            </StatusIndicator>
          </Box>
        )}

        <SpaceBetween direction="horizontal" size="s" alignItems="center">
          {isConnectable && (
            <Button variant="primary" onClick={handleConnect}>
              {t("kvs.webrtc.startBroadcasting")}
            </Button>
          )}
          {isActive && (
            <Button onClick={handleDisconnect}>
              {t("kvs.webrtc.stopBroadcasting")}
            </Button>
          )}
          <ConnectionStatusIndicator state={connectionState} />
        </SpaceBetween>
      </SpaceBetween>
    </Container>
  );
}

function timeAgo(timestamp: string): string {
  const now = Date.now();
  // Handle both "YYYYMMDD-HHMMSS" and "YYYY-MM-DD HH:MM:SS" formats
  let then: number;
  if (/^\d{8}-\d{6}$/.test(timestamp)) {
    const y = timestamp.slice(0, 4), mo = timestamp.slice(4, 6), d = timestamp.slice(6, 8);
    const h = timestamp.slice(9, 11), mi = timestamp.slice(11, 13), s = timestamp.slice(13, 15);
    then = new Date(`${y}-${mo}-${d}T${h}:${mi}:${s}Z`).getTime();
  } else {
    then = new Date(timestamp.replace(" ", "T") + (timestamp.includes("Z") ? "" : "Z")).getTime();
  }
  if (isNaN(then)) return "";
  const diffMs = now - then;
  const seconds = Math.floor(diffMs / 1000);
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}mn ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function friendlyTimestamp(timestamp: string): string {
  let d: Date;
  if (/^\d{8}-\d{6}$/.test(timestamp)) {
    const y = timestamp.slice(0, 4), mo = timestamp.slice(4, 6), da = timestamp.slice(6, 8);
    const h = timestamp.slice(9, 11), mi = timestamp.slice(11, 13), s = timestamp.slice(13, 15);
    d = new Date(`${y}-${mo}-${da}T${h}:${mi}:${s}Z`);
  } else {
    d = new Date(timestamp.replace(" ", "T") + (timestamp.includes("Z") ? "" : "Z"));
  }
  if (isNaN(d.getTime())) return timestamp;
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const yyyy = d.getFullYear();
  const hh = String(d.getHours()).padStart(2, "0");
  const min = String(d.getMinutes()).padStart(2, "0");
  return `${mm}-${dd}-${yyyy} ${hh}:${min}`;
}

function EventsSection() {
  const { t } = useI18n();
  const [events, setEvents] = useState<MonitoringEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedEvent, setSelectedEvent] = useState<MonitoringEvent | null>(null);
  const [severityFilter, setSeverityFilter] = useState<SelectProps.Option>({ label: t("kvs.events.allSeverities"), value: "all" });

  const fetchEvents = useCallback(async () => {
    try {
      const res = await signedFetch(`${RULES_API_URL}/events`);
      if (!res.ok) throw new Error("Failed to fetch events");
      const data = await res.json();
      setEvents(data.events ?? []);
    } catch {
      // Silently fail — show empty table
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEvents();
    const interval = setInterval(fetchEvents, 15000); // Refresh every 15s
    return () => clearInterval(interval);
  }, [fetchEvents]);

  const severityOptions: SelectProps.Options = [
    { label: t("kvs.events.allSeverities"), value: "all" },
    { label: t("kvs.events.high"), value: "2" },
    { label: t("kvs.events.soft"), value: "1" },
    { label: t("kvs.events.normal"), value: "0" },
  ];

  const filteredEvents = severityFilter.value === "all"
    ? events
    : events.filter((e) => String(e.alertLevel) === severityFilter.value);

  return (
    <Container
      header={
        <Header
          variant="h2"
          description={t("kvs.events.description")}
          actions={
            <Select
              selectedOption={severityFilter}
              onChange={({ detail }) => setSeverityFilter(detail.selectedOption)}
              options={severityOptions}
            />
          }
        >
          {t("kvs.events.title")}
        </Header>
      }
    >
      <SpaceBetween size="m">
        <div style={{ maxHeight: 320, overflowY: "auto" }}>
          <Table
            items={filteredEvents}
            columnDefinitions={[
              {
                id: "timestamp",
                header: t("kvs.events.timestamp"),
                cell: (item) => friendlyTimestamp(item.timestamp),
                width: 160,
              },
              {
                id: "ago",
                header: t("kvs.events.ago"),
                cell: (item) => timeAgo(item.timestamp),
                width: 100,
              },
              {
                id: "severity",
                header: t("kvs.events.severity"),
                cell: (item) => <SeverityBadge level={item.alertLevel} />,
                width: 100,
              },
              {
                id: "reason",
                header: t("kvs.events.description_col"),
                cell: (item) => item.reason,
              },
              {
                id: "details",
                header: t("kvs.events.details"),
                cell: (item) => (
                  <Button variant="inline-link" onClick={() => setSelectedEvent(item)}>
                    {t("kvs.events.details")}
                  </Button>
                ),
                width: 100,
              },
            ]}
            empty={
              <Box variant="p" color="text-body-secondary" textAlign="center">
                {t("kvs.events.noEvents")}
              </Box>
            }
            variant="embedded"
          />
        </div>

        {selectedEvent && (
          <Alert
            type={selectedEvent.alertLevel >= 2 ? "error" : selectedEvent.alertLevel === 1 ? "warning" : "info"}
            dismissible
            onDismiss={() => setSelectedEvent(null)}
            header={selectedEvent.briefDescription}
          >
            {selectedEvent.fullDescription}
          </Alert>
        )}
      </SpaceBetween>
    </Container>
  );
}

function AlertRuleForm({ onRuleCreated }: { onRuleCreated: (rule: AlertRule) => void }) {
  const { t } = useI18n();
  const [condition, setCondition] = useState("");
  const [priority, setPriority] = useState<SelectProps.Option>({ label: t("kvs.rules.highPriority"), value: "high" });
  const [notificationMethod, setNotificationMethod] = useState<SelectProps.Option>({ label: t("kvs.rules.email"), value: "email" });
  const [endpoint, setEndpoint] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // SMS sandbox verification state
  const [smsVerifyVisible, setSmsVerifyVisible] = useState(false);
  const [smsVerifyPhone, setSmsVerifyPhone] = useState("");
  const [smsVerifyAlreadyDone, setSmsVerifyAlreadyDone] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState("");
  const [verifySuccess, setVerifySuccess] = useState("");

  const priorityOptions: SelectProps.Option[] = [
    { label: t("kvs.rules.highPriority"), value: "high" },
    { label: t("kvs.rules.softAlert"), value: "soft" },
  ];

  const notificationOptions: SelectProps.Option[] = [
    { label: t("kvs.rules.email"), value: "email" },
    { label: t("kvs.rules.sms"), value: "sms" },
  ];

  const handleSubmit = async () => {
    setSubmitting(true);
    setError("");
    try {
      const res = await signedFetch(`${RULES_API_URL}/rules`, {
        method: "POST",
        body: JSON.stringify({
          condition,
          priority: priority.value,
          notificationMethod: notificationMethod.value,
          endpoint,
        }),
      });
      if (!res.ok) throw new Error(await res.text());
      const data = await res.json();
      onRuleCreated(data.rule);

      // If SMS, trigger sandbox verification
      if (notificationMethod.value === "sms") {
        try {
          const sandboxRes = await signedFetch(`${RULES_API_URL}/sms-sandbox/send-code`, {
            method: "POST",
            body: JSON.stringify({ phoneNumber: endpoint }),
          });
          if (sandboxRes.ok) {
            const sandboxData = await sandboxRes.json();
            if (sandboxData.status === "already_verified") {
              setSmsVerifyAlreadyDone(true);
            } else {
              setSmsVerifyAlreadyDone(false);
            }
            setSmsVerifyPhone(endpoint);
            setSmsVerifyVisible(true);
          } else {
            setError(t("kvs.rules.smsVerification.sendError"));
          }
        } catch {
          setError(t("kvs.rules.smsVerification.sendError"));
        }
      }

      setCondition("");
      setEndpoint("");
    } catch {
      setError(t("kvs.rules.createError"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async () => {
    setVerifying(true);
    setVerifyError("");
    setVerifySuccess("");
    try {
      const res = await signedFetch(`${RULES_API_URL}/sms-sandbox/verify`, {
        method: "POST",
        body: JSON.stringify({ phoneNumber: smsVerifyPhone, otp: otpCode }),
      });
      if (!res.ok) {
        setVerifyError(t("kvs.rules.smsVerification.error"));
      } else {
        setVerifySuccess(t("kvs.rules.smsVerification.success"));
        setTimeout(() => {
          setSmsVerifyVisible(false);
          setOtpCode("");
          setVerifySuccess("");
        }, 2000);
      }
    } catch {
      setVerifyError(t("kvs.rules.smsVerification.error"));
    } finally {
      setVerifying(false);
    }
  };

  return (
    <SpaceBetween size="m">
      {error && <Alert type="error" dismissible onDismiss={() => setError("")}>{error}</Alert>}
      <FormField label={t("kvs.rules.conditionLabel")} constraintText={`${condition.length}/500`}>
        <Textarea
          value={condition}
          onChange={({ detail }) => { if (detail.value.length <= 500) setCondition(detail.value); }}
          placeholder={t("kvs.rules.conditionPlaceholder")}
          rows={3}
        />
      </FormField>
      <SpaceBetween direction="horizontal" size="s">
        <FormField label={t("kvs.rules.priorityLabel")}>
          <Select
            selectedOption={priority}
            onChange={({ detail }) => setPriority(detail.selectedOption)}
            options={priorityOptions}
          />
        </FormField>
        <FormField label={t("kvs.rules.notificationMethodLabel")}>
          <Select
            selectedOption={notificationMethod}
            onChange={({ detail }) => setNotificationMethod(detail.selectedOption)}
            options={notificationOptions}
          />
        </FormField>
        <FormField label={t("kvs.rules.endpointLabel")} stretch>
          <Input
            value={endpoint}
            onChange={({ detail }) => setEndpoint(detail.value)}
            placeholder={notificationMethod.value === "sms" ? t("kvs.rules.phonePlaceholder") : t("kvs.rules.emailPlaceholder")}
          />
        </FormField>
      </SpaceBetween>
      <Button variant="primary" onClick={handleSubmit} loading={submitting} disabled={!condition.trim() || !endpoint.trim()}>
        {t("kvs.rules.createRule")}
      </Button>

      {/* SMS Sandbox Verification Modal */}
      <Modal
        visible={smsVerifyVisible}
        onDismiss={() => { setSmsVerifyVisible(false); setOtpCode(""); setVerifyError(""); setVerifySuccess(""); }}
        header={t("kvs.rules.smsVerification.title")}
        footer={
          !smsVerifyAlreadyDone ? (
            <Box float="right">
              <SpaceBetween direction="horizontal" size="xs">
                <Button onClick={() => { setSmsVerifyVisible(false); setOtpCode(""); setVerifyError(""); }}>
                  {t("kvs.rules.smsVerification.skip")}
                </Button>
                <Button variant="primary" onClick={handleVerifyOtp} loading={verifying} disabled={!otpCode.trim()}>
                  {t("kvs.rules.smsVerification.verify")}
                </Button>
              </SpaceBetween>
            </Box>
          ) : (
            <Box float="right">
              <Button variant="primary" onClick={() => setSmsVerifyVisible(false)}>OK</Button>
            </Box>
          )
        }
      >
        <SpaceBetween size="m">
          {smsVerifyAlreadyDone ? (
            <Alert type="success">{t("kvs.rules.smsVerification.alreadyVerified")}</Alert>
          ) : (
            <>
              <Box variant="p">{t("kvs.rules.smsVerification.description")}</Box>
              {verifyError && <Alert type="error">{verifyError}</Alert>}
              {verifySuccess && <Alert type="success">{verifySuccess}</Alert>}
              <FormField label={t("kvs.rules.smsVerification.codeLabel")}>
                <Input
                  value={otpCode}
                  onChange={({ detail }) => setOtpCode(detail.value)}
                  placeholder={t("kvs.rules.smsVerification.codePlaceholder")}
                />
              </FormField>
            </>
          )}
        </SpaceBetween>
      </Modal>
    </SpaceBetween>
  );
}

function AlertRulesTable({
  rules,
  onDeleteClick,
}: {
  rules: AlertRule[];
  onDeleteClick: (rule: AlertRule) => void;
}) {
  const { t } = useI18n();

  return (
    <Table
      items={rules}
      columnDefinitions={[
        {
          id: "condition",
          header: t("kvs.rules.columnCondition"),
          cell: (item) => item.condition,
        },
        {
          id: "priority",
          header: t("kvs.rules.columnPriority"),
          cell: (item) => <SeverityBadge level={item.priority === "high" ? 2 : 1} />,
          width: 120,
        },
        {
          id: "notification",
          header: t("kvs.rules.columnNotification"),
          cell: (item) => item.notificationMethod === "email" ? t("kvs.rules.email") : t("kvs.rules.sms"),
          width: 120,
        },
        {
          id: "endpoint",
          header: t("kvs.rules.columnEndpoint"),
          cell: (item) => item.endpoint,
          width: 220,
        },
        {
          id: "actions",
          header: t("kvs.rules.columnActions"),
          cell: (item) => (
            <Button variant="inline-link" onClick={() => onDeleteClick(item)}>
              {t("kvs.rules.delete")}
            </Button>
          ),
          width: 100,
        },
      ]}
      empty={
        <Box variant="p" color="text-body-secondary" textAlign="center">
          {t("kvs.rules.noRules")}
        </Box>
      }
      variant="embedded"
    />
  );
}

function AlertRulesSection() {
  const { t } = useI18n();
  const [rules, setRules] = useState<AlertRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<AlertRule | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState<{ type: "success" | "error"; message: string } | null>(null);

  useEffect(() => {
    const fetchRules = async () => {
      try {
        const res = await signedFetch(`${RULES_API_URL}/rules`);
        if (!res.ok) throw new Error("Failed to fetch");
        const data = await res.json();
        setRules(data.rules ?? []);
      } catch {
        setError(t("kvs.rules.error"));
      } finally {
        setLoading(false);
      }
    };
    fetchRules();
  }, [t]);

  const handleRuleCreated = (rule: AlertRule) => {
    setRules((prev) => [...prev, rule]);
    setToast({ type: "success", message: t("kvs.rules.createSuccess") });
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await signedFetch(`${RULES_API_URL}/rules/${deleteTarget.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete");
      setRules((prev) => prev.filter((r) => r.id !== deleteTarget.id));
      setToast({ type: "success", message: t("kvs.rules.deleteSuccess") });
    } catch {
      setToast({ type: "error", message: t("kvs.rules.deleteError") });
    } finally {
      setDeleting(false);
      setDeleteTarget(null);
    }
  };

  return (
    <Container
      header={
        <Header variant="h2" description={t("kvs.rules.description")}>
          {t("kvs.rules.title")}
        </Header>
      }
    >
      <SpaceBetween size="l">
        {toast && (
          <Alert type={toast.type} dismissible onDismiss={() => setToast(null)}>
            {toast.message}
          </Alert>
        )}

        <AlertRuleForm onRuleCreated={handleRuleCreated} />

        {loading ? (
          <Box variant="p" color="text-body-secondary" textAlign="center">
            {t("kvs.rules.loading")}
          </Box>
        ) : error ? (
          <Alert type="error">{error}</Alert>
        ) : (
          <AlertRulesTable rules={rules} onDeleteClick={setDeleteTarget} />
        )}

        <Modal
          visible={deleteTarget !== null}
          onDismiss={() => setDeleteTarget(null)}
          header={t("kvs.rules.deleteConfirmTitle")}
          footer={
            <Box float="right">
              <SpaceBetween direction="horizontal" size="xs">
                <Button onClick={() => setDeleteTarget(null)}>{t("kvs.rules.cancel")}</Button>
                <Button variant="primary" onClick={handleDeleteConfirm} loading={deleting}>
                  {t("kvs.rules.confirmDelete")}
                </Button>
              </SpaceBetween>
            </Box>
          }
        >
          {t("kvs.rules.deleteConfirmMessage")}
        </Modal>
      </SpaceBetween>
    </Container>
  );
}

export default function KvsMonitoring() {
  const { t } = useI18n();

  return (
    <ContentLayout
      header={
        <Header variant="h1" description={t("kvs.description")}>
          {t("kvs.heading")}
        </Header>
      }
    >
      <SpaceBetween size="l">
        <LiveStreamSection />
        <EventsSection />
        <AlertRulesSection />
      </SpaceBetween>
    </ContentLayout>
  );
}
