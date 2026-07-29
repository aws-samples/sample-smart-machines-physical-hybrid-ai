import { useState, useEffect, useRef, useCallback } from "react";
import {
  Container,
  Header,
  SpaceBetween,
  Grid,
  Box,
  StatusIndicator,
  ColumnLayout,
  LineChart,
} from "@cloudscape-design/components";
import { useStore } from "../store";
import { useI18n } from "../i18n";
import ExcavatorVisual from "../components/MachineVisual/ExcavatorVisual";

const DIGITAL_TWIN_API = import.meta.env.VITE_DIGITAL_TWIN_API;
const EXCAVATOR_ID = "excavator-1";

interface SensorPoint {
  timestamp: number;
  [key: string]: any;
}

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

function ExcavatorDiagram({ activeCmd, emergency, resetKey }: { activeCmd: string | null; emergency: boolean; resetKey: number }) {
  const [posX, setPosX] = useState(0);
  const [posZ, setPosZ] = useState(0);
  const [cabinAngle, setCabinAngle] = useState(0);
  const [armAngle, setArmAngle] = useState(-15);
  const animRef = useRef<ReturnType<typeof setInterval> | undefined>(undefined);

  useEffect(() => {
    setPosX(0); setPosZ(0); setCabinAngle(0); setArmAngle(-15);
  }, [resetKey]);

  useEffect(() => {
    clearInterval(animRef.current);
    if (!activeCmd || emergency) return;
    animRef.current = setInterval(() => {
      switch (activeCmd) {
        case "forward": setPosZ((p) => Math.min(120, p + 3)); break;
        case "backward": setPosZ((p) => Math.max(-120, p - 3)); break;
        case "left": setPosX((p) => Math.max(-120, p - 3)); break;
        case "right": setPosX((p) => Math.min(120, p + 3)); break;
        case "rotateLeft": setCabinAngle((a) => a - 2); break;
        case "rotateRight": setCabinAngle((a) => a + 2); break;
        case "armUp": setArmAngle((a) => Math.min(25, a + 1.2)); break;
        case "armDown": setArmAngle((a) => Math.max(-40, a - 1.2)); break;
      }
    }, 50);
    return () => clearInterval(animRef.current);
  }, [activeCmd, emergency]);

  const lit = new Set(activeCmd ? CMD_HIGHLIGHTS[activeCmd] || [] : []);
  const tracks = lit.has("left-track") || lit.has("right-track");
  const cabin = lit.has("cabin");
  const arm = lit.has("hydraulic") || lit.has("arm");
  const ACTIVE = "#0972d3";
  const IDLE = "rgba(180,180,180,0.6)";
  const EMERGENCY = "#ff4d4f";
  const trackColor = emergency ? EMERGENCY : tracks ? "#2ea043" : IDLE;
  const cabinColor = emergency ? EMERGENCY : cabin ? "#ff9900" : "rgba(200,160,50,0.6)";
  const armColor = emergency ? EMERGENCY : arm ? ACTIVE : "rgba(100,160,220,0.6)";
  const bodyColor = emergency ? EMERGENCY : "rgba(160,160,160,0.5)";

  // Isometric projection helpers
  const iso = (x: number, y: number, z: number) => ({
    sx: 220 + (x - z) * 0.7,
    sy: 180 + (x + z) * 0.35 - y,
  });

  // Base position in 3D space
  const bx = posX, bz = posZ;

  // Track positions (left and right)
  const tl1 = iso(bx - 30, 0, bz - 15); const tl2 = iso(bx + 30, 0, bz - 15);
  const tr1 = iso(bx - 30, 0, bz + 15); const tr2 = iso(bx + 30, 0, bz + 15);

  // Body center
  const bc = iso(bx, 20, bz);

  // Cabin (rotated)
  const cabRad = cabinAngle * Math.PI / 180;
  const cabOffX = Math.cos(cabRad) * 0;
  const cabOffZ = Math.sin(cabRad) * 0;
  const cabCenter = iso(bx + cabOffX, 45, bz + cabOffZ);

  // Arm joints
  const armRad = (armAngle) * Math.PI / 180;
  const shoulderX = bx + Math.cos(cabRad) * (-20);
  const shoulderZ = bz + Math.sin(cabRad) * (-20);
  const shoulder = iso(shoulderX, 50, shoulderZ);

  const elbowDist = 70;
  const elbowX = shoulderX + Math.cos(cabRad) * (-elbowDist * Math.cos(armRad));
  const elbowZ = shoulderZ + Math.sin(cabRad) * (-elbowDist * Math.cos(armRad));
  const elbowY = 50 + elbowDist * Math.sin(armRad);
  const elbow = iso(elbowX, elbowY, elbowZ);

  const wristDist = 50;
  const armRad2 = armRad + 0.6;
  const wristX = elbowX + Math.cos(cabRad) * (-wristDist * Math.cos(armRad2));
  const wristZ = elbowZ + Math.sin(cabRad) * (-wristDist * Math.cos(armRad2));
  const wristY = elbowY + wristDist * Math.sin(armRad2);
  const wrist = iso(wristX, wristY, wristZ);

  return (
    <svg viewBox="0 0 440 320" width="100%" height="450" style={{ display: "block" }}>
      {/* Ground grid */}
      {[-60, -30, 0, 30, 60].map((gz) =>
        <line key={`gz${gz}`} x1={iso(-100, 0, gz).sx} y1={iso(-100, 0, gz).sy} x2={iso(100, 0, gz).sx} y2={iso(100, 0, gz).sy} stroke="rgba(255,255,255,0.04)" strokeWidth="0.5" />
      )}
      {[-60, -30, 0, 30, 60].map((gx) =>
        <line key={`gx${gx}`} x1={iso(gx, 0, -60).sx} y1={iso(gx, 0, -60).sy} x2={iso(gx, 0, 60).sx} y2={iso(gx, 0, 60).sy} stroke="rgba(255,255,255,0.04)" strokeWidth="0.5" />
      )}

      {/* Shadow */}
      <ellipse cx={bc.sx} cy={bc.sy + 22} rx={42} ry={14} fill="rgba(0,0,0,0.25)" />

      {/* Left track — rounded shape */}
      <path d={`M${tl1.sx},${tl1.sy} L${tl2.sx},${tl2.sy}`} stroke={trackColor} strokeWidth="12" strokeLinecap="round" opacity={0.5} />
      <path d={`M${tl1.sx},${tl1.sy} L${tl2.sx},${tl2.sy}`} stroke={trackColor} strokeWidth="6" strokeLinecap="round" opacity={0.3} strokeDasharray={tracks ? "4 4" : "none"} />
      <circle cx={tl1.sx} cy={tl1.sy} r="7" fill={trackColor} opacity={0.7} stroke={trackColor} strokeWidth="1" />
      <circle cx={tl2.sx} cy={tl2.sy} r="7" fill={trackColor} opacity={0.7} stroke={trackColor} strokeWidth="1" />
      <circle cx={(tl1.sx + tl2.sx) / 2} cy={(tl1.sy + tl2.sy) / 2} r="5" fill={trackColor} opacity={0.5} />
      {tracks && <circle cx={(tl1.sx + tl2.sx) / 2} cy={(tl1.sy + tl2.sy) / 2} r="3" fill="#fff" opacity={0.8}><animate attributeName="opacity" values="1;0.2;1" dur="0.25s" repeatCount="indefinite" /></circle>}

      {/* Right track */}
      <path d={`M${tr1.sx},${tr1.sy} L${tr2.sx},${tr2.sy}`} stroke={trackColor} strokeWidth="12" strokeLinecap="round" opacity={0.5} />
      <path d={`M${tr1.sx},${tr1.sy} L${tr2.sx},${tr2.sy}`} stroke={trackColor} strokeWidth="6" strokeLinecap="round" opacity={0.3} strokeDasharray={tracks ? "4 4" : "none"} />
      <circle cx={tr1.sx} cy={tr1.sy} r="7" fill={trackColor} opacity={0.7} stroke={trackColor} strokeWidth="1" />
      <circle cx={tr2.sx} cy={tr2.sy} r="7" fill={trackColor} opacity={0.7} stroke={trackColor} strokeWidth="1" />
      <circle cx={(tr1.sx + tr2.sx) / 2} cy={(tr1.sy + tr2.sy) / 2} r="5" fill={trackColor} opacity={0.5} />
      {tracks && <circle cx={(tr1.sx + tr2.sx) / 2} cy={(tr1.sy + tr2.sy) / 2} r="3" fill="#fff" opacity={0.8}><animate attributeName="opacity" values="1;0.2;1" dur="0.25s" repeatCount="indefinite" /></circle>}

      {/* Body platform — top face */}
      <polygon points={`${iso(bx - 25, 12, bz - 14).sx},${iso(bx - 25, 12, bz - 14).sy} ${iso(bx + 28, 12, bz - 14).sx},${iso(bx + 28, 12, bz - 14).sy} ${iso(bx + 28, 12, bz + 14).sx},${iso(bx + 28, 12, bz + 14).sy} ${iso(bx - 25, 12, bz + 14).sx},${iso(bx - 25, 12, bz + 14).sy}`} fill={bodyColor} opacity={0.5} stroke={bodyColor} strokeWidth="1" />
      {/* Body — front face */}
      <polygon points={`${iso(bx - 25, 3, bz - 14).sx},${iso(bx - 25, 3, bz - 14).sy} ${iso(bx - 25, 12, bz - 14).sx},${iso(bx - 25, 12, bz - 14).sy} ${iso(bx + 28, 12, bz - 14).sx},${iso(bx + 28, 12, bz - 14).sy} ${iso(bx + 28, 3, bz - 14).sx},${iso(bx + 28, 3, bz - 14).sy}`} fill={bodyColor} opacity={0.35} />
      {/* Body — side face */}
      <polygon points={`${iso(bx + 28, 3, bz - 14).sx},${iso(bx + 28, 3, bz - 14).sy} ${iso(bx + 28, 12, bz - 14).sx},${iso(bx + 28, 12, bz - 14).sy} ${iso(bx + 28, 12, bz + 14).sx},${iso(bx + 28, 12, bz + 14).sy} ${iso(bx + 28, 3, bz + 14).sx},${iso(bx + 28, 3, bz + 14).sy}`} fill={bodyColor} opacity={0.25} />

      {/* Counterweight (rear) */}
      {(() => { const cw = iso(bx + 22, 22, bz); return <ellipse cx={cw.sx} cy={cw.sy} rx={14} ry={8} fill="#555" opacity={0.5} stroke="#666" strokeWidth="1" />; })()}

      {/* Engine housing */}
      {(() => {
        const e1 = iso(bx + 8, 12, bz - 8); const e2 = iso(bx + 24, 12, bz - 8);
        const e3 = iso(bx + 24, 24, bz - 8); const e4 = iso(bx + 8, 24, bz - 8);
        const e5 = iso(bx + 24, 12, bz + 8); const e6 = iso(bx + 24, 24, bz + 8);
        return <>
          <polygon points={`${e1.sx},${e1.sy} ${e2.sx},${e2.sy} ${e3.sx},${e3.sy} ${e4.sx},${e4.sy}`} fill="#4a4a4a" opacity={0.5} stroke="#666" strokeWidth="0.5" />
          <polygon points={`${e2.sx},${e2.sy} ${e5.sx},${e5.sy} ${e6.sx},${e6.sy} ${e3.sx},${e3.sy}`} fill="#3a3a3a" opacity={0.4} />
        </>;
      })()}

      {/* Exhaust pipe */}
      {(() => { const ex = iso(bx + 20, 28, bz - 4); return <rect x={ex.sx - 2} y={ex.sy - 10} width="4" height="10" rx="1" fill="#555" opacity={0.6} />; })()}

      {/* Turntable ring */}
      {(() => { const ring = iso(bx - 5, 13, bz); return <ellipse cx={ring.sx} cy={ring.sy} rx={10} ry={5} fill="none" stroke={cabinColor} strokeWidth="1.5" opacity={0.4} />; })()}

      {/* Cabin */}
      <g>
        {/* Cabin body */}
        <rect x={cabCenter.sx - 20} y={cabCenter.sy - 28} width="40" height="34" rx="4" fill={cabinColor} opacity={0.45} stroke={cabinColor} strokeWidth="1.5" />
        {/* Roof */}
        <rect x={cabCenter.sx - 22} y={cabCenter.sy - 31} width="44" height="5" rx="2" fill={cabinColor} opacity={0.6} />
        {/* Windshield */}
        <rect x={cabCenter.sx - 15} y={cabCenter.sy - 24} width="18" height="18" rx="2" fill="rgba(100,200,255,0.15)" stroke="rgba(100,200,255,0.4)" strokeWidth="1" />
        {/* Door */}
        <rect x={cabCenter.sx + 6} y={cabCenter.sy - 20} width="10" height="20" rx="1" fill={cabinColor} opacity={0.2} stroke={cabinColor} strokeWidth="0.5" />
        {cabin && <text x={cabCenter.sx} y={cabCenter.sy - 36} textAnchor="middle" fill={cabinColor} fontSize="10" fontWeight="bold">↻ {cabinAngle.toFixed(0)}°</text>}
      </g>

      {/* Boom (main arm segment) */}
      <line x1={shoulder.sx} y1={shoulder.sy} x2={elbow.sx} y2={elbow.sy} stroke={armColor} strokeWidth="7" strokeLinecap="round" opacity={0.75} />
      <line x1={shoulder.sx} y1={shoulder.sy} x2={elbow.sx} y2={elbow.sy} stroke={armColor} strokeWidth="3" strokeLinecap="round" opacity={0.4} />
      {/* Hydraulic cylinder on boom */}
      <line x1={shoulder.sx + 4} y1={shoulder.sy + 3} x2={(shoulder.sx + elbow.sx) / 2 + 3} y2={(shoulder.sy + elbow.sy) / 2 + 2} stroke="#888" strokeWidth="2.5" strokeLinecap="round" opacity={0.5} />
      <line x1={(shoulder.sx + elbow.sx) / 2 + 3} y1={(shoulder.sy + elbow.sy) / 2 + 2} x2={elbow.sx + 2} y2={elbow.sy + 2} stroke="#aaa" strokeWidth="1.5" strokeLinecap="round" opacity={0.5} />

      {/* Stick (second arm segment) */}
      <line x1={elbow.sx} y1={elbow.sy} x2={wrist.sx} y2={wrist.sy} stroke={armColor} strokeWidth="5" strokeLinecap="round" opacity={0.7} />

      {/* Bucket */}
      <polygon points={`${wrist.sx - 8},${wrist.sy} ${wrist.sx - 12},${wrist.sy + 14} ${wrist.sx + 12},${wrist.sy + 14} ${wrist.sx + 8},${wrist.sy}`} fill={armColor} opacity={0.55} stroke={armColor} strokeWidth="1.5" />
      {/* Bucket teeth */}
      <line x1={wrist.sx - 9} y1={wrist.sy + 14} x2={wrist.sx - 9} y2={wrist.sy + 18} stroke={armColor} strokeWidth="1.5" opacity={0.6} />
      <line x1={wrist.sx - 3} y1={wrist.sy + 14} x2={wrist.sx - 3} y2={wrist.sy + 18} stroke={armColor} strokeWidth="1.5" opacity={0.6} />
      <line x1={wrist.sx + 3} y1={wrist.sy + 14} x2={wrist.sx + 3} y2={wrist.sy + 18} stroke={armColor} strokeWidth="1.5" opacity={0.6} />
      <line x1={wrist.sx + 9} y1={wrist.sy + 14} x2={wrist.sx + 9} y2={wrist.sy + 18} stroke={armColor} strokeWidth="1.5" opacity={0.6} />

      {/* Joints */}
      <circle cx={shoulder.sx} cy={shoulder.sy} r="6" fill={armColor} opacity={0.9} stroke="#fff" strokeWidth="1" strokeOpacity={0.3} />
      <circle cx={elbow.sx} cy={elbow.sy} r="5" fill={armColor} opacity={0.85} stroke="#fff" strokeWidth="1" strokeOpacity={0.3} />
      <circle cx={wrist.sx} cy={wrist.sy} r="4" fill={armColor} opacity={0.8} />

      {/* Emergency overlay */}
      {emergency && <>
        <rect x="0" y="0" width="440" height="320" fill="rgba(255,0,0,0.06)" />
        <text x="220" y="160" textAnchor="middle" fill={EMERGENCY} fontSize="18" fontWeight="bold">⚠ EMERGENCY STOP</text>
      </>}

      {/* Position label */}
      <text x="10" y="310" fill="rgba(255,255,255,0.3)" fontSize="9">X:{posX.toFixed(0)} Z:{posZ.toFixed(0)} Cabin:{cabinAngle.toFixed(0)}° Arm:{armAngle.toFixed(0)}°</text>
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

function VoiceControl({ onCommand }: { onCommand?: (text: string) => void }) {
  const { t } = useI18n();
  const sendMessage = useStore((s) => s.sendMessage);
  const voiceMsg = useStore((s) => (s as any)._voiceMsg) as { type: string; data: any; ts: number } | undefined;
  const [listening, setListening] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [transcript, setTranscript] = useState<string | null>(null);
  const [response, setResponse] = useState<string | null>(null);
  const [steps, setSteps] = useState<string[]>([]);
  const [supported] = useState(() => !!getRecognition());
  const [textCmd, setTextCmd] = useState("");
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
      setSteps([`🤖 ${t("twin.processing")}`]);
      setResponse(null);
      if (onCommand) onCommand(text);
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
      <Container header={<Header variant="h2">🎤 {t("twin.voiceTitle")}</Header>}>
        <StatusIndicator type="warning">{t("twin.notSupported")}</StatusIndicator>
      </Container>
    );
  }

  return (
    <Container header={<Header variant="h2" description={t("twin.voiceDesc")}>🎤 {t("twin.voiceTitle")}</Header>}>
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
            {listening && <StatusIndicator type="in-progress">{t("twin.listening")}</StatusIndicator>}
            {processing && !listening && <StatusIndicator type="loading">{t("twin.processing")}</StatusIndicator>}
            {!listening && !processing && !response && (
              <Box color="text-body-secondary">{t("twin.voiceHint")}</Box>
            )}
            {steps.length > 0 && (
              <div style={{ marginTop: 4 }}>
                {steps.map((s, i) => <Box key={i} variant="small" color="text-body-secondary">{s}</Box>)}
              </div>
            )}
            {transcript && (
              <Box margin={{ top: "xs" }}>
                <Box variant="small" color="text-body-secondary">{t("twin.youSaid")}</Box>
                <Box variant="p"><em>"{transcript}"</em></Box>
              </Box>
            )}
            {response?.trim() && (
              <Box margin={{ top: "xs" }}>
                <Box variant="small" color="text-body-secondary">{t("twin.agent")}</Box>
                <Box variant="p">{response}</Box>
              </Box>
            )}
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <input
            value={textCmd}
            onChange={(e) => setTextCmd(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && textCmd.trim() && !processing) {
                const text = textCmd.trim();
                setTextCmd("");
                setTranscript(text);
                setProcessing(true);
                setSteps([`🤖 ${t("twin.processing")}`]);
                setResponse(null);
                if (onCommand) onCommand(text);
                if (sendMessage) sendMessage({ action: "voice_control", payload: { text } });
              }
            }}
            placeholder={t("twin.typeCmdPlaceholder")}
            disabled={processing}
            style={{ flex: 1, padding: "8px 12px", borderRadius: 8, border: "1px solid rgba(255,255,255,0.2)", background: "rgba(255,255,255,0.06)", color: "inherit", fontSize: 13, outline: "none" }}
          />
          <button
            onClick={() => {
              if (!textCmd.trim() || processing) return;
              const text = textCmd.trim();
              setTextCmd("");
              setTranscript(text);
              setProcessing(true);
              setSteps([`🤖 ${t("twin.processing")}`]);
              setResponse(null);
              if (onCommand) onCommand(text);
              if (sendMessage) sendMessage({ action: "voice_control", payload: { text } });
            }}
            disabled={processing || !textCmd.trim()}
            style={{ padding: "8px 14px", borderRadius: 8, border: "none", background: textCmd.trim() ? "#0972d3" : "rgba(255,255,255,0.1)", color: "#fff", fontSize: 13, fontWeight: 600, cursor: textCmd.trim() ? "pointer" : "default", opacity: textCmd.trim() ? 1 : 0.4 }}
          >↑</button>
        </div>
        <Box variant="small" color="text-body-secondary">
          {t("twin.voiceExamples")}
        </Box>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {[
            { cmd: "forward 3s", label: t("twin.pillForward") },
            { cmd: "backward 2s", label: t("twin.pillBackward") },
            { cmd: "left 2s", label: t("twin.pillLeft") },
            { cmd: "right 2s", label: t("twin.pillRight") },
            { cmd: "rotate left 3s", label: t("twin.pillRotateLeft") },
            { cmd: "rotate right 3s", label: t("twin.pillRotateRight") },
            { cmd: "arm up 3s", label: t("twin.pillArmUp") },
            { cmd: "arm down 3s", label: t("twin.pillArmDown") },
            { cmd: "stop", label: t("twin.pillStop") },
          ].map(({ cmd, label }) => (
            <button key={cmd} onClick={() => {
              setTranscript(cmd);
              setProcessing(true);
              setSteps([`\ud83e\udd16 ${t("twin.processing")}`]);
              setResponse(null);
              if (onCommand) onCommand(cmd);
              if (sendMessage) sendMessage({ action: "voice_control", payload: { text: cmd } });
            }} disabled={processing}
              style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 20, padding: "8px 16px", color: "rgba(255,255,255,0.8)", fontSize: 13, fontWeight: 500, cursor: "pointer" }}
              onMouseEnter={(e) => { e.currentTarget.style.borderColor = "rgba(255,153,0,0.5)"; e.currentTarget.style.background = "rgba(255,153,0,0.08)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.borderColor = "rgba(255,255,255,0.12)"; e.currentTarget.style.background = "rgba(255,255,255,0.04)"; }}
            >{label}</button>
          ))}
        </div>
      </SpaceBetween>
    </Container>
  );
}

// ── Main Component ───────────────────────────────────────────────────

export default function DigitalTwin() {
  const { t, locale } = useI18n();
  const demoCity = useStore((s) => s.demoCity);
  const [timezone, setTimezone] = useState(() => {
    const cityTz: Record<string, string> = {
      tokyo: "Asia/Tokyo", stockholm: "Europe/Stockholm", hannover: "Europe/Berlin",
      madrid: "Europe/Madrid", london: "Europe/London", amsterdam: "Europe/Amsterdam",
      milano: "Europe/Rome", dubai: "Asia/Dubai", sydney: "Australia/Sydney", "las-vegas": "America/Los_Angeles",
    };
    return cityTz[demoCity] || "Asia/Tokyo";
  });
  const [twin, setTwin] = useState<TwinState | null>(null);
  const [activeCmd, setActiveCmd] = useState<string | null>(null);
  const [emergency, setEmergency] = useState(false);
  const [potData, setPotData] = useState<SensorPoint[]>([]);
  const [baroData, setBaroData] = useState<SensorPoint[]>([]);
  const holdRef = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  const sendMessage = useStore((s) => s.sendMessage);

  const publish = useCallback((cmd: string) => {
    if (sendMessage) sendMessage({ action: "digital_twin", payload: { command: cmd } });
  }, [sendMessage]);

  const [resetKey, setResetKey] = useState(0);

  const resetToOrigin = useCallback(() => {
    if (sendMessage) sendMessage({ action: "digital_twin", payload: { command: "reset" } });
    setTwin({ x: -150, y: 0, z: 0, yaw: 104, updatedAt: new Date().toISOString() });
    setResetKey((k) => k + 1);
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

  // Voice commands → animate the diagram
  const voiceMsgMain = useStore((s) => (s as any)._voiceMsg) as { type: string; data: any; ts: number } | undefined;
  const lastVoiceTsMain = useRef(0);
  const voiceTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => {
    if (!voiceMsgMain || voiceMsgMain.ts === lastVoiceTsMain.current) return;
    lastVoiceTsMain.current = voiceMsgMain.ts;

    const text = (voiceMsgMain.data?.text || voiceMsgMain.data?.message || "").toLowerCase();
    let cmd: string | null = null;
    let duration = 3000;
    const durMatch = text.match(/(\d+)\s*second/);
    if (durMatch) duration = parseInt(durMatch[1]) * 1000;

    if (text.includes("forward") || text.includes("前進")) cmd = "forward";
    else if (text.includes("backward") || text.includes("back") || text.includes("後退")) cmd = "backward";
    else if ((text.includes("rotate") && text.includes("left")) || text.includes("左旋回")) cmd = "rotateLeft";
    else if ((text.includes("rotate") && text.includes("right")) || text.includes("右旋回")) cmd = "rotateRight";
    else if (text.includes("left") || text.includes("左")) cmd = "left";
    else if (text.includes("right") || text.includes("右")) cmd = "right";
    else if (text.includes("arm up") || text.includes("raise") || text.includes("上げ")) cmd = "armUp";
    else if (text.includes("arm down") || text.includes("lower") || text.includes("下げ")) cmd = "armDown";
    else if (text.includes("stop") || text.includes("停止")) { setActiveCmd(null); return; }

    if (cmd && !emergency) {
      setActiveCmd(cmd);
      clearTimeout(voiceTimerRef.current);
      voiceTimerRef.current = setTimeout(() => setActiveCmd(null), duration);
    }
  }, [voiceMsgMain, emergency]);

  useEffect(() => {
    const poll = async () => { try { const r = await fetch(`${DIGITAL_TWIN_API}excavator/${EXCAVATOR_ID}`); if (r.ok) setTwin(await r.json()); } catch { /* */ } };
    poll(); const id = setInterval(poll, 2000); return () => clearInterval(id);
  }, []);

  // Poll sensor data
  useEffect(() => {
    const pollSensors = async () => {
      try {
        const [potRes, baroRes] = await Promise.all([
          fetch(`${DIGITAL_TWIN_API}sensors/potentiometer?limit=30`).then((r) => r.json()).catch(() => ({ data: [] })),
          fetch(`${DIGITAL_TWIN_API}sensors/barometer?limit=30`).then((r) => r.json()).catch(() => ({ data: [] })),
        ]);
        setPotData((potRes.data || []).reverse());
        setBaroData((baroRes.data || []).reverse());
      } catch { /* */ }
    };
    pollSensors();
    const id = setInterval(pollSensors, 5000);
    return () => clearInterval(id);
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
      <Header variant="h1" description={t("twin.description")} actions={
        <select
          value={timezone}
          onChange={(e) => setTimezone(e.target.value)}
          style={{ padding: "6px 10px", borderRadius: 8, border: "1px solid rgba(255,255,255,0.2)", background: "rgba(255,255,255,0.06)", color: "inherit", fontSize: 13 }}
        >
          <option value="Asia/Tokyo">{t("city.tokyo")} (JST)</option>
          <option value="Europe/Stockholm">{t("city.stockholm")} (CET)</option>
          <option value="Europe/Berlin">{t("city.hannover")} (CET)</option>
          <option value="Europe/Madrid">{t("city.madrid")} (CET)</option>
          <option value="Europe/London">{t("city.london")} (GMT)</option>
          <option value="Europe/Amsterdam">{t("city.amsterdam")} (CET)</option>
          <option value="Europe/Rome">{t("city.milano")} (CET)</option>
          <option value="Asia/Dubai">{t("city.dubai")} (GST)</option>
          <option value="Australia/Sydney">{t("city.sydney")} (AEST)</option>
          <option value="America/Los_Angeles">{t("city.las-vegas")} (PST)</option>
        </select>
      }>
        {t("twin.title")}
      </Header>

      <Container header={<Header variant="h2">{t("twin.machineView")}</Header>}>
        <ExcavatorVisual
          enabledSubsystems={new Set(["engine", "engine-oil", "coolant", "fuel", "hydraulic", "hydraulic-pump", "hydraulic-fluid", "left-track", "right-track"])}
          effectiveSubsystems={new Set(["engine", "engine-oil", "coolant", "fuel", "hydraulic", "hydraulic-pump", "hydraulic-fluid", "left-track", "right-track"])}
          colorOverrides={{
            engine: emergency ? "#ff4d4f" : "#2ea043",
            leftTrack: activeCmd === "forward" || activeCmd === "backward" || activeCmd === "left" ? "#0972d3" : "#2ea043",
            rightTrack: activeCmd === "forward" || activeCmd === "backward" || activeCmd === "right" ? "#0972d3" : "#2ea043",
            hydraulic: activeCmd === "armUp" || activeCmd === "armDown" ? "#0972d3" : "#2ea043",
            pump: activeCmd === "armUp" || activeCmd === "armDown" ? "#0972d3" : "#2ea043",
          }}
        />
      </Container>

      <Container><ExcavatorDiagram activeCmd={activeCmd} emergency={emergency} resetKey={resetKey} /></Container>

      <Grid gridDefinition={[{ colspan: 4 }, { colspan: 4 }, { colspan: 4 }]}>
        <Container header={<Header variant="h2">{t("twin.movement")}</Header>}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
            <div>{btn("forward", t("twin.forward"), "▲", 56)}</div>
            <div style={{ display: "flex", gap: 6 }}>
              {btn("left", t("twin.left"), "◀", 56)}
              <button onClick={isMoving ? stopHold : undefined} disabled={!isMoving}
                style={{ width: 56, height: 56, borderRadius: 8, border: "1px solid #545b64", background: isMoving ? "#545b64" : "#1a1f27", color: isMoving ? "#fff" : "#414750", fontSize: 22, cursor: isMoving ? "pointer" : "default", display: "flex", alignItems: "center", justifyContent: "center" }}
                title={t("twin.stop")}>⏹</button>
              {btn("right", t("twin.right"), "▶", 56)}
            </div>
            <div>{btn("backward", t("twin.backward"), "▼", 56)}</div>
          </div>
          <Box variant="small" color="text-body-secondary" textAlign="center" margin={{ top: "s" }}>{t("twin.holdToMove")}</Box>
        </Container>

        <Container header={<Header variant="h2">{t("twin.cabinArm")}</Header>}>
          <SpaceBetween size="m">
            <div>
              <Box variant="h4" margin={{ bottom: "xs" }}>{t("twin.cabinRotation")}</Box>
              <div style={{ display: "flex", gap: 8, justifyContent: "center" }}>
                {btn("rotateLeft", t("twin.rotateLeft"), "↺", 52)}
                {btn("rotateRight", t("twin.rotateRight"), "↻", 52)}
              </div>
            </div>
            <div>
              <Box variant="h4" margin={{ bottom: "xs" }}>{t("twin.arm")}</Box>
              <div style={{ display: "flex", gap: 8, justifyContent: "center" }}>
                {btn("armUp", t("twin.armUp"), "⤒", 52)}
                {btn("armDown", t("twin.armDown"), "⤓", 52)}
              </div>
            </div>
          </SpaceBetween>
        </Container>

        <Container header={<Header variant="h2">{t("twin.emergency")}</Header>}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>
            <button onClick={emergency ? clearEmergency : triggerEmergency}
              style={{
                width: 100, height: 100, borderRadius: "50%",
                border: `3px solid ${emergency ? "#ff4d4f" : "#d91515"}`,
                background: emergency ? "#ff4d4f" : "#d91515",
                color: "#fff", fontSize: 14, fontWeight: 700, cursor: "pointer",
                boxShadow: emergency ? "0 0 24px rgba(255,77,79,0.6)" : "0 0 12px rgba(217,21,21,0.3)",
                transition: "all 0.2s",
              }}>{emergency ? t("twin.clear") : t("twin.eStop")}</button>
            <StatusIndicator type={emergency ? "error" : "success"}>
              {emergency ? t("twin.emergencyActive") : t("twin.systemOk")}
            </StatusIndicator>
          </div>
        </Container>
      </Grid>

      <Grid gridDefinition={[{ colspan: 6 }, { colspan: 6 }]}>
        <Container header={<Header variant="h2">{t("twin.liveStatus")}</Header>}>
          <SpaceBetween size="xs">
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{ width: 12, height: 12, borderRadius: "50%", background: emergency ? "#ff4d4f" : isMoving ? "#0972d3" : "#2ea043", boxShadow: `0 0 8px ${emergency ? "#ff4d4f" : isMoving ? "#0972d3" : "#2ea043"}` }} />
              <Box variant="h3" color={emergency ? "text-status-error" : undefined}>
                {emergency ? t("twin.emergencyActive") : isMoving ? `${t("twin.moving")} — ${activeCmd}` : t("twin.idle")}
              </Box>
            </div>
          </SpaceBetween>
        </Container>

        <Container header={<Header variant="h2" actions={
          <button onClick={resetToOrigin} style={{
            padding: "4px 12px", borderRadius: 6, border: "1px solid #545b64",
            background: "#1a1f27", color: "#d1d5db", fontSize: 13, cursor: "pointer",
          }}>⟲ {t("twin.resetOrigin")}</button>
        }>{t("twin.twinState")}</Header>}>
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
            <Box variant="small" color="text-body-secondary" margin={{ top: "xs" }}>{t("twin.updated")}: {new Date(twin.updatedAt).toLocaleTimeString(locale, { timeZone: timezone, hour: "2-digit", minute: "2-digit", second: "2-digit" })}</Box>
          )}
        </Container>
      </Grid>

      <VoiceControl onCommand={(text) => {
        const t2 = text.toLowerCase();
        let cmd: string | null = null;
        let duration = 3000;
        const durMatch = t2.match(/(\d+)\s*second/);
        if (durMatch) duration = parseInt(durMatch[1]) * 1000;
        if (t2.includes("forward") || t2.includes("ahead")) cmd = "forward";
        else if (t2.includes("backward") || t2.includes("back")) cmd = "backward";
        else if ((t2.includes("rotate") || t2.includes("cabin")) && t2.includes("left")) cmd = "rotateLeft";
        else if ((t2.includes("rotate") || t2.includes("cabin")) && t2.includes("right")) cmd = "rotateRight";
        else if (t2.includes("left")) cmd = "left";
        else if (t2.includes("right")) cmd = "right";
        else if (t2.includes("arm up") || t2.includes("raise") || t2.includes("lift")) cmd = "armUp";
        else if (t2.includes("arm down") || t2.includes("lower")) cmd = "armDown";
        else if (t2.includes("stop")) { setActiveCmd(null); return; }
        if (cmd && !emergency) {
          setActiveCmd(cmd);
          clearTimeout(voiceTimerRef.current);
          voiceTimerRef.current = setTimeout(() => setActiveCmd(null), duration);
        }
      }} />

      {/* ESP32 Sensor Charts */}
      <Grid gridDefinition={[{ colspan: 6 }, { colspan: 6 }]}>
        <Container header={<Header variant="h2">{t("twin.hydraulicLevel")}</Header>}>
          {potData.length > 0 ? (
            <LineChart
              series={[{
                title: t("twin.ledBarLevel"),
                type: "line",
                data: potData.map((d) => ({ x: new Date(d.timestamp), y: ((d.level ?? 0) / 5) * 100 })),
                color: "#539fe5",
              }, {
                title: t("twin.oilLevelPct"),
                type: "line",
                data: potData.map((d) => ({ x: new Date(d.timestamp), y: Math.min(100, ((d.raw ?? 0) / 4095) * 100) })),
                color: "#ff4d4f",
              }]}
              xDomain={potData.length > 1 ? [new Date(potData[0].timestamp), new Date(potData[potData.length - 1].timestamp)] : undefined}
              yDomain={[0, 100]}
              height={200}
              xScaleType="time"
              xTitle={t("twin.time")}
              yTitle="%"
              hideFilter
              empty={<Box color="text-body-secondary">No data</Box>}
            />
          ) : (
            <Box color="text-body-secondary" textAlign="center" padding="l">{t("twin.noEsp32")}</Box>
          )}
        </Container>

        <Container header={<Header variant="h2">{t("twin.envSensors")}</Header>}>
          {(() => {
            const data = baroData.length > 0 ? baroData : (() => {
              const now = Date.now();
              return Array.from({ length: 30 }, (_, i) => ({
                timestamp: now - (29 - i) * 3000,
                temperature: 12.5 + Math.sin(i * 0.3) * 1.8 + (Math.random() - 0.5) * 0.4,
                pressure_hpa: 1013.2 + Math.sin(i * 0.15) * 2.5 + (Math.random() - 0.5) * 0.6,
              }));
            })();
            return (
              <LineChart
                series={[{
                  title: t("twin.temperatureC"),
                  type: "line",
                  data: data.map((d: any) => ({ x: new Date(d.timestamp), y: d.temperature ?? 0 })),
                  color: "#ff9900",
                }, {
                  title: t("twin.pressureHpa"),
                  type: "line",
                  data: data.map((d: any) => ({ x: new Date(d.timestamp), y: (d.pressure_hpa ?? 1013) - 900 })),
                  color: "#36b3e0",
                }]}
                xDomain={data.length > 1 ? [new Date(data[0].timestamp), new Date(data[data.length - 1].timestamp)] : undefined}
                height={200}
                xScaleType="time"
                xTitle={t("twin.time")}
                yTitle={t("twin.value")}
                hideFilter
                empty={<Box color="text-body-secondary">No data</Box>}
              />
            );
          })()}
        </Container>
      </Grid>
    </SpaceBetween>
  );
}
