import { useState, useEffect, useRef, useCallback } from "react";
import { fetchAuthSession } from "aws-amplify/auth";
import {
  KinesisVideoClient,
  GetSignalingChannelEndpointCommand,
} from "@aws-sdk/client-kinesis-video";
import {
  KinesisVideoSignalingClient,
  GetIceServerConfigCommand,
} from "@aws-sdk/client-kinesis-video-signaling";
import {
  Container,
  Header,
  SpaceBetween,
  Grid,
  Box,
  StatusIndicator,
  ColumnLayout,
  Button,
  Alert,
} from "@cloudscape-design/components";
import { useStore } from "../store";
import { AUTH_DISABLED } from "../auth";

const DIGITAL_TWIN_API = import.meta.env.VITE_DIGITAL_TWIN_API;
const EXCAVATOR_ID = "excavator-1";

interface TwinState {
  x: number; y: number; z: number; yaw: number; updatedAt: string;
}

const CMDS: Record<string, string> = {
  forward: "f", backward: "b", left: "l", right: "r",
  rotateLeft: "rotl", rotateRight: "rotr",
  armUp: "armu", armDown: "armd", stop: "s",
};

const CMD_HIGHLIGHTS: Record<string, string[]> = {
  forward: ["left-track", "right-track"],
  backward: ["left-track", "right-track"],
  left: ["left-track", "right-track"],
  right: ["left-track", "right-track"],
  rotateLeft: ["cabin"],
  rotateRight: ["cabin"],
  armUp: ["hydraulic", "arm"],
  armDown: ["hydraulic", "arm"],
};

// ── Excavator SVG ────────────────────────────────────────────────────

function ExcavatorDiagram({ activeCmd, emergency }: { activeCmd: string | null; emergency: boolean }) {
  const lit = new Set(activeCmd ? CMD_HIGHLIGHTS[activeCmd] || [] : []);
  const tracks = lit.has("left-track") || lit.has("right-track");
  const cabin = lit.has("cabin");
  const arm = lit.has("hydraulic") || lit.has("arm");
  const ACTIVE = "#0972d3";
  const IDLE = "var(--color-text-body-secondary, #888)";
  const EMERGENCY = "#ff4d4f";
  const N = emergency ? EMERGENCY : IDLE;
  const trackColor = emergency ? EMERGENCY : tracks ? "#2ea043" : IDLE;
  const cabinColor = emergency ? EMERGENCY : cabin ? "#ff9900" : IDLE;
  const armColor = emergency ? EMERGENCY : arm ? ACTIVE : IDLE;
  const trackOpacity = tracks && !emergency ? 1 : 0.25;
  const cabinOpacity = cabin && !emergency ? 1 : 0.3;
  const armOpacity = arm && !emergency ? 0.9 : 0.3;

  return (
    <svg viewBox="0 0 440 260" width="100%" height="200" style={{ display: "block", color: N }}>
      <g opacity={trackOpacity}>
        <path d="M60 195 Q60 175 80 175 L170 175 Q190 175 190 195 L190 210 Q190 225 170 225 L80 225 Q60 225 60 210 Z" fill={trackColor} opacity={0.25} stroke={trackColor} strokeWidth="1.5" />
        <circle cx="82" cy="200" r="12" fill={trackColor} opacity={0.4} /><circle cx="125" cy="205" r="9" fill={trackColor} opacity={0.3} /><circle cx="168" cy="200" r="12" fill={trackColor} opacity={0.4} />
        <circle cx="82" cy="200" r="6" fill={trackColor} opacity={0.6} /><circle cx="168" cy="200" r="6" fill={trackColor} opacity={0.6} />
      </g>
      <text x="125" y="245" textAnchor="middle" fill={trackColor} fontSize="9" opacity={tracks ? 1 : 0.4}>LEFT TRACK</text>
      <g opacity={trackOpacity}>
        <path d="M200 195 Q200 175 220 175 L310 175 Q330 175 330 195 L330 210 Q330 225 310 225 L220 225 Q200 225 200 210 Z" fill={trackColor} opacity={0.25} stroke={trackColor} strokeWidth="1.5" />
        <circle cx="222" cy="200" r="12" fill={trackColor} opacity={0.4} /><circle cx="265" cy="205" r="9" fill={trackColor} opacity={0.3} /><circle cx="308" cy="200" r="12" fill={trackColor} opacity={0.4} />
        <circle cx="222" cy="200" r="6" fill={trackColor} opacity={0.6} /><circle cx="308" cy="200" r="6" fill={trackColor} opacity={0.6} />
      </g>
      <text x="265" y="245" textAnchor="middle" fill={trackColor} fontSize="9" opacity={tracks ? 1 : 0.4}>RIGHT TRACK</text>
      <rect x="185" y="185" width="20" height="20" rx="3" fill={N} opacity={0.35} />
      <ellipse cx="195" cy="172" rx="85" ry="8" fill={cabinColor} opacity={cabin ? 0.4 : 0.2} stroke={cabinColor} strokeOpacity={0.6} strokeWidth="1" />
      <g opacity={cabinOpacity}>
        <rect x="210" y="105" width="70" height="65" rx="6" fill={cabinColor} opacity={0.35} stroke={cabinColor} strokeOpacity={0.7} strokeWidth="1.5" />
        <rect x="220" y="112" width="40" height="30" rx="3" fill={cabinColor} opacity={0.15} stroke={cabinColor} strokeOpacity={0.5} strokeWidth="1" />
        <rect x="208" y="100" width="74" height="8" rx="3" fill={cabinColor} opacity={0.5} />
      </g>
      {cabin && <text x="245" y="95" textAnchor="middle" fill={cabinColor} fontSize="9" fontWeight="bold">CABIN</text>}
      <path d="M280 110 L340 120 L340 168 L280 170 Z" fill={N} opacity={0.2} stroke={N} strokeOpacity={0.5} strokeWidth="1" />
      <rect x="290" y="125" width="42" height="38" rx="4" fill={N} opacity={0.15} />
      <rect x="296" y="132" width="18" height="14" rx="2" fill={N} opacity={0.3} />
      <rect x="318" y="100" width="6" height="30" rx="2" fill={N} opacity={0.25} />
      <g opacity={armOpacity}>
        <polygon points="195,120 195,130 80,65 80,55" fill={armColor} opacity={0.4} />
        <line x1="195" y1="125" x2="80" y2="60" stroke={armColor} strokeWidth="2" opacity={0.7} />
        <polygon points="80,55 80,65 30,130 25,125" fill={armColor} opacity={0.35} />
        <line x1="80" y1="60" x2="28" y2="128" stroke={armColor} strokeWidth="1.5" opacity={0.6} />
        <path d="M25 125 L10 145 L15 155 L45 155 L40 140 L30 130 Z" fill={armColor} opacity={0.4} stroke={armColor} strokeWidth="1.5" />
        <line x1="15" y1="155" x2="13" y2="162" stroke={armColor} strokeWidth="2" opacity={0.5} />
        <line x1="25" y1="155" x2="23" y2="162" stroke={armColor} strokeWidth="2" opacity={0.5} />
        <line x1="35" y1="155" x2="33" y2="162" stroke={armColor} strokeWidth="2" opacity={0.5} />
        <line x1="200" y1="135" x2="120" y2="75" stroke={armColor} strokeWidth="4" strokeLinecap="round" opacity={0.5} />
        <circle cx="195" cy="125" r="5" fill={armColor} opacity={0.8} /><circle cx="80" cy="60" r="4" fill={armColor} opacity={0.8} /><circle cx="28" cy="128" r="3" fill={armColor} opacity={0.8} />
      </g>
      {arm && <text x="100" y="40" textAnchor="middle" fill={armColor} fontSize="9" fontWeight="bold">ARM</text>}
      {emergency && <text x="195" y="140" textAnchor="middle" fill={EMERGENCY} fontSize="16" fontWeight="bold" opacity={0.9}>⚠ EMERGENCY STOP</text>}
    </svg>
  );
}

// ── Voice Control Panel ──────────────────────────────────────────────

// Extend Window for SpeechRecognition
interface SpeechRecognitionEvent { results: { [index: number]: { [index: number]: { transcript: string } } }; }
interface SpeechRecognitionInstance { continuous: boolean; interimResults: boolean; lang: string; start(): void; stop(): void; onresult: ((e: SpeechRecognitionEvent) => void) | null; onerror: ((e: any) => void) | null; onend: (() => void) | null; }

function getRecognition(): SpeechRecognitionInstance | null {
  const W = window as any;
  const Ctor = W.SpeechRecognition || W.webkitSpeechRecognition;
  if (!Ctor) return null;
  return new Ctor() as SpeechRecognitionInstance;
}

function VoiceControl() {
  const sendMessage = useStore((s) => s.sendMessage);
  const voiceMsg = useStore((s) => (s as any)._voiceMsg) as { type: string; data: any; ts: number } | undefined;
  const [listening, setListening] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [transcript, setTranscript] = useState<string | null>(null);
  const [response, setResponse] = useState<string | null>(null);
  const [steps, setSteps] = useState<string[]>([]);
  const [supported] = useState(() => !!getRecognition());
  const recRef = useRef<SpeechRecognitionInstance | null>(null);
  const lastTsRef = useRef(0);

  // Handle voice messages from WebSocket
  useEffect(() => {
    if (!voiceMsg || voiceMsg.ts === lastTsRef.current) return;
    lastTsRef.current = voiceMsg.ts;
    if (voiceMsg.type === "voice_step") {
      setSteps((prev) => [...prev, voiceMsg.data?.message || ""]);
    } else if (voiceMsg.type === "voice_response") {
      const text = voiceMsg.data?.text || "Done.";
      setResponse(text);
      setProcessing(false);
      if ("speechSynthesis" in window) {
        const u = new SpeechSynthesisUtterance(text);
        u.rate = 1.1;
        speechSynthesis.speak(u);
      }
    } else if (voiceMsg.type === "voice_error") {
      setResponse(`Error: ${voiceMsg.data?.error || "Unknown error"}`);
      setProcessing(false);
    }
  }, [voiceMsg]);

  const startListening = useCallback(() => {
    const rec = getRecognition();
    if (!rec) return;
    rec.continuous = false;
    rec.interimResults = false;
    rec.lang = "en-US";
    rec.onresult = (e: SpeechRecognitionEvent) => {
      const text = e.results[0][0].transcript;
      setTranscript(text);
      setListening(false);
      setProcessing(true);
      setSteps(["🤖 Processing command..."]);
      setResponse(null);
      if (sendMessage) sendMessage({ action: "voice_control", payload: { text } });
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recRef.current = rec;
    setTranscript(null);
    setResponse(null);
    setSteps([]);
    setListening(true);
    rec.start();
  }, [sendMessage]);

  const stopListening = useCallback(() => {
    if (recRef.current) recRef.current.stop();
    setListening(false);
  }, []);

  if (!supported) {
    return (
      <Container header={<Header variant="h2">🎤 Voice Control (Strands Agent)</Header>}>
        <StatusIndicator type="warning">Speech recognition not supported in this browser. Use Chrome.</StatusIndicator>
      </Container>
    );
  }

  return (
    <Container header={<Header variant="h2" description="Tap the mic and speak a command">🎤 Voice Control (Strands Agent)</Header>}>
      <SpaceBetween size="m">
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <button
            onMouseDown={startListening}
            onMouseUp={stopListening}
            onTouchStart={(e) => { e.preventDefault(); startListening(); }}
            onTouchEnd={stopListening}
            disabled={processing}
            style={{
              width: 64, height: 64, borderRadius: "50%",
              border: `2px solid ${listening ? "#ff4d4f" : processing ? "#687078" : "#0972d3"}`,
              background: listening ? "#ff4d4f" : processing ? "#414750" : "#0972d3",
              color: "#fff", fontSize: 28, cursor: processing ? "wait" : "pointer",
              display: "flex", alignItems: "center", justifyContent: "center",
              boxShadow: listening ? "0 0 20px rgba(255,77,79,0.5)" : "0 0 12px rgba(9,114,211,0.3)",
              transition: "all 0.2s", flexShrink: 0,
            }}
          >{listening ? "⏺" : processing ? "⏳" : "🎤"}</button>

          <div style={{ flex: 1 }}>
            {listening && <StatusIndicator type="in-progress">Listening… Release to send</StatusIndicator>}
            {processing && !listening && <StatusIndicator type="loading">Processing voice command…</StatusIndicator>}
            {!listening && !processing && !response && (
              <Box color="text-body-secondary">Hold the mic and say a command like "move forward for 3 seconds"</Box>
            )}
            {steps.length > 0 && (
              <div style={{ marginTop: 4 }}>
                {steps.map((s, i) => <Box key={i} variant="small" color="text-body-secondary">{s}</Box>)}
              </div>
            )}
            {transcript && (
              <Box margin={{ top: "xs" }}>
                <Box variant="small" color="text-body-secondary">You said:</Box>
                <Box variant="p"><em>"{transcript}"</em></Box>
              </Box>
            )}
            {response && (
              <Box margin={{ top: "xs" }}>
                <Box variant="small" color="text-body-secondary">Agent:</Box>
                <Box variant="p">{response}</Box>
              </Box>
            )}
          </div>
        </div>
        <Box variant="small" color="text-body-secondary">
          Try: "go forward for 3 seconds" · "turn left" · "rotate the cabin right for 2 seconds" · "raise the arm" · "stop"
        </Box>
      </SpaceBetween>
    </Container>
  );
}

// ── KVS WebRTC Live Camera Feed ──────────────────────────────────────

const SIGNALING_CHANNEL_ARN = import.meta.env.VITE_KVS_SIGNALING_CHANNEL_ARN || "";
const KVS_REGION = import.meta.env.VITE_REGION || "us-east-1";
const ARN_PATTERN = /^arn:aws:kinesisvideo:[a-z0-9-]+:\d{12}:channel\/[^/]+\/\d+$/;

declare global {
  interface Window {
    KVSWebRTC: { SignalingClient: any; Role: { MASTER: string; VIEWER: string } };
  }
}

let kvsLoaded = false;
async function loadKvsSdk(): Promise<typeof window.KVSWebRTC> {
  if (window.KVSWebRTC) return window.KVSWebRTC;
  if (kvsLoaded) throw new Error("KVS WebRTC SDK failed to load");
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://unpkg.com/amazon-kinesis-video-streams-webrtc/dist/kvs-webrtc.min.js";
    s.onload = () => { kvsLoaded = true; resolve(window.KVSWebRTC); };
    s.onerror = () => { kvsLoaded = true; reject(new Error("Failed to load KVS WebRTC SDK")); };
    document.head.appendChild(s);
  });
}

async function getAwsCredentials() {
  if (!AUTH_DISABLED) {
    try { const session = await fetchAuthSession(); if (session.credentials) return session.credentials; } catch { /* */ }
  }
  const ak = import.meta.env.VITE_AWS_ACCESS_KEY_ID;
  const sk = import.meta.env.VITE_AWS_SECRET_ACCESS_KEY;
  const st = import.meta.env.VITE_AWS_SESSION_TOKEN;
  if (ak && sk) return { accessKeyId: ak, secretAccessKey: sk, sessionToken: st };
  throw new Error("No AWS credentials available.");
}

type KvsConnectionState = "idle" | "connecting" | "connected" | "failed" | "closed";

function useKvsViewer() {
  const [state, setState] = useState<KvsConnectionState>("idle");
  const [error, setError] = useState<string | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const sigRef = useRef<any>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const cleanedRef = useRef(false);

  const cleanup = useCallback(() => {
    if (cleanedRef.current) return;
    cleanedRef.current = true;
    try { sigRef.current?.close(); } catch { /* */ }
    sigRef.current = null;
    try { pcRef.current?.close(); } catch { /* */ }
    pcRef.current = null;
  }, []);

  const disconnect = useCallback(() => {
    cleanup();
    setState((p) => (p === "idle" || p === "closed" ? p : "closed"));
    setRemoteStream(null);
  }, [cleanup]);

  const connect = useCallback(async () => {
    if (!ARN_PATTERN.test(SIGNALING_CHANNEL_ARN)) { setError("Invalid channel ARN"); setState("failed"); return; }
    setState("connecting"); setError(null); cleanedRef.current = false;
    try {
      const creds = await getAwsCredentials();
      const credObj = { accessKeyId: creds.accessKeyId, secretAccessKey: creds.secretAccessKey, sessionToken: creds.sessionToken };
      const kvs = new KinesisVideoClient({ region: KVS_REGION, credentials: credObj });
      const epResp = await kvs.send(new GetSignalingChannelEndpointCommand({
        ChannelARN: SIGNALING_CHANNEL_ARN,
        SingleMasterChannelEndpointConfiguration: { Protocols: ["WSS", "HTTPS"], Role: "VIEWER" },
      }));
      const eps = epResp.ResourceEndpointList ?? [];
      const wss = eps.find((e) => e.Protocol === "WSS")?.ResourceEndpoint;
      const https = eps.find((e) => e.Protocol === "HTTPS")?.ResourceEndpoint;
      if (!wss || !https) throw new Error("Failed to get signaling endpoints");

      const sigApi = new KinesisVideoSignalingClient({ region: KVS_REGION, credentials: credObj, endpoint: https });
      const iceResp = await sigApi.send(new GetIceServerConfigCommand({ ChannelARN: SIGNALING_CHANNEL_ARN }));
      const iceServers: RTCIceServer[] = [
        { urls: `stun:stun.kinesisvideo.${KVS_REGION}.amazonaws.com:443` },
        ...(iceResp.IceServerList ?? []).map((s) => ({ urls: s.Uris ?? [], username: s.Username, credential: s.Password })),
      ];

      const pc = new RTCPeerConnection({ iceServers });
      pcRef.current = pc;
      pc.oniceconnectionstatechange = () => {
        const st = pc.iceConnectionState;
        if (st === "connected" || st === "completed") setState("connected");
        else if (st === "failed") { setError("ICE connection failed."); setState("failed"); cleanup(); }
      };

      const SDK = await loadKvsSdk();
      const sig = new SDK.SignalingClient({
        channelARN: SIGNALING_CHANNEL_ARN, channelEndpoint: wss,
        role: SDK.Role.VIEWER, region: KVS_REGION, credentials: credObj,
        clientId: crypto.randomUUID(),
      });
      sigRef.current = sig;

      const remote = new MediaStream();
      setRemoteStream(remote);
      pc.ontrack = (ev) => { remote.addTrack(ev.track); setRemoteStream(new MediaStream(remote.getTracks())); };
      sig.on("open", async () => {
        const offer = await pc.createOffer({ offerToReceiveVideo: true, offerToReceiveAudio: false });
        await pc.setLocalDescription(offer);
        sig.sendSdpOffer(pc.localDescription!);
      });
      sig.on("sdpAnswer", async (ans: RTCSessionDescriptionInit) => { await pc.setRemoteDescription(ans); });
      sig.on("iceCandidate", (c: RTCIceCandidate) => pc.addIceCandidate(c));
      pc.onicecandidate = ({ candidate }: RTCPeerConnectionIceEvent) => { if (candidate) sig.sendIceCandidate(candidate); };
      sig.on("error", (err: Error) => { setError(`Signaling: ${err.message}`); setState("failed"); cleanup(); });
      sig.on("close", () => { if (!cleanedRef.current) setState("closed"); });
      sig.open();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Connection failed");
      setState("failed"); cleanup();
    }
  }, [cleanup]);

  useEffect(() => () => { cleanup(); }, [cleanup]);
  return { remoteStream, state, error, connect, disconnect };
}

function LiveCameraFeed() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const { remoteStream, state, error, connect, disconnect } = useKvsViewer();

  useEffect(() => {
    if (videoRef.current && remoteStream) videoRef.current.srcObject = remoteStream;
  }, [remoteStream]);

  const isActive = state === "connecting" || state === "connected";
  const canConnect = !isActive && (state === "idle" || state === "closed" || state === "failed");

  const statusMap: Record<KvsConnectionState, { type: "stopped" | "pending" | "success" | "error" | "info"; label: string }> = {
    idle: { type: "stopped", label: "Idle" },
    connecting: { type: "pending", label: "Connecting..." },
    connected: { type: "success", label: "Connected" },
    failed: { type: "error", label: "Failed" },
    closed: { type: "info", label: "Closed" },
  };
  const { type, label } = statusMap[state];

  return (
    <Container header={<Header variant="h2" description="Live camera feed via KVS WebRTC">📹 Live Camera Feed</Header>}>
      <SpaceBetween size="s">
        {error && <Alert type="error" dismissible onDismiss={() => {}}>{error}</Alert>}
        {remoteStream ? (
          <div style={{ background: "#000", borderRadius: 8, overflow: "hidden" }}>
            <video ref={videoRef} autoPlay muted playsInline style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
          </div>
        ) : (
          <div style={{ background: "#0d1117", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", minHeight: 180 }}>
            <Box variant="p" color="text-body-secondary" textAlign="center">
              No stream connected.<br />Click Connect to watch the live feed.
            </Box>
          </div>
        )}
        <SpaceBetween direction="horizontal" size="s" alignItems="center">
          {canConnect && <Button variant="primary" onClick={connect}>Connect</Button>}
          {isActive && <Button onClick={disconnect}>Disconnect</Button>}
          <StatusIndicator type={type}>{label}</StatusIndicator>
        </SpaceBetween>
      </SpaceBetween>
    </Container>
  );
}

// ── Main Component ───────────────────────────────────────────────────

export default function DigitalTwin() {
  const [twin, setTwin] = useState<TwinState | null>(null);
  const [activeCmd, setActiveCmd] = useState<string | null>(null);
  const [emergency, setEmergency] = useState(false);
  const holdRef = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  const sendMessage = useStore((s) => s.sendMessage);

  const publish = useCallback((cmd: string) => {
    if (sendMessage) sendMessage({ action: "digital_twin", payload: { command: cmd } });
  }, [sendMessage]);

  const resetToOrigin = useCallback(() => {
    if (sendMessage) sendMessage({ action: "digital_twin", payload: { command: "reset" } });
    setTwin({ x: 0, y: 0, z: 0, yaw: 0, updatedAt: new Date().toISOString() });
  }, [sendMessage]);

  const startHold = useCallback((cmd: string) => {
    if (emergency) return;
    setActiveCmd(cmd);
    publish(CMDS[cmd]);
    holdRef.current = setInterval(() => publish(CMDS[cmd]), 200);
  }, [publish, emergency]);

  const stopHold = useCallback(() => {
    clearInterval(holdRef.current);
    if (activeCmd) { publish("s"); setActiveCmd(null); }
  }, [publish, activeCmd]);

  const triggerEmergency = useCallback(() => {
    clearInterval(holdRef.current); publish("s"); setActiveCmd(null); setEmergency(true);
  }, [publish]);

  const clearEmergency = useCallback(() => setEmergency(false), []);

  useEffect(() => {
    const poll = async () => { try { const r = await fetch(`${DIGITAL_TWIN_API}excavator/${EXCAVATOR_ID}`); if (r.ok) setTwin(await r.json()); } catch { /* */ } };
    poll(); const id = setInterval(poll, 2000); return () => clearInterval(id);
  }, []);

  useEffect(() => () => clearInterval(holdRef.current), []);

  const isMoving = activeCmd !== null;

  const btn = (cmd: string, label: string, icon: string, size = 52) => (
    <button
      onMouseDown={() => startHold(cmd)} onMouseUp={stopHold} onMouseLeave={stopHold}
      onTouchStart={(e) => { e.preventDefault(); startHold(cmd); }} onTouchEnd={stopHold}
      disabled={emergency}
      style={{
        width: size, height: size, borderRadius: 8, border: "1px solid #545b64",
        background: activeCmd === cmd ? "#0972d3" : emergency ? "#414750" : "#1a1f27",
        color: activeCmd === cmd ? "#fff" : emergency ? "#687078" : "#d1d5db",
        fontSize: size * 0.4, cursor: emergency ? "not-allowed" : "pointer",
        display: "flex", alignItems: "center", justifyContent: "center",
        transition: "background 0.1s", userSelect: "none",
      }}
      title={label}
    >{icon}</button>
  );

  return (
    <SpaceBetween size="l">
      <Header variant="h1" description="Control the physical ESP32 excavator via IoT Core MQTT">
        Digital Twin — Excavator Control
      </Header>

      <Grid gridDefinition={[{ colspan: 8 }, { colspan: 4 }]}>
        <Container><ExcavatorDiagram activeCmd={activeCmd} emergency={emergency} /></Container>
        <LiveCameraFeed />
      </Grid>

      <Grid gridDefinition={[{ colspan: 4 }, { colspan: 4 }, { colspan: 4 }]}>
        <Container header={<Header variant="h2">Movement</Header>}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
            <div>{btn("forward", "Forward", "▲", 56)}</div>
            <div style={{ display: "flex", gap: 6 }}>
              {btn("left", "Left", "◀", 56)}
              <button onClick={isMoving ? stopHold : undefined} disabled={!isMoving}
                style={{ width: 56, height: 56, borderRadius: 8, border: "1px solid #545b64", background: isMoving ? "#545b64" : "#1a1f27", color: isMoving ? "#fff" : "#414750", fontSize: 22, cursor: isMoving ? "pointer" : "default", display: "flex", alignItems: "center", justifyContent: "center" }}
                title="Stop">⏹</button>
              {btn("right", "Right", "▶", 56)}
            </div>
            <div>{btn("backward", "Backward", "▼", 56)}</div>
          </div>
          <Box variant="small" color="text-body-secondary" textAlign="center" margin={{ top: "s" }}>Hold to move · Release to stop</Box>
        </Container>

        <Container header={<Header variant="h2">Cabin & Arm</Header>}>
          <SpaceBetween size="m">
            <div>
              <Box variant="h4" margin={{ bottom: "xs" }}>Cabin Rotation</Box>
              <div style={{ display: "flex", gap: 8, justifyContent: "center" }}>
                {btn("rotateLeft", "Rotate Left", "↺", 52)}
                {btn("rotateRight", "Rotate Right", "↻", 52)}
              </div>
            </div>
            <div>
              <Box variant="h4" margin={{ bottom: "xs" }}>Arm</Box>
              <div style={{ display: "flex", gap: 8, justifyContent: "center" }}>
                {btn("armUp", "Arm Up", "⤒", 52)}
                {btn("armDown", "Arm Down", "⤓", 52)}
              </div>
            </div>
          </SpaceBetween>
        </Container>

        <Container header={<Header variant="h2">Emergency</Header>}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>
            <button onClick={emergency ? clearEmergency : triggerEmergency}
              style={{
                width: 100, height: 100, borderRadius: "50%",
                border: `3px solid ${emergency ? "#ff4d4f" : "#d91515"}`,
                background: emergency ? "#ff4d4f" : "#d91515",
                color: "#fff", fontSize: 14, fontWeight: 700, cursor: "pointer",
                boxShadow: emergency ? "0 0 24px rgba(255,77,79,0.6)" : "0 0 12px rgba(217,21,21,0.3)",
                transition: "all 0.2s",
              }}>{emergency ? "CLEAR" : "E-STOP"}</button>
            <StatusIndicator type={emergency ? "error" : "success"}>
              {emergency ? "EMERGENCY — All motors stopped" : "System OK"}
            </StatusIndicator>
          </div>
        </Container>
      </Grid>

      <Grid gridDefinition={[{ colspan: 6 }, { colspan: 6 }]}>
        <Container header={<Header variant="h2">Live Status</Header>}>
          <SpaceBetween size="xs">
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{ width: 12, height: 12, borderRadius: "50%", background: emergency ? "#ff4d4f" : isMoving ? "#0972d3" : "#2ea043", boxShadow: `0 0 8px ${emergency ? "#ff4d4f" : isMoving ? "#0972d3" : "#2ea043"}` }} />
              <Box variant="h3" color={emergency ? "text-status-error" : undefined}>
                {emergency ? "EMERGENCY STOP" : isMoving ? `Moving — ${activeCmd}` : "Idle"}
              </Box>
            </div>
            {activeCmd && !emergency && (
              <Box variant="small" color="text-body-secondary">MQTT: <code>motor/cmd</code> → <code>{CMDS[activeCmd]}</code> (repeating at 200ms)</Box>
            )}
          </SpaceBetween>
        </Container>

        <Container header={<Header variant="h2" actions={
          <button onClick={resetToOrigin} style={{
            padding: "4px 12px", borderRadius: 6, border: "1px solid #545b64",
            background: "#1a1f27", color: "#d1d5db", fontSize: 13, cursor: "pointer",
          }}>⟲ Reset to Origin</button>
        }>Twin State (Unreal Engine)</Header>}>
          {twin ? (
            <ColumnLayout columns={4} variant="text-grid">
              <div><Box variant="awsui-key-label">X</Box><Box>{twin.x.toFixed(2)}</Box></div>
              <div><Box variant="awsui-key-label">Y</Box><Box>{twin.y.toFixed(2)}</Box></div>
              <div><Box variant="awsui-key-label">Z</Box><Box>{twin.z.toFixed(2)}</Box></div>
              <div><Box variant="awsui-key-label">Yaw</Box><Box>{twin.yaw.toFixed(1)}°</Box></div>
            </ColumnLayout>
          ) : (
            <StatusIndicator type="loading">Loading…</StatusIndicator>
          )}
          {twin?.updatedAt && (
            <Box variant="small" color="text-body-secondary" margin={{ top: "xs" }}>Updated: {new Date(twin.updatedAt).toLocaleTimeString()}</Box>
          )}
        </Container>
      </Grid>

      <VoiceControl />
    </SpaceBetween>
  );
}
