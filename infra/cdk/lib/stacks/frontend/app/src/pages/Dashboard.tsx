import { useEffect, useRef, useMemo, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Box,
  Button,
  ColumnLayout,
  Container,
  ContentLayout,
  ExpandableSection,
  Header,
  Input,
  KeyValuePairs,
  SegmentedControl,
  SpaceBetween,
  Spinner,
  StatusIndicator,
  Steps,
  Tabs,
} from "@cloudscape-design/components";
import type { Machine } from "../store";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { fetchAuthSession } from "aws-amplify/auth";
import { SignatureV4 } from "@smithy/signature-v4";
import { Sha256 } from "@aws-crypto/sha256-js";
import { HttpRequest } from "@smithy/protocol-http";
import { useI18n } from "../i18n";
import { translateStep } from "../utils/translateStep";
import { translateAlertText } from "../utils/translateAlert";
import { useStore } from "../store";
import { useInterpolatedMachines } from "../hooks/useInterpolatedMachines";
import ExcavatorVisual from "../components/MachineVisual/ExcavatorVisual";
import { CITY_PRESETS } from "./DemoSetup";

const MAP_NAME = import.meta.env.VITE_MAP_NAME;
const SATELLITE_MAP_NAME = import.meta.env.VITE_SATELLITE_MAP_NAME;

/** Escape HTML special characters to prevent XSS in innerHTML assignments. */
function escHtml(str: string): string {
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
}
const REGION = import.meta.env.VITE_REGION || "us-east-1";

function localizeMachineName(name: string, locale: string): string {
  if (locale === "ja") return name.replace(/Excavator-(\d+)/, "掘削機$1");
  return name;
}

function statusColor(status: string): string {
  switch (status) {
    case "operational": return "#2ea043";
    case "warning": return "#d4a017";
    case "critical": return "#d13212";
    default: return "#687078";
  }
}

async function signRequest(url: string, signer: SignatureV4) {
  const u = new URL(url);
  const signed = await signer.sign(new HttpRequest({
    method: "GET", protocol: u.protocol, hostname: u.hostname,
    path: u.pathname, query: Object.fromEntries(u.searchParams),
    headers: { host: u.hostname },
  }));
  const headers: Record<string, string> = {};
  for (const [k, v] of Object.entries(signed.headers)) if (k !== "host") headers[k] = v;
  return { url, headers };
}

function fmt(val: number | undefined, unit: string, decimals = 1): string {
  if (val == null) return "—";
  return `${val.toFixed(decimals)} ${unit}`;
}

function statusType(status: string): "success" | "warning" | "error" | "stopped" {
  switch (status) {
    case "operational": return "success";
    case "warning": return "warning";
    case "critical": return "error";
    default: return "stopped";
  }
}

function getMachineMetrics(m: Machine, t: (key: string) => string): { label: string; value: string }[] {
  const met = m.metrics;
  if (!met) return [];
  const items: { label: string; value: string }[] = [];
  // Excavator subsystems
  if (met.engine?.temperature != null) items.push({ label: t("metric.engineTemp"), value: fmt(met.engine.temperature, "°C") });
  if (met.engine?.rpm != null) items.push({ label: t("metric.engineRpm"), value: fmt(met.engine.rpm, "rpm", 0) });
  if (met.engineOil?.temperature != null) items.push({ label: t("metric.oilTemp"), value: fmt(met.engineOil.temperature, "°C") });
  if (met.engineOil?.pressure != null) items.push({ label: t("metric.oilPsi"), value: fmt(met.engineOil.pressure, "psi", 0) });
  if (met.coolant?.temperature != null) items.push({ label: t("metric.coolantTemp"), value: fmt(met.coolant.temperature, "°C") });
  if (met.coolant?.level != null) items.push({ label: t("metric.coolantLevel"), value: fmt(met.coolant.level, "%", 0) });
  if (met.fuel?.level != null) items.push({ label: t("metric.fuelLevel"), value: fmt(met.fuel.level, "%", 0) });
  if (met.hydraulicSystem?.systemPressure != null) items.push({ label: t("metric.hydraulicPsi"), value: fmt(met.hydraulicSystem.systemPressure, "psi", 0) });
  if (met.hydraulicPump?.pressure != null) items.push({ label: t("metric.pumpPsi"), value: fmt(met.hydraulicPump.pressure, "psi", 0) });
  if (met.hydraulicFluid?.temperature != null) items.push({ label: t("metric.fluidTemp"), value: fmt(met.hydraulicFluid.temperature, "°C") });
  if (met.leftTrack?.speed != null) items.push({ label: t("metric.leftTrack"), value: fmt(met.leftTrack.speed, "km/h") });
  if (met.rightTrack?.speed != null) items.push({ label: t("metric.rightTrack"), value: fmt(met.rightTrack.speed, "km/h") });
  // EV subsystems
  if (met.battery?.soc != null) items.push({ label: t("metric.soc"), value: fmt(met.battery.soc, "%") });
  if (met.battery?.voltage != null) items.push({ label: t("metric.voltage"), value: fmt(met.battery.voltage, "V") });
  if (met.battery?.temperature != null) items.push({ label: t("metric.battTemp"), value: fmt(met.battery.temperature, "°C") });
  if (met.frontMotor?.rpm != null) items.push({ label: t("metric.fMotorRpm"), value: fmt(met.frontMotor.rpm, "rpm", 0) });
  if (met.frontMotor?.power != null) items.push({ label: t("metric.fMotorKw"), value: fmt(met.frontMotor.power, "kW") });
  if (met.rearMotors?.rpm != null) items.push({ label: t("metric.rMotorRpm"), value: fmt(met.rearMotors.rpm, "rpm", 0) });
  if (met.rearMotors?.power != null) items.push({ label: t("metric.rMotorKw"), value: fmt(met.rearMotors.power, "kW") });
  if (met.brakes?.pressure != null) items.push({ label: t("metric.brakePsi"), value: fmt(met.brakes.pressure, "psi") });
  if (met.frontTires?.pressure != null) items.push({ label: t("metric.fTirePsi"), value: fmt(met.frontTires.pressure, "psi") });
  if (met.rearTires?.pressure != null) items.push({ label: t("metric.rTirePsi"), value: fmt(met.rearTires.pressure, "psi") });
  // Equipment subsystems
  if (met.cargo?.weight != null) items.push({ label: t("metric.cargoWeight"), value: fmt(met.cargo.weight, "kg", 0) });
  if (met.cargo?.temperature != null) items.push({ label: t("metric.cargoTemp"), value: fmt(met.cargo.temperature, "°C") });
  if (met.tank?.level != null) items.push({ label: t("metric.tankLevel"), value: fmt(met.tank.level, "%", 0) });
  if (met.tank?.pressure != null) items.push({ label: t("metric.tankPsi"), value: fmt(met.tank.pressure, "psi", 0) });
  if (met.printHead?.temperature != null) items.push({ label: t("metric.printHead"), value: fmt(met.printHead.temperature, "°C") });
  if (met.buildChamber?.temperature != null) items.push({ label: t("metric.chamberTemp"), value: fmt(met.buildChamber.temperature, "°C") });
  if (met.generator?.outputPower != null) items.push({ label: t("metric.outputKw"), value: fmt(met.generator.outputPower, "kW") });
  if (met.generator?.frequency != null) items.push({ label: t("metric.frequency"), value: fmt(met.generator.frequency, "Hz") });
  if (met.pump?.flowRate != null) items.push({ label: t("metric.flowRate"), value: fmt(met.pump.flowRate, "L/min") });
  if (met.pump?.pressure != null) items.push({ label: t("metric.pumpPsi"), value: fmt(met.pump.pressure, "psi", 0) });
  return items;
}

function MachineDetail({ machine: m, onDismiss }: { machine: Machine; onDismiss: () => void }) {
  const { t, locale } = useI18n();
  const status = m.isStaleData ? "offline" : m.status;
  const statusLabel = t(`dashboard.${status === "operational" ? "operational" : status === "warning" ? "warning" : status === "critical" ? "critical" : "offline"}`);
  const metrics = getMachineMetrics(m, t);

  return (
    <Container header={
      <Header variant="h2" actions={
        <Box><span onClick={onDismiss} style={{ cursor: "pointer", fontSize: 13, color: "#539fe5" }}>{t("dashboard.close")}</span></Box>
      }>
        {localizeMachineName(m.name, locale)}
      </Header>
    }>
      <SpaceBetween size="m">
        <ColumnLayout columns={4} variant="text-grid">
          <div>
            <Box variant="awsui-key-label">{t("dashboard.status")}</Box>
            <StatusIndicator type={statusType(status)}>{statusLabel}</StatusIndicator>
          </div>
          <div>
            <Box variant="awsui-key-label">{t("dashboard.type")}</Box>
            <Box>{m.type || m.name.replace(/-\d+$/, "")}</Box>
          </div>
          <div>
            <Box variant="awsui-key-label">{t("dashboard.gps")}</Box>
            <Box>{m.gpsLocation ? `${m.gpsLocation.lat.toFixed(4)}, ${m.gpsLocation.lng.toFixed(4)}` : "—"}</Box>
          </div>
          <div>
            <Box variant="awsui-key-label">{t("dashboard.lastUpdated")}</Box>
            <Box>{m.lastUpdated ? new Date(m.lastUpdated).toLocaleTimeString(locale === "ja" ? "ja-JP" : locale) : "—"}</Box>
          </div>
        </ColumnLayout>

        {metrics.length > 0 && (
          <KeyValuePairs
            columns={Math.min(metrics.length, 4)}
            items={metrics.map((item) => ({ label: item.label, value: item.value }))}
          />
        )}
      </SpaceBetween>
    </Container>
  );
}

type ChatMsg = { role: "user" | "assistant" | "steps"; content: string; steps?: string[] };

function MachineChat({ machineName }: { machineName: string }) {
  const { t, locale } = useI18n();
  const sendMessage = useStore((s) => s.sendMessage);
  const isConnected = useStore((s) => s.isConnected);
  const globalAiMessages = useStore((s) => s.aiMessages);
  const globalAiLoading = useStore((s) => s.aiLoading);
  const machineData = useStore((s) => s.machines[machineName]);

  const [localMessages, setLocalMessages] = useState<ChatMsg[]>([]);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const prevGlobalLenRef = useRef(globalAiMessages.length);
  const activeRef = useRef(false);

  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [callLanguage, setCallLanguage] = useState(locale === "ja" ? "ja-JP" : locale === "es" ? "es-ES" : locale === "fr" ? "fr-FR" : locale === "de" ? "de-DE" : locale === "ko" ? "ko-KR" : locale === "sv" ? "sv-SE" : locale === "nl" ? "nl-NL" : locale === "it" ? "it-IT" : "en-US");
  const [callLoading, setCallLoading] = useState(false);
  const [callResult, setCallResult] = useState("");
  const [emailLoading, setEmailLoading] = useState(false);
  const [emailResult, setEmailResult] = useState("");
  const [agenticConnectLoading, setAgenticConnectLoading] = useState(false);
  const [agenticConnectResult, setAgenticConnectResult] = useState("");
  const composingRef = useRef(false);

  // Listen for connect call / email responses
  const connectMsg = useStore((s) => (s as any)._connectMsg);
  useEffect(() => {
    if (!connectMsg) return;
    if (connectMsg.type === "connect_call_status") {
      setCallLoading(false);
      setAgenticConnectLoading(false);
      const msg = connectMsg.data?.message || "Call initiated";
      if (msg.includes("Agentic")) setAgenticConnectResult(msg);
      else setCallResult(msg);
    } else if (connectMsg.type === "connect_call_error") {
      setCallLoading(false);
      setAgenticConnectLoading(false);
      const err = `Error: ${connectMsg.data?.error || "Call failed"}`;
      setCallResult(err);
      setAgenticConnectResult(err);
    } else if (connectMsg.type === "send_email_status") {
      setEmailLoading(false);
      setEmailResult(connectMsg.data?.message || "Email sent");
    } else if (connectMsg.type === "send_email_error") {
      setEmailLoading(false);
      setEmailResult(`Error: ${connectMsg.data?.error || "Email failed"}`);
    }
  }, [connectMsg]);

  // Reset chat when machine changes
  useEffect(() => {
    setLocalMessages([]);
    setLoading(false);
    setQuery("");
    setPhone("");
    setEmail("");
    setCallResult("");
    setEmailResult("");
    activeRef.current = false;
  }, [machineName]);

  // Mirror global AI store changes into local state when this chat is active
  useEffect(() => {
    if (!activeRef.current) {
      prevGlobalLenRef.current = globalAiMessages.length;
      return;
    }
    const prevLen = prevGlobalLenRef.current;
    const newMsgs = globalAiMessages.slice(prevLen);
    if (newMsgs.length > 0) {
      setLocalMessages((prev) => {
        let merged = [...prev];
        for (const msg of newMsgs) {
          if (msg.role === "steps") {
            const lastLocal = merged[merged.length - 1];
            if (lastLocal?.role === "steps") {
              merged[merged.length - 1] = { ...lastLocal, steps: [...(msg.steps || [])] };
            } else {
              merged.push({ role: "steps", content: "", steps: [...(msg.steps || [])] });
            }
          } else if (msg.role !== "user") {
            merged.push({ role: msg.role as "user" | "assistant", content: msg.content });
          }
        }
        return merged;
      });
      prevGlobalLenRef.current = globalAiMessages.length;
    } else {
      // Steps appended without new array entry — check if last global steps has more than local
      const lastGlobal = globalAiMessages[globalAiMessages.length - 1];
      if (lastGlobal?.role === "steps") {
        setLocalMessages((prev) => {
          const lastLocal = prev[prev.length - 1];
          if (lastLocal?.role === "steps" && (lastGlobal.steps?.length || 0) > (lastLocal.steps?.length || 0)) {
            return [...prev.slice(0, -1), { role: "steps" as const, content: "", steps: [...(lastGlobal.steps || [])] }];
          }
          return prev;
        });
      }
    }
    if (!globalAiLoading && loading) setLoading(false);
  }, [globalAiMessages, globalAiLoading, loading]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [localMessages, loading]);

  const handleSend = (text?: string) => {
    const q = (text || query).trim();
    if (!q || !sendMessage || loading) return;
    setQuery("");
    // Scope to this machine only
    const langInstruction = locale !== "en" ? `[RESPOND IN LANGUAGE: ${locale}]\n` : "";
    const context = `${langInstruction}[ACTIVE MACHINES: ${machineName}]\n\n${q}`;
    // Sync prevLen before pushing to global store
    prevGlobalLenRef.current = globalAiMessages.length;
    activeRef.current = true;
    setLocalMessages((prev) => [...prev, { role: "user", content: q }]);
    setLoading(true);
    // Push to global store so the WS handler works
    useStore.setState((s) => ({
      aiMessages: [...s.aiMessages, { role: "user" as const, content: q }],
      aiLoading: true,
    }));
    sendMessage({ action: "assistant", payload: { query: context } });
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey && !composingRef.current && e.keyCode !== 229) { e.preventDefault(); handleSend(); }
  };

  const localizedMachine = locale === "ja" ? machineName.replace("Excavator-0*", "掘削機").replace(/Excavator-(\d+)/, "掘削機$1").replace("EV-", "EV-") : machineName;
  const suggestions = [
    t("dashboard.suggest.diagnose").replace("{machine}", localizedMachine),
    t("dashboard.suggest.telemetry").replace("{machine}", localizedMachine),
    t("dashboard.suggest.maintenance"),
  ];

  const lastAssistantMsg = localMessages.filter((m) => m.role === "assistant").pop()?.content || "";

  const handleCall = () => {
    if (!sendMessage || !phone.match(/^\+\d{10,15}$/)) return;
    setCallLoading(true);
    setCallResult("");
    sendMessage({
      action: "connect_call",
      payload: {
        phoneNumber: phone,
        deviceID: machineName,
        errorCode: machineData?.metrics?.engine?.diagnosticCode || "Alert",
        troubleshootingSteps: lastAssistantMsg.substring(0, 7500) || "No diagnosis available. Please run a diagnosis first.",
        language: callLanguage,
      },
    });
  };

  const handleEmail = () => {
    if (!sendMessage || !email.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)) return;
    setEmailLoading(true);
    setEmailResult("");
    sendMessage({
      action: "send_email",
      payload: {
        emailAddress: email,
        deviceID: machineName,
        diagnosis: lastAssistantMsg.substring(0, 7500) || "No diagnosis available.",
      },
    });
  };

  const handleAgenticConnect = () => {
    if (!phone.match(/^\+\d{10,15}$/) || !sendMessage) return;
    setAgenticConnectLoading(true);
    setAgenticConnectResult("");
    const met = machineData?.metrics;
    sendMessage({
      action: "connect_call",
      payload: {
        operation: "agentic_connect",
        phoneNumber: phone,
        language: callLanguage,
        machineId: machineName,
        machineData: {
          machine_type: machineData?.type || machineName.replace(/-\d+$/, ""),
          reading_timestamp: new Date().toISOString(),
          operating_state: machineData?.status || "unknown",
          ...(met?.engine && { engine_temp_c: met.engine.temperature, engine_rpm: met.engine.rpm }),
          ...(met?.engineOil && { oil_temp_c: met.engineOil.temperature, oil_pressure_psi: met.engineOil.pressure }),
          ...(met?.coolant && { coolant_temp_c: met.coolant.temperature, coolant_level_pct: met.coolant.level }),
          ...(met?.fuel && { fuel_level_pct: met.fuel.level }),
          ...(met?.hydraulicSystem && { hydraulic_pressure_psi: met.hydraulicSystem.systemPressure }),
          ...(met?.hydraulicPump && { pump_pressure_psi: met.hydraulicPump.pressure }),
          ...(met?.hydraulicFluid && { fluid_temp_c: met.hydraulicFluid.temperature }),
          ...(met?.leftTrack && { left_track_speed_kmh: met.leftTrack.speed }),
          ...(met?.rightTrack && { right_track_speed_kmh: met.rightTrack.speed }),
        },
        machineDiagnosis: lastAssistantMsg.substring(0, 3000) || "No diagnosis available.",
      },
    });
  };

  return (
    <Container header={<Header variant="h2">🤖 {t("dashboard.askAbout")} {localizeMachineName(machineName, locale)}</Header>}>
      <div style={{ maxHeight: 400, overflowY: "auto", marginBottom: 12 }}>
        {localMessages.length === 0 && !loading && (
          <Box variant="p" color="text-body-secondary" textAlign="center" padding="s">
            {t("dashboard.askDesc")}
          </Box>
        )}

        {localMessages.map((msg, i) => (
          <div key={i} style={{ marginBottom: 16 }}>
            {msg.role === "steps" ? (
              <Steps
                ariaLabel="Agent progress"
                steps={(msg.steps || []).map((step, si) => {
                  const isLast = si === (msg.steps?.length || 0) - 1;
                  const isLatestBlock = i === localMessages.map((m) => m.role).lastIndexOf("steps");
                  return { header: translateStep(step, locale), status: (loading && isLast && isLatestBlock ? "loading" : "success") as any };
                })}
              />
            ) : (
              <>
                <div style={{
                  fontSize: 13, fontWeight: 600, marginBottom: 4,
                  color: msg.role === "user" ? "rgba(255,255,255,0.9)" : "rgba(255,153,0,0.9)",
                }}>
                  {msg.role === "user" ? t("kb.you") : t("ai.title")}
                </div>
                <div style={{ fontSize: 14, lineHeight: 1.7, whiteSpace: "pre-wrap", color: "rgba(255,255,255,0.85)" }}>
                  {msg.content.replace(/<\/?result>/g, "").trim()}
                </div>
              </>
            )}
            {i < localMessages.length - 1 && msg.role !== "steps" && (
              <div style={{ borderBottom: "1px solid rgba(255,255,255,0.06)", marginTop: 16 }} />
            )}
          </div>
        ))}

        {loading && localMessages[localMessages.length - 1]?.role !== "steps" && (
          <SpaceBetween direction="horizontal" size="xs" alignItems="center">
            <Spinner size="normal" />
            <span style={{ fontSize: 14, color: "rgba(255,255,255,0.5)" }}>{t("dashboard.thinking")}</span>
          </SpaceBetween>
        )}

        <div ref={bottomRef} />
      </div>

      <div style={{
        display: "flex", gap: 8,
        background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.15)",
        borderRadius: 12, padding: "8px 12px", alignItems: "flex-end",
      }}>
        <textarea
          ref={inputRef}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          onCompositionStart={() => { composingRef.current = true; }}
          onCompositionEnd={() => { setTimeout(() => { composingRef.current = false; }, 50); }}
          placeholder={`${t("dashboard.askPlaceholder")}`}
          disabled={!isConnected || loading}
          rows={1}
          style={{
            flex: 1, background: "transparent", border: "none", outline: "none",
            color: "rgba(255,255,255,0.9)", fontSize: 14, lineHeight: 1.5,
            resize: "none", fontFamily: "inherit", padding: "4px 0",
          }}
        />
        <button
          onClick={() => handleSend()}
          disabled={!isConnected || loading || !query.trim()}
          style={{
            background: query.trim() ? "rgba(255,153,0,0.9)" : "rgba(255,255,255,0.1)",
            border: "none", borderRadius: 8, padding: "6px 12px", cursor: query.trim() ? "pointer" : "default",
            color: "white", fontSize: 13, fontWeight: 600, opacity: query.trim() ? 1 : 0.4,
          }}
        >↑</button>
      </div>

      {localMessages.length === 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 10 }}>
          {suggestions.map((s, i) => (
            <button key={i} onClick={() => handleSend(s)} disabled={!isConnected || loading}
              style={{
                background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)",
                borderRadius: 20, padding: "6px 14px", color: "rgba(255,255,255,0.7)",
                fontSize: 12, cursor: "pointer",
              }}
              onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(255,255,255,0.08)"; e.currentTarget.style.borderColor = "rgba(255,153,0,0.4)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = "rgba(255,255,255,0.04)"; e.currentTarget.style.borderColor = "rgba(255,255,255,0.1)"; }}
            >{s}</button>
          ))}
        </div>
      )}

      {lastAssistantMsg && (
        <div style={{ marginTop: 16 }}>
          <ExpandableSection headerText={`📞 ${t("dashboard.callOperator")}`} variant="footer">
            <SpaceBetween size="m">
              <SpaceBetween size="s">
                <ColumnLayout columns={2}>
                  <div>
                    <Box variant="awsui-key-label">{t("dashboard.phone")}</Box>
                    <Input value={phone} onChange={({ detail }) => setPhone(detail.value)} placeholder="+34612345678" />
                  </div>
                  <div>
                    <Box variant="awsui-key-label">{t("dashboard.callLanguage")}</Box>
                    <select
                      value={callLanguage}
                      onChange={(e) => setCallLanguage(e.target.value)}
                      style={{ width: "100%", padding: "8px", borderRadius: 8, border: "1px solid rgba(255,255,255,0.2)", background: "rgba(255,255,255,0.06)", color: "inherit", fontSize: 14 }}
                    >
                      <option value="en-US">English</option>
                      <option value="ja-JP">日本語</option>
                      <option value="es-ES">Español</option>
                      <option value="fr-FR">Français</option>
                      <option value="de-DE">Deutsch</option>
                      <option value="ko-KR">한국어</option>
                      <option value="sv-SE">Svenska</option>
                      <option value="nl-NL">Nederlands</option>
                      <option value="it-IT">Italiano</option>
                    </select>
                  </div>
                </ColumnLayout>
                <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                  <button
                    onClick={handleCall}
                    disabled={!isConnected || callLoading || !phone.match(/^\+\d{10,15}$/)}
                    style={{
                      background: phone.match(/^\+\d{10,15}$/) ? "#d13212" : "rgba(255,255,255,0.1)",
                      border: "none", borderRadius: 8, padding: "8px 20px", cursor: phone.match(/^\+\d{10,15}$/) ? "pointer" : "default",
                      color: "white", fontSize: 13, fontWeight: 600, opacity: phone.match(/^\+\d{10,15}$/) ? 1 : 0.4,
                    }}
                  >{callLoading ? t("dashboard.calling") : t("dashboard.callOperator")}</button>
                  <div style={{ position: "relative", display: "inline-block" }}>
                    <button
                      onClick={handleAgenticConnect}
                      disabled={agenticConnectLoading || !phone.match(/^\+\d{10,15}$/)}
                      style={{
                        background: phone.match(/^\+\d{10,15}$/) ? "linear-gradient(135deg, #ff9900, #ff6600)" : "rgba(255,255,255,0.1)",
                        border: "none", borderRadius: 8, padding: "8px 20px", cursor: phone.match(/^\+\d{10,15}$/) ? "pointer" : "default",
                        color: "white", fontSize: 13, fontWeight: 600, opacity: phone.match(/^\+\d{10,15}$/) ? 1 : 0.4,
                        boxShadow: phone.match(/^\+\d{10,15}$/) ? "0 0 12px rgba(255,153,0,0.3)" : "none",
                      }}
                    >🤖 {agenticConnectLoading ? t("dashboard.calling") : t("dashboard.agenticConnect")}</button>
                    <span style={{
                      position: "absolute", top: -8, right: -8,
                      background: "linear-gradient(135deg, #00d4aa, #0097d4)",
                      color: "#fff", fontSize: 9, fontWeight: 700,
                      padding: "2px 6px", borderRadius: 8,
                      textTransform: "uppercase", letterSpacing: 0.5,
                      boxShadow: "0 2px 6px rgba(0,212,170,0.4)",
                      animation: "pulse 2s infinite",
                    }}>{t("dashboard.new")}</span>
                  </div>
                  {callResult && <Box variant="small">{callResult}</Box>}
                  {agenticConnectResult && <Box variant="small">{agenticConnectResult}</Box>}
                </div>
              </SpaceBetween>

              <div style={{ borderTop: "1px solid rgba(255,255,255,0.08)", paddingTop: 12 }}>
                <SpaceBetween size="s">
                  <Box variant="awsui-key-label">✉️ {t("dashboard.sendEmail")}</Box>
                  <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                    <div style={{ flex: 1 }}>
                      <Input value={email} onChange={({ detail }) => setEmail(detail.value)} placeholder="operator@example.com" />
                    </div>
                    <button
                      onClick={handleEmail}
                      disabled={!isConnected || emailLoading || !email.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)}
                      style={{
                        background: email.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/) ? "#0972d3" : "rgba(255,255,255,0.1)",
                        border: "none", borderRadius: 8, padding: "8px 20px", cursor: email.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/) ? "pointer" : "default",
                        color: "white", fontSize: 13, fontWeight: 600, opacity: email.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/) ? 1 : 0.4,
                      }}
                    >{emailLoading ? t("dashboard.sending") : t("dashboard.sendEmail")}</button>
                  </div>
                  {emailResult && <Box variant="small">{emailResult}</Box>}
                  <Box variant="small" color="text-body-secondary">
                    {t("dashboard.emailDesc")} {localizeMachineName(machineName, locale)}.
                  </Box>
                </SpaceBetween>
              </div>

            </SpaceBetween>
          </ExpandableSection>
        </div>
      )}
    </Container>
  );
}

function MachineHealthVisual({ machine: m }: { machine: Machine }) {
  const status = m.isStaleData ? "offline" : m.status;
  const color = status === "critical" ? "#d13212" : status === "warning" ? "#d4a017" : "#2ea043";

  const allSubs = new Set(["engine", "engine-oil", "coolant", "fuel", "hydraulic", "hydraulic-pump", "hydraulic-fluid", "left-track", "right-track"]);
  const colorOverrides = {
    engine: color, oil: color, coolant: color, fuel: color,
    hydraulic: color, pump: color, fluid: color, leftTrack: color, rightTrack: color,
  };

  return <ExcavatorVisual enabledSubsystems={allSubs} effectiveSubsystems={allSubs} colorOverrides={colorOverrides} />;
}

function RemoteControl({ machineName }: { machineName: string }) {
  const { t } = useI18n();
  const sendMessage = useStore((s) => s.sendMessage);
  const isConnected = useStore((s) => s.isConnected);
  const [activeCmd, setActiveCmd] = useState<string | null>(null);
  const holdRef = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  const [listening, setListening] = useState(false);
  const [voiceTranscript, setVoiceTranscript] = useState<string | null>(null);
  const [voiceResponse, setVoiceResponse] = useState<string | null>(null);
  const [voiceProcessing, setVoiceProcessing] = useState(false);
  const voiceMsg = useStore((s) => (s as any)._voiceMsg) as { type: string; data: any; ts: number } | undefined;
  const lastVoiceTsRef = useRef(0);

  const publish = (cmd: string) => {
    if (sendMessage) sendMessage({ action: "digital_twin", payload: { command: cmd } });
  };

  const startHold = (cmd: string) => {
    setActiveCmd(cmd);
    publish(cmd);
    holdRef.current = setInterval(() => publish(cmd), 200);
  };

  const stopHold = () => {
    clearInterval(holdRef.current);
    if (activeCmd) { publish("s"); setActiveCmd(null); }
  };

  useEffect(() => () => clearInterval(holdRef.current), []);

  // Voice handling
  useEffect(() => {
    if (!voiceMsg || voiceMsg.ts === lastVoiceTsRef.current) return;
    lastVoiceTsRef.current = voiceMsg.ts;
    if (voiceMsg.type === "voice_response") {
      setVoiceResponse(voiceMsg.data?.text || "Done.");
      setVoiceProcessing(false);
    } else if (voiceMsg.type === "voice_error") {
      setVoiceResponse(`Error: ${voiceMsg.data?.error}`);
      setVoiceProcessing(false);
    }
  }, [voiceMsg]);

  const startVoice = () => {
    const W = window as any;
    const Ctor = W.SpeechRecognition || W.webkitSpeechRecognition;
    if (!Ctor) return;
    const rec = new Ctor();
    rec.continuous = false; rec.interimResults = false; rec.lang = "en-US";
    rec.onresult = (e: any) => {
      const text = e.results[0][0].transcript;
      setVoiceTranscript(text); setListening(false); setVoiceProcessing(true);
      if (sendMessage) sendMessage({ action: "voice_control", payload: { text } });
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    setVoiceTranscript(null); setVoiceResponse(null); setListening(true);
    rec.start();
  };

  const btn = (cmd: string, label: string, icon: string) => (
    <button
      onMouseDown={() => startHold(cmd)} onMouseUp={stopHold} onMouseLeave={stopHold}
      onTouchStart={(e) => { e.preventDefault(); startHold(cmd); }} onTouchEnd={stopHold}
      disabled={!isConnected}
      style={{
        width: 48, height: 48, borderRadius: 8, border: "1px solid #545b64",
        background: activeCmd === cmd ? "#0972d3" : "#1a1f27",
        color: activeCmd === cmd ? "#fff" : "#d1d5db",
        fontSize: 18, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
        transition: "background 0.1s", userSelect: "none",
      }}
      title={label}
    >{icon}</button>
  );

  return (
    <ColumnLayout columns={3}>
      {/* Movement */}
      <div style={{ textAlign: "center" }}>
        <Box variant="h4" margin={{ bottom: "xs" }}>{t("dashboard.movement")}</Box>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
          <div>{btn("f", "Forward", "▲")}</div>
          <div style={{ display: "flex", gap: 4 }}>
            {btn("l", "Left", "◀")}
            <button onClick={stopHold} style={{ width: 48, height: 48, borderRadius: 8, border: "1px solid #545b64", background: "#545b64", color: "#fff", fontSize: 16, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }} title="Stop">⏹</button>
            {btn("r", "Right", "▶")}
          </div>
          <div>{btn("b", "Backward", "▼")}</div>
        </div>
        <Box variant="small" color="text-body-secondary" margin={{ top: "xs" }}>{t("dashboard.holdToMove")}</Box>
      </div>

      {/* Cabin & Arm */}
      <div style={{ textAlign: "center" }}>
        <Box variant="h4" margin={{ bottom: "xs" }}>{t("dashboard.cabinArm")}</Box>
        <SpaceBetween size="s">
          <div>
            <Box variant="small" margin={{ bottom: "xxs" }}>{t("dashboard.rotation")}</Box>
            <div style={{ display: "flex", gap: 6, justifyContent: "center" }}>
              {btn("rotl", "Rotate Left", "↺")}
              {btn("rotr", "Rotate Right", "↻")}
            </div>
          </div>
          <div>
            <Box variant="small" margin={{ bottom: "xxs" }}>{t("dashboard.arm")}</Box>
            <div style={{ display: "flex", gap: 6, justifyContent: "center" }}>
              {btn("armu", "Arm Up", "⤒")}
              {btn("armd", "Arm Down", "⤓")}
            </div>
          </div>
        </SpaceBetween>
      </div>

      {/* Voice */}
      <div style={{ textAlign: "center" }}>
        <Box variant="h4" margin={{ bottom: "xs" }}>{t("dashboard.voice")}</Box>
        <button
          onClick={startVoice}
          disabled={voiceProcessing || !isConnected}
          style={{
            width: 56, height: 56, borderRadius: "50%",
            border: `2px solid ${listening ? "#ff4d4f" : "#0972d3"}`,
            background: listening ? "#ff4d4f" : "#0972d3",
            color: "#fff", fontSize: 24, cursor: "pointer",
            boxShadow: listening ? "0 0 16px rgba(255,77,79,0.5)" : "0 0 8px rgba(9,114,211,0.3)",
            display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto",
          }}
        >{listening ? "⏺" : voiceProcessing ? "⌛" : "🎙️"}</button>
        {voiceTranscript && <Box variant="small" margin={{ top: "xs" }}>"{voiceTranscript}"</Box>}
        {voiceResponse && <Box variant="small" color="text-body-secondary" margin={{ top: "xxs" }}>{voiceResponse}</Box>}
        {!voiceTranscript && !voiceResponse && <Box variant="small" color="text-body-secondary" margin={{ top: "xs" }}>{t("dashboard.tapAndSpeak")}</Box>}
      </div>
    </ColumnLayout>
  );
}

function VisualMonitoring() {
  const navigate = useNavigate();
  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, padding: "8px 0" }}>
      <div
        onClick={() => navigate("/edge")}
        style={{
          background: "rgba(255,255,255,0.04)",
          border: "1px solid rgba(255,255,255,0.12)",
          borderRadius: 12,
          padding: 20,
          cursor: "pointer",
          transition: "all 0.15s",
        }}
        onMouseEnter={(e) => { e.currentTarget.style.borderColor = "rgba(83,159,229,0.5)"; e.currentTarget.style.background = "rgba(255,255,255,0.06)"; }}
        onMouseLeave={(e) => { e.currentTarget.style.borderColor = "rgba(255,255,255,0.12)"; e.currentTarget.style.background = "rgba(255,255,255,0.04)"; }}
      >
        <div style={{ fontSize: 24, marginBottom: 8 }}>🖥️</div>
        <div style={{ fontSize: 14, fontWeight: 600, color: "rgba(255,255,255,0.9)", marginBottom: 4 }}>Edge Monitoring (NVIDIA)</div>
        <div style={{ fontSize: 12, color: "rgba(255,255,255,0.5)", lineHeight: 1.5, marginBottom: 12 }}>
          Real-time detection on NVIDIA Jetson. Low latency (~200ms). Works offline.
        </div>
        <div style={{ fontSize: 12, color: "rgba(83,159,229,0.9)", fontWeight: 600 }}>Open →</div>
      </div>
      <div
        onClick={() => navigate("/kvs-frontend")}
        style={{
          background: "rgba(255,255,255,0.04)",
          border: "1px solid rgba(255,255,255,0.12)",
          borderRadius: 12,
          padding: 20,
          cursor: "pointer",
          transition: "all 0.15s",
        }}
        onMouseEnter={(e) => { e.currentTarget.style.borderColor = "rgba(83,159,229,0.5)"; e.currentTarget.style.background = "rgba(255,255,255,0.06)"; }}
        onMouseLeave={(e) => { e.currentTarget.style.borderColor = "rgba(255,255,255,0.12)"; e.currentTarget.style.background = "rgba(255,255,255,0.04)"; }}
      >
        <div style={{ fontSize: 24, marginBottom: 8 }}>☁️</div>
        <div style={{ fontSize: 14, fontWeight: 600, color: "rgba(255,255,255,0.9)", marginBottom: 4 }}>Cloud Monitoring (KVS)</div>
        <div style={{ fontSize: 12, color: "rgba(255,255,255,0.5)", lineHeight: 1.5, marginBottom: 12 }}>
          Deep AI analysis with Bedrock. Historical queries. Multimodal reasoning.
        </div>
        <div style={{ fontSize: 12, color: "rgba(83,159,229,0.9)", fontWeight: 600 }}>Open →</div>
      </div>
    </div>
  );
}

function MachineControlTabs({ machineName }: { machineName: string }) {
  const { t } = useI18n();
  const [activeTab, setActiveTab] = useState("ai");
  return (
    <Container>
      <Tabs
        activeTabId={activeTab}
        onChange={({ detail }) => setActiveTab(detail.activeTabId)}
        tabs={[
          { label: t("dashboard.aiAssistant"), id: "ai", content: <div /> },
          { label: t("dashboard.remoteControl"), id: "control", content: <div /> },
          { label: t("dashboard.visualMonitoring"), id: "camera", content: <div /> },
        ]}
      />
      <div style={{ display: "grid" }}>
        <div style={{ gridArea: "1/1", opacity: activeTab === "ai" ? 1 : 0, pointerEvents: activeTab === "ai" ? "auto" : "none", zIndex: activeTab === "ai" ? 1 : 0 }}>
          <MachineChat machineName={machineName} />
        </div>
        <div style={{ gridArea: "1/1", opacity: activeTab === "control" ? 1 : 0, pointerEvents: activeTab === "control" ? "auto" : "none", zIndex: activeTab === "control" ? 1 : 0 }}>
          <RemoteControl machineName={machineName} />
        </div>
        <div style={{ gridArea: "1/1", opacity: activeTab === "camera" ? 1 : 0, pointerEvents: activeTab === "camera" ? "auto" : "none", zIndex: activeTab === "camera" ? 1 : 0 }}>
          <VisualMonitoring />
        </div>
      </div>
    </Container>
  );
}

export default function Dashboard() {
  const { t, locale } = useI18n();
  const mapContainer = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<Record<string, maplibregl.Marker>>({});
  const [mapStyle, setMapStyle] = useState("street");
  const [mapView, setMapView] = useState("fleet");
  const mapViewRef = useRef("fleet");
  mapViewRef.current = mapView;
  const [mapLoaded, setMapLoaded] = useState(0);
  const [selectedMachineName, setSelectedMachineName] = useState<string | null>(null);
  const [analysisTarget, setAnalysisTarget] = useState<string | null>(null);
  const [analysisPos, setAnalysisPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [analysisResult, setAnalysisResult] = useState("");
  const [analysisSteps, setAnalysisSteps] = useState<string[]>([]);
  const aiMessages = useStore((s) => s.aiMessages);
  const aiLoading = useStore((s) => s.aiLoading);
  const sendMessageDash = useStore((s) => s.sendMessage);
  const prevAiLenRef2 = useRef(0);
  const detailRef = useRef<HTMLDivElement>(null);

  // Register global handlers for map popup buttons
  useEffect(() => {
    (window as any).__analyzeFromMap = (name: string) => {
      setAnalysisTarget(name);
      setAnalysisResult("");
      setAnalysisSteps([]);
      setAnalysisLoading(true);
      // Get marker screen position for the chat panel
      const marker = markersRef.current[name];
      if (marker) {
        const lngLat = marker.getLngLat();
        const map = mapRef.current;
        if (map) {
          const point = map.project(lngLat);
          const container = mapContainer.current?.getBoundingClientRect();
          if (container) {
            setAnalysisPos({ x: container.left + point.x + 30, y: container.top + point.y - 50 });
          }
        }
      }
      prevAiLenRef2.current = aiMessages.length;
      const langInstruction = locale !== "en" ? `[RESPOND IN LANGUAGE: ${locale}]\n` : "";
      const prompt = `${langInstruction}[ACTIVE MACHINES: ${name}]\n\nAnalyze ${name}. Read its telemetry, check for anomalies, search the knowledge base for related failure patterns. Provide: 1) Current health 2) Concerns 3) Recommended actions. Be concise.`;
      useStore.setState((s) => ({ aiMessages: [...s.aiMessages, { role: "user" as const, content: `Analyze ${name}` }], aiLoading: true }));
      if (sendMessageDash) sendMessageDash({ action: "assistant", payload: { query: prompt } });
    };
    (window as any).__selectFromMap = (name: string) => setSelectedMachineName(name);
    return () => { delete (window as any).__analyzeFromMap; delete (window as any).__selectFromMap; };
  }, [sendMessageDash, aiMessages.length]);

  // Watch for analysis response
  useEffect(() => {
    if (!analysisLoading) { prevAiLenRef2.current = aiMessages.length; return; }
    const newMsgs = aiMessages.slice(prevAiLenRef2.current);
    const steps: string[] = [];
    for (const msg of newMsgs) { if (msg.role === "steps" && msg.steps) steps.push(...msg.steps); }
    if (steps.length > 0) setAnalysisSteps((prev) => [...prev, ...steps.filter((s) => !prev.includes(s))]);
    const lastAssistant = [...newMsgs].reverse().find((m) => m.role === "assistant");
    if (lastAssistant) { setAnalysisResult(lastAssistant.content); setAnalysisLoading(false); }
    if (!aiLoading && analysisLoading && newMsgs.length > 0) setAnalysisLoading(false);
  }, [aiMessages, aiLoading, analysisLoading]);

  useEffect(() => {
    if (selectedMachineName) {
      setTimeout(() => detailRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 150);
    }
  }, [selectedMachineName]);

  // Load alerts for map popup
  const isConnectedDash = useStore((s) => s.isConnected);
  useEffect(() => {
    if (isConnectedDash && sendMessageDash) {
      sendMessageDash({ action: "machine_data", payload: { operation: "get_user_alerts" } });
    }
  }, [isConnectedDash, sendMessageDash]);
  const machinesMap = useInterpolatedMachines();
  const simulatorRunning = useStore((s) => s.simulatorRunning);
  const demoCity = useStore((s) => s.demoCity);
  const cityPreset = CITY_PRESETS[demoCity] || CITY_PRESETS["las-vegas"];

  const machines = useMemo(() => Object.values(machinesMap), [machinesMap]);
  const machinesRef = useRef(machinesMap);
  machinesRef.current = machinesMap;

  const counts = useMemo(() => {
    let operational = 0, warning = 0, critical = 0, offline = 0;
    for (const m of machines) {
      if (m.isStaleData || m.status === "offline") offline++;
      else if (m.status === "critical") critical++;
      else if (m.status === "warning") warning++;
      else operational++;
    }
    return { operational, warning, critical, offline, total: machines.length };
  }, [machines]);

  // Sync markers to map
  const tRef = useRef(t);
  tRef.current = t;
  const localeRef = useRef(locale);
  localeRef.current = locale;

  const syncMarkers = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    const tr = tRef.current;

    const currentNames = new Set<string>();
    const allMachines = Object.values(machinesRef.current);

    for (const m of allMachines) {
      if (!m.gpsLocation) continue;
      currentNames.add(m.name);
      // Color based on view mode
      let color: string;
      if (mapViewRef.current === "alerts") {
        const machineAlerts = (useStore.getState().alerts || []).filter((a: any) => a.machineName === m.name);
        const hasCritical = machineAlerts.some((a: any) => a.severity === "critical");
        const hasHigh = machineAlerts.some((a: any) => a.severity === "high" || a.severity === "warning");
        color = hasCritical ? "#d13212" : hasHigh ? "#d4a017" : "#2ea043";
      } else {
        color = statusColor(m.isStaleData ? "offline" : m.status);
      }

      if (markersRef.current[m.name]) {
        const marker = markersRef.current[m.name];
        marker.setLngLat([m.gpsLocation.lng, m.gpsLocation.lat]);
        const dot = marker.getElement().querySelector(".marker-dot") as HTMLElement;
        if (dot) { dot.style.background = color; dot.style.boxShadow = `0 0 8px ${color}80`; }
      } else {
        const el = document.createElement("div");
        const idx = m.name.replace(/\D/g, "").replace(/^0+/, "");
        // nosemgrep: insecure-document-method, insecure-innerhtml — values are derived from machine status (controlled enum) and numeric index
        el.innerHTML = `<div class="marker-dot" style="
          width:22px;height:22px;border-radius:50%;background:${color};
          border:2px solid rgba(255,255,255,0.8);box-shadow:0 0 8px ${color}80;cursor:pointer;
          display:flex;align-items:center;justify-content:center;
          font-size:9px;font-weight:700;color:white;line-height:1;
        ">${idx}</div>`;

        const statusLabel = m.isStaleData ? tr("dashboard.offline") : tr(`dashboard.${m.status === "operational" ? "operational" : m.status === "warning" ? "warning" : m.status === "critical" ? "critical" : "offline"}`);
        const popup = new maplibregl.Popup({ offset: 16, closeButton: true, maxWidth: "340px", className: "sm-popup" })
          .setHTML(`<div id="popup-${m.name}" style="padding:12px 16px;font-size:13px;color:var(--color-text-body-default, #000);min-width:260px;font-family:inherit;">
            <strong style="font-size:15px;display:block;margin-bottom:6px;">${localizeMachineName(m.name, localeRef.current)}</strong>
            <span style="color:${color};font-weight:600;font-size:12px;">${statusLabel}</span>
            ${m.metrics?.engine?.temperature != null ? `<span style="margin-left:12px;font-size:12px;color:#555;">${tr("metric.engineTemp")}: ${m.metrics.engine.temperature.toFixed(1)}°C</span>` : ""}
            ${m.metrics?.hydraulicSystem?.systemPressure != null ? `<span style="margin-left:12px;font-size:12px;color:#555;">${tr("metric.hydraulicPsi")}: ${m.metrics.hydraulicSystem.systemPressure.toFixed(0)} PSI</span>` : ""}
            <hr style="margin:8px 0;border:none;border-top:1px solid rgba(128,128,128,0.2);"/>
            <div id="popup-alerts-${m.name}" style="font-size:12px;color:#555;max-height:120px;overflow-y:auto;">${tr("dashboard.popup.loadingAlerts")}</div>
            <div style="margin-top:10px;display:flex;gap:8px;align-items:center;">
              <button onclick="window.__analyzeFromMap && window.__analyzeFromMap('${m.name}')" style="background:#0972d3;color:white;border:none;border-radius:8px;padding:6px 14px;font-size:12px;font-weight:600;cursor:pointer;">${tr("dashboard.popup.analyzeAll")}</button><span class="sm-help" data-tip="${tr("dashboard.popup.analyzeTip")}">?</span>
              <button onclick="window.__selectFromMap && window.__selectFromMap('${m.name}')" style="background:rgba(128,128,128,0.15);color:var(--color-text-body-default, #333);border:1px solid rgba(128,128,128,0.3);border-radius:8px;padding:6px 14px;font-size:12px;font-weight:600;cursor:pointer;">${tr("dashboard.popup.details")}</button>
            </div>
          </div>`);

        el.addEventListener("click", () => {
          // Dismiss analysis panel when clicking a different machine
          setAnalysisTarget(null);
          // Populate alerts in popup after it opens
          setTimeout(() => {
            const alertsDiv = document.getElementById(`popup-alerts-${m.name}`);
            if (alertsDiv) {
              const t2 = tRef.current;
              const loc = localeRef.current;
              const machineAlerts = (useStore.getState().alerts || []).filter((a: any) => a.machineName === m.name);
              if (machineAlerts.length === 0) {
                alertsDiv.innerHTML = `<span style="color:#2ea043;">${t2("dashboard.popup.noAlerts")}</span>`; // nosemgrep: insecure-innerhtml, insecure-document-method — value from i18n translations (not user input)
              } else {
                const sevLabel = (sev: string) => sev === 'critical' ? t2("alerts.critical") : sev === 'high' ? t2("alerts.high") : sev === 'genai' ? t2("alerts.aiInsight") : t2("alerts.anomaly");
                alertsDiv.innerHTML = machineAlerts.map((a: any) => // nosemgrep: insecure-innerhtml, insecure-document-method — all interpolated values sanitized with escHtml()
                  `<div style="margin:2px 0;padding:3px 6px;background:${a.severity === 'critical' ? '#fde8e8' : a.severity === 'high' ? '#fef3cd' : a.severity === 'genai' ? '#e8f4fd' : '#e8f8e8'};border-radius:4px;font-size:11px;display:flex;justify-content:space-between;align-items:center;"><span><strong style="color:${a.severity === 'critical' ? '#d13212' : a.severity === 'high' ? '#d4a017' : a.severity === 'genai' ? '#0972d3' : '#2ea043'}">${escHtml(sevLabel(a.severity))}</strong>: ${escHtml(translateAlertText((a.title || a.message), loc).substring(0, 35))}</span><span><button onclick="window.__analyzeFromMap && window.__analyzeFromMap('${escHtml(m.name)}')" style="background:none;border:none;color:#0972d3;font-size:10px;cursor:pointer;font-weight:600;white-space:nowrap;">${t2("dashboard.popup.analyze")}</button><span class="sm-help" data-tip="${escHtml(t2("dashboard.popup.analyzeAlertTip"))}">?</span></span></div>`
                ).join('');
              }
            }
          }, 100);
        });

        markersRef.current[m.name] = new maplibregl.Marker({ element: el })
          .setLngLat([m.gpsLocation.lng, m.gpsLocation.lat])
          .setPopup(popup)
          .addTo(map);
      }
    }

    for (const name of Object.keys(markersRef.current)) {
      if (!currentNames.has(name)) { markersRef.current[name].remove(); delete markersRef.current[name]; }
    }
  }, []);

  // Build map when style changes
  useEffect(() => {
    if (!mapContainer.current || !MAP_NAME) return;

    // Clean up previous map
    for (const marker of Object.values(markersRef.current)) marker.remove();
    markersRef.current = {};
    if (mapRef.current) { mapRef.current.remove(); mapRef.current = null; }

    let cancelled = false;

    (async () => {
      try {
        const session = await fetchAuthSession();
        const creds = session.credentials;
        if (!creds || cancelled) return;

        const signer = new SignatureV4({
          service: "geo", region: REGION,
          credentials: { accessKeyId: creds.accessKeyId, secretAccessKey: creds.secretAccessKey, sessionToken: creds.sessionToken },
          sha256: Sha256,
        });

        const currentMapName = mapStyle === "satellite" ? SATELLITE_MAP_NAME : MAP_NAME;
        const styleUrl = `https://maps.geo.${REGION}.amazonaws.com/maps/v0/maps/${currentMapName}/style-descriptor`;
        const { headers } = await signRequest(styleUrl, signer);
        const styleRes = await fetch(styleUrl, { headers });
        if (!styleRes.ok || cancelled) return;
        const styleJson = await styleRes.json();

        const PROTOCOL = `amzn-loc-${mapStyle}-${Date.now()}`;
        maplibregl.addProtocol(PROTOCOL, async (params, abortController) => {
          const realUrl = params.url.replace(`${PROTOCOL}://`, "https://");
          const { headers } = await signRequest(realUrl, signer);
          const res = await fetch(realUrl, { headers, signal: abortController.signal });
          return { data: await res.arrayBuffer() };
        });

        if (styleJson.sources) {
          for (const src of Object.values(styleJson.sources) as any[]) {
            if (src.tiles) src.tiles = src.tiles.map((t: string) => t.replace("https://", `${PROTOCOL}://`));
            if (src.url) src.url = src.url.replace("https://", `${PROTOCOL}://`);
          }
        }
        if (styleJson.sprite) styleJson.sprite = styleJson.sprite.replace("https://", `${PROTOCOL}://`);
        if (styleJson.glyphs) styleJson.glyphs = styleJson.glyphs.replace("https://", `${PROTOCOL}://`);

        if (cancelled) return;

        const map = new maplibregl.Map({
          container: mapContainer.current!, style: styleJson,
          center: cityPreset.center, zoom: 11,
        });

        map.addControl(new maplibregl.NavigationControl(), "top-right");
        mapRef.current = map;

        map.on("load", () => {
          if (!cancelled) {
            setMapLoaded((n) => n + 1);
            syncMarkers();
          }
        });
      } catch (e) {
        console.error("Map init error:", e);
      }
    })();

    return () => { cancelled = true; };
  }, [mapStyle, demoCity]);

  // Update markers when machines change
  useEffect(() => { syncMarkers(); }, [machines, mapLoaded, mapView]);

  // Recreate markers when language changes
  useEffect(() => {
    for (const marker of Object.values(markersRef.current)) marker.remove();
    markersRef.current = {};
    syncMarkers();
  }, [locale]);

  return (
    <>
    <style>{`
      @keyframes pulse {
        0%, 100% { opacity: 1; transform: scale(1); }
        50% { opacity: 0.8; transform: scale(1.05); }
      }
      .sm-popup .maplibregl-popup-content {
        border-radius: 12px;
        box-shadow: 0 4px 20px rgba(0,0,0,0.15);
        padding: 0;
        overflow: visible;
      }
      .sm-popup .maplibregl-popup-close-button {
        font-size: 18px;
        padding: 4px 8px;
        color: #687078;
      }
      .sm-popup .maplibregl-popup-tip {
        border-top-color: white;
      }
      .sm-help {
        position: relative;
        display: inline-block;
        color: rgba(128,128,128,0.6);
        cursor: help;
        font-size: 10px;
        margin-left: 3px;
      }
      .sm-help:hover::after {
        content: attr(data-tip);
        position: absolute;
        bottom: 100%;
        right: 0;
        background: #16191f;
        color: #fff;
        padding: 6px 10px;
        border-radius: 6px;
        font-size: 11px;
        white-space: nowrap;
        z-index: 99999;
        box-shadow: 0 4px 12px rgba(0,0,0,0.4);
        pointer-events: none;
        margin-bottom: 4px;
      }
    `}</style>
    <ContentLayout header={<Header variant="h1">{t("nav.dashboard")}</Header>}>
      <SpaceBetween size="l">
        <Container>
          <ColumnLayout columns={5}>
            <div>
              <Box variant="awsui-key-label">{t("dashboard.fleet")}</Box>
              <Box variant="h2">{counts.total} {t("dashboard.machines")}</Box>
            </div>
            <div><StatusIndicator type="success">{t("dashboard.operational")}: {counts.operational}</StatusIndicator></div>
            <div><StatusIndicator type="warning">{t("dashboard.warning")}: {counts.warning}</StatusIndicator></div>
            <div><StatusIndicator type="error">{t("dashboard.critical")}: {counts.critical}</StatusIndicator></div>
            <div><StatusIndicator type="stopped">{t("dashboard.offline")}: {counts.offline}</StatusIndicator></div>
          </ColumnLayout>
        </Container>

        <Container header={
          <Header variant="h2" actions={
            <SpaceBetween direction="horizontal" size="m">
              <SegmentedControl
                selectedId={mapView}
                onChange={({ detail }) => setMapView(detail.selectedId)}
                options={[
                  { id: "fleet", text: t("dashboard.fleetStatus") },
                  { id: "alerts", text: t("dashboard.alerts") },
                ]}
              />
              <SegmentedControl
                selectedId={mapStyle}
                onChange={({ detail }) => setMapStyle(detail.selectedId)}
                options={[
                  { id: "street", text: t("dashboard.street") },
                  { id: "satellite", text: t("dashboard.satellite") },
                ]}
              />
            </SpaceBetween>
          }>
            {t("dashboard.fleetMap")}
          </Header>
        }>
          <div ref={mapContainer} style={{ width: "100%", height: 500, borderRadius: 8, overflow: "hidden", background: "rgba(255,255,255,0.03)" }} />
          {machines.length === 0 && (
            <Box textAlign="center" padding="s" color="text-body-secondary">
              {simulatorRunning ? t("dashboard.waitingData") : t("dashboard.startDemo")}
            </Box>
          )}
        </Container>

        <Container>
          <SpaceBetween direction="horizontal" size="l">
            {[
              { color: "#2ea043", label: t("dashboard.operational") },
              { color: "#d4a017", label: t("dashboard.warning") },
              { color: "#d13212", label: t("dashboard.critical") },
              { color: "#687078", label: t("dashboard.offline") },
            ].map((l) => (
              <SpaceBetween key={l.label} direction="horizontal" size="xs" alignItems="center">
                <div style={{ width: 12, height: 12, borderRadius: "50%", background: l.color }} />
                <Box variant="small">{l.label}</Box>
              </SpaceBetween>
            ))}
          </SpaceBetween>
        </Container>

        {selectedMachineName && machinesMap[selectedMachineName] && (
          <div ref={detailRef}>
            <MachineDetail machine={machinesMap[selectedMachineName]} onDismiss={() => setSelectedMachineName(null)} />
          </div>
        )}
        {selectedMachineName && machinesMap[selectedMachineName] && (
          <Container header={<Header variant="h2">{t("dashboard.machineHealth")}</Header>}>
            <MachineHealthVisual machine={machinesMap[selectedMachineName]} />
          </Container>
        )}
        {selectedMachineName && machinesMap[selectedMachineName] && (
          <MachineControlTabs machineName={selectedMachineName} />
        )}
      </SpaceBetween>

      {analysisTarget && (
        <div style={{
          position: "fixed", top: Math.max(20, Math.min(analysisPos.y, window.innerHeight - 420)), left: Math.min(analysisPos.x, window.innerWidth - 380),
          width: 350, maxHeight: 380,
          background: "var(--color-background-container-content, #1a1f27)",
          border: "1px solid var(--color-border-divider-default, rgba(255,255,255,0.1))",
          borderRadius: 12, boxShadow: "0 8px 32px rgba(0,0,0,0.3)",
          zIndex: 9999, display: "flex", flexDirection: "column", overflow: "hidden",
        }}>
          <div style={{ padding: "10px 14px", borderBottom: "1px solid rgba(255,255,255,0.08)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <Box variant="h4">{localizeMachineName(analysisTarget, locale)}</Box>
            <button onClick={() => setAnalysisTarget(null)} style={{ background: "none", border: "none", color: "rgba(255,255,255,0.6)", fontSize: 18, cursor: "pointer" }}>✕</button>
          </div>
          <div style={{ flex: 1, overflowY: "auto", padding: "12px 14px" }}>
            {analysisSteps.length > 0 && (
              <SpaceBetween size="xs">
                {analysisSteps.map((step, i) => (
                  <div key={i} style={{ fontSize: 12, color: "rgba(255,255,255,0.7)", display: "flex", alignItems: "center", gap: 6 }}>
                    <span style={{ color: analysisLoading && i === analysisSteps.length - 1 ? "#ff9900" : "#2ea043" }}>{analysisLoading && i === analysisSteps.length - 1 ? "○" : "✓"}</span>
                    {translateStep(step, locale)}
                  </div>
                ))}
              </SpaceBetween>
            )}
            {analysisLoading && analysisSteps.length === 0 && (
              <SpaceBetween direction="horizontal" size="xs" alignItems="center">
                <Spinner size="normal" />
                <Box variant="small">{t("dashboard.analyzing")}</Box>
              </SpaceBetween>
            )}
            {analysisResult && (
              <div style={{ marginTop: 10, fontSize: 13, lineHeight: 1.6, whiteSpace: "pre-wrap", color: "rgba(255,255,255,0.85)" }}>{analysisResult.replace(/<\/?result>/g, "").trim()}</div>
            )}
          </div>
        </div>
      )}
    </ContentLayout>
    </>
  );
}
