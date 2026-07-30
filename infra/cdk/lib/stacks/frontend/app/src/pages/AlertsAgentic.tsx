import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import {
  Badge,
  Box,
  Button,
  Cards,
  ColumnLayout,
  Container,
  ContentLayout,
  FormField,
  Header,
  Input,
  Modal,
  Select,
  SpaceBetween,
  Spinner,
  StatusIndicator,
  Steps,
  Textarea,
  TextFilter,
  Toggle,
} from "@cloudscape-design/components";
import { useStore } from "../store";
import { useNavigate } from "react-router-dom";
import { useI18n } from "../i18n";
import { translateAlertText } from "../utils/translateAlert";
import { translateStep } from "../utils/translateStep";

const EXCAVATOR_SENSOR_KEYS = [
  { value: "Engine/Temperature", labelKey: "sensors.engineTemp" },
  { value: "Engine/RPM", labelKey: "sensors.engineRpm" },
  { value: "Engine/Oil/Temperature", labelKey: "sensors.oilTemp" },
  { value: "Engine/Oil/Pressure", labelKey: "machines.oilPsi" },
  { value: "Engine/Coolant/Temperature", labelKey: "sensors.coolantTemp" },
  { value: "Engine/Coolant/Level", labelKey: "machines.coolantLevel" },
  { value: "Engine/Fuel/Level", labelKey: "sensors.fuelLevel" },
  { value: "Hydraulic/SystemPressure", labelKey: "sensors.hydraulicPressure" },
  { value: "Hydraulic/Pump/Pressure", labelKey: "sensors.pumpPressure" },
  { value: "Hydraulic/Fluid/Temperature", labelKey: "sensors.fluidTemp" },
];

interface ThresholdRule {
  property: string;
  label: string;
  direction: "above" | "below";
  warning: number;
  critical: number;
}

interface Alert {
  id: string;
  machineId: string;
  machineName: string;
  severity: "critical" | "high" | "genai" | "anomaly";
  title: string;
  message: string;
  timestamp: string;
  acknowledged: boolean;
}

function severityBadge(s: string, t: (key: string) => string) {
  switch (s) {
    case "critical": return <Badge color="red">{t("alerts.critical")}</Badge>;
    case "high": return <Badge color="red">{t("alerts.high")}</Badge>;
    case "genai": return <Badge color="blue">{t("alerts.aiInsight")}</Badge>;
    case "anomaly": return <Badge color="green">{t("alerts.anomaly")}</Badge>;
    default: return <Badge color="grey">{s}</Badge>;
  }
}

function timeAgo(ts: string, justNow: string, t: (key: string) => string): string {
  const diff = Date.now() - new Date(ts).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return justNow;
  if (mins < 60) return `${mins}${t("alerts.mAgo")}`;
  const hrs = Math.floor(diff / 3600000);
  if (hrs < 24) return `${hrs}${t("alerts.hAgo")}`;
  return `${Math.floor(diff / 86400000)}${t("alerts.dAgo")}`;
}

function AlertRuleChat() {
  const { t } = useI18n();
  const sendMessage = useStore((s) => s.sendMessage);
  const isConnected = useStore((s) => s.isConnected);
  const scenarioMessages = useStore((s) => s.scenarioMessages);
  const scenarioLoading = useStore((s) => s.scenarioLoading);

  const [query, setQuery] = useState("");
  const [response, setResponse] = useState("");
  const [loading, setLoading] = useState(false);
  const prevLenRef = useRef(scenarioMessages.length);

  // Watch for scenario responses
  useEffect(() => {
    if (!loading) {
      prevLenRef.current = scenarioMessages.length;
      return;
    }
    const newMsgs = scenarioMessages.slice(prevLenRef.current);
    const lastAssistant = [...newMsgs].reverse().find((m) => m.role === "assistant");
    if (lastAssistant) {
      setResponse(lastAssistant.content);
      setLoading(false);
    }
    if (!scenarioLoading && loading) setLoading(false);
  }, [scenarioMessages, scenarioLoading, loading]);

  const handleSend = (text?: string) => {
    const q = (text || query).trim();
    if (!q || !sendMessage || loading) return;
    setQuery("");
    setResponse("");
    setLoading(true);
    prevLenRef.current = scenarioMessages.length;
    // Push to scenario store so WS handler works
    useStore.setState((s) => ({
      scenarioMessages: [...s.scenarioMessages, { role: "user" as const, content: q }],
      scenarioLoading: true,
    }));
    sendMessage({ action: "scenario", payload: { query: q } });
  };

  const suggestions = [
    t("alertsAgentic.pill1"),
    t("alertsAgentic.pill2"),
    t("alertsAgentic.pill3"),
    t("alertsAgentic.pill4"),
  ];

  return (
    <Container header={<Header variant="h2">⚙️ {t("alertsAgentic.rulesTitle")}</Header>}>
      <SpaceBetween size="s">
        <Box variant="small" color="text-body-secondary">
          {t("alertsAgentic.rulesDesc")}
        </Box>

        <div style={{
          display: "flex", gap: 8,
          background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.15)",
          borderRadius: 12, padding: "8px 12px", alignItems: "flex-end",
        }}>
          <textarea
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); handleSend(); } }}
            placeholder={t("alertsAgentic.placeholder")}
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

        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          {suggestions.map((s, i) => (
            <button key={i} onClick={() => handleSend(s)} disabled={!isConnected || loading}
              style={{
                background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)",
                borderRadius: 20, padding: "5px 12px", color: "rgba(255,255,255,0.7)",
                fontSize: 11, cursor: "pointer",
              }}
              onMouseEnter={(e) => { e.currentTarget.style.borderColor = "rgba(255,153,0,0.4)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.borderColor = "rgba(255,255,255,0.1)"; }}
            >{s}</button>
          ))}
        </div>

        {loading && (
          <SpaceBetween direction="horizontal" size="xs" alignItems="center">
            <Spinner size="normal" />
            <Box variant="small" color="text-body-secondary">{t("alertsAgentic.updatingRules")}</Box>
          </SpaceBetween>
        )}

        {response && (
          <div style={{ background: "rgba(255,153,0,0.05)", border: "1px solid rgba(255,153,0,0.2)", borderRadius: 8, padding: "12px 16px" }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: "rgba(255,153,0,0.9)", marginBottom: 4 }}>{t("alertsAgentic.agentResponse")}</div>
            <div style={{ fontSize: 13, lineHeight: 1.6, whiteSpace: "pre-wrap", color: "rgba(255,255,255,0.85)" }}>{response}</div>
          </div>
        )}
      </SpaceBetween>
    </Container>
  );
}

function ReportIssueForm() {
  const { t } = useI18n();
  const sendMessage = useStore((s) => s.sendMessage);
  const isConnected = useStore((s) => s.isConnected);
  const machines = useStore((s) => s.machines);

  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [severity, setSeverity] = useState<any>({ value: "high", label: "High" });
  const [machine, setMachine] = useState<any>(null);

  const machineOptions = useMemo(() =>
    Object.keys(machines).map((name) => ({ value: name, label: name })),
    [machines],
  );

  const handleCreate = () => {
    if (!title.trim() || !machine || !sendMessage) return;
    sendMessage({
      action: "machine_data",
      payload: {
        operation: "create_user_alert",
        alert: { machineName: machine.value, severity: severity.value, title: title.trim(), message: message.trim() },
      },
    });
    setTitle("");
    setMessage("");
  };

  return (
    <SpaceBetween size="m">
      <ColumnLayout columns={3}>
        <FormField label={t("alerts.machine")}>
          <Select
            selectedOption={machine}
            onChange={({ detail }) => setMachine(detail.selectedOption)}
            options={machineOptions}
            placeholder={t("alertsHuman.selectMachine")}
          />
        </FormField>
        <FormField label={t("alerts.severity")}>
          <Select
            selectedOption={severity}
            onChange={({ detail }) => setSeverity(detail.selectedOption)}
            options={[
              { value: "critical", label: t("alerts.critical") },
              { value: "high", label: t("alerts.high") },
              { value: "anomaly", label: t("alerts.anomaly") },
            ]}
          />
        </FormField>
        <FormField label={t("alertsHuman.titleLabel")}>
          <Input value={title} onChange={({ detail }) => setTitle(detail.value)} placeholder={t("alertsHuman.titlePlaceholder")} />
        </FormField>
      </ColumnLayout>
      <FormField label={t("alertsHuman.descLabel")}>
        <Textarea value={message} onChange={({ detail }) => setMessage(detail.value)} placeholder={t("alertsHuman.descPlaceholder")} rows={2} />
      </FormField>
      <Button variant="primary" onClick={handleCreate} disabled={!title.trim() || !machine || !isConnected}>{t("alertsHuman.submit")}</Button>
    </SpaceBetween>
  );
}

export default function AlertsAgentic() {
  const { t, locale } = useI18n();
  const sendMessage = useStore((s) => s.sendMessage);
  const isConnected = useStore((s) => s.isConnected);
  const alerts = useStore((s) => s.alerts) as Alert[];
  const navigate = useNavigate();

  const [filter, setFilter] = useState("");
  const [severityFilter, setSeverityFilter] = useState<string | null>(null);
  const [showThresholds, setShowThresholds] = useState(false);
  const [predictiveCadence, setPredictiveCadence] = useState(60);
  const [thresholdsDirty, setThresholdsDirty] = useState(false);
  const [thresholdsSaving, setThresholdsSaving] = useState(false);
  const [thresholds, setThresholds] = useState<ThresholdRule[]>([]);

  const SENSORS = useMemo(() => EXCAVATOR_SENSOR_KEYS.map((s) => ({ value: s.value, label: t(s.labelKey) })), [t]);

  // Load thresholds on connect
  useEffect(() => {
    if (isConnected && sendMessage) {
      sendMessage({ action: "machine_data", payload: { operation: "get_thresholds" } });
    }
  }, [isConnected, sendMessage]);

  // Listen for threshold responses
  useEffect(() => {
    const unsub = useStore.subscribe((state: any, prev: any) => {
      const msg = state._thresholdsMsg;
      if (!msg || msg === prev?._thresholdsMsg) return;
      if (msg.type === "thresholds" && msg.payload?.thresholds) {
        setThresholds(msg.payload.thresholds);
      }
    });
    return unsub;
  }, []);

  const handleSaveCadence = () => {
    if (!sendMessage) return;
    setThresholdsSaving(true);
    sendMessage({ action: "machine_data", payload: { operation: "save_preferences", predictiveCadence } });
    setTimeout(() => { setThresholdsSaving(false); setThresholdsDirty(false); }, 2000);
  };
  const [selected, setSelected] = useState<Alert | null>(null);
  const [analysisAlert, setAnalysisAlert] = useState<Alert | null>(null);
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [analysisResult, setAnalysisResult] = useState("");
  const [analysisSteps, setAnalysisSteps] = useState<string[]>([]);
  const aiMessages = useStore((s) => s.aiMessages);
  const aiLoading = useStore((s) => s.aiLoading);
  const prevAiLenRef = useRef(0);

  // Watch for AI response
  useEffect(() => {
    if (!analysisLoading) { prevAiLenRef.current = aiMessages.length; return; }
    const newMsgs = aiMessages.slice(prevAiLenRef.current);
    const steps: string[] = [];
    for (const msg of newMsgs) { if (msg.role === "steps" && msg.steps) steps.push(...msg.steps); }
    if (steps.length > 0) setAnalysisSteps((prev) => [...prev, ...steps.filter((s) => !prev.includes(s))]);
    const lastAssistant = [...newMsgs].reverse().find((m) => m.role === "assistant");
    if (lastAssistant) { setAnalysisResult(lastAssistant.content); setAnalysisLoading(false); }
    if (!aiLoading && analysisLoading && newMsgs.length > 0) setAnalysisLoading(false);
  }, [aiMessages, aiLoading, analysisLoading]);

  const analyzeAlert = (a: Alert) => {
    if (!sendMessage) return;
    setAnalysisAlert(a);
    setAnalysisResult("");
    setAnalysisSteps([]);
    setAnalysisLoading(true);
    prevAiLenRef.current = aiMessages.length;
    const langInstruction = locale !== "en" ? `[RESPOND IN LANGUAGE: ${locale}]\n` : "";
    const prompt = `${langInstruction}[ACTIVE MACHINES: ${a.machineName}]\n\nAn alert was triggered: "${a.title}" — ${a.message}\n\nPlease: 1) Diagnose the root cause by reading telemetry 2) Search the knowledge base for related failure patterns 3) Assess severity and urgency 4) Provide specific recommended actions. Be concise.`;
    useStore.setState((s) => ({ aiMessages: [...s.aiMessages, { role: "user" as const, content: `Analyze alert: ${a.title}` }], aiLoading: true }));
    sendMessage({ action: "assistant", payload: { query: prompt } });
  };

  const requestAlerts = useCallback(() => {
    if (sendMessage) sendMessage({ action: "machine_data", payload: { operation: "get_user_alerts" } });
  }, [sendMessage]);

  useEffect(() => {
    if (isConnected) requestAlerts();
  }, [isConnected, requestAlerts]);

  useEffect(() => {
    if (!isConnected) return;
    const id = setInterval(requestAlerts, 10000);
    return () => clearInterval(id);
  }, [isConnected, requestAlerts]);

  const handleAcknowledge = (a: Alert) => {
    if (sendMessage) {
      sendMessage({ action: "alerts", payload: { action: "acknowledge", machineId: a.machineId, alertId: a.id, timestamp: a.timestamp } });
    }
    setSelected(null);
  };

  const handleReset = () => {
    if (sendMessage) sendMessage({ action: "machine_data", payload: { operation: "clear_user_alerts" } });
    useStore.setState({ alerts: [] });
  };

  const handleCreateTicket = (a: Alert) => {
    navigate("/ticketing", { state: { fromAlert: { title: a.title, description: a.message, machineId: a.machineId, machineName: a.machineName, priority: a.severity === "critical" ? "critical" : "high", category: "other" } } });
  };

  const sorted = useMemo(() =>
    [...alerts].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()),
    [alerts],
  );

  const filtered = sorted.filter((a) => {
    if (severityFilter && a.severity !== severityFilter) return false;
    if (filter) {
      const q = filter.toLowerCase();
      return a.title.toLowerCase().includes(q) || a.machineName.toLowerCase().includes(q) || a.message.toLowerCase().includes(q);
    }
    return true;
  });

  const counts = useMemo(() => ({
    total: alerts.length,
    critical: alerts.filter((a) => a.severity === "critical").length,
    high: alerts.filter((a) => a.severity === "high").length,
    genai: alerts.filter((a) => a.severity === "genai").length,
    anomaly: alerts.filter((a) => a.severity === "anomaly").length,
    unacked: alerts.filter((a) => !a.acknowledged).length,
  }), [alerts]);

  return (
    <div style={{ display: "flex" }}>
    <div style={{ flex: 1, minWidth: 0 }}>
    <ContentLayout header={
      <Header variant="h1" counter={`(${counts.total})`}
        actions={
          <SpaceBetween direction="horizontal" size="xs">
            <Button onClick={requestAlerts} iconName="refresh">{t("alerts.refresh")}</Button>
            <Button onClick={handleReset}>{t("alertsAgentic.clearAll")}</Button>
            <Toggle checked={showThresholds} onChange={({ detail }) => setShowThresholds(detail.checked)}>{t("scenario.alertThresholds")}</Toggle>
          </SpaceBetween>
        }
      >
        {t("nav.alerts")}
      </Header>
    }>
      <SpaceBetween size="l">
        <Container>
          <ColumnLayout columns={7}>
            <div onClick={() => setSeverityFilter(null)} style={{ cursor: "pointer" }}>
              <Box variant="awsui-key-label">{t("alerts.total")}</Box>
              <Box variant="h2">{counts.total}</Box>
            </div>
            <div onClick={() => setSeverityFilter("critical")} style={{ cursor: "pointer" }}>
              <StatusIndicator type="error">{t("alerts.critical")}: {counts.critical}</StatusIndicator>
            </div>
            <div onClick={() => setSeverityFilter("high")} style={{ cursor: "pointer" }}>
              <StatusIndicator type="warning">{t("alerts.high")}: {counts.high}</StatusIndicator>
            </div>
            <div onClick={() => setSeverityFilter("genai")} style={{ cursor: "pointer" }}>
              <StatusIndicator type="info">{t("alerts.aiInsight")}: {counts.genai}</StatusIndicator>
            </div>
            <div onClick={() => setSeverityFilter("anomaly")} style={{ cursor: "pointer" }}>
              <StatusIndicator type="success">{t("alerts.anomaly")}: {counts.anomaly}</StatusIndicator>
            </div>
            <div>
              <StatusIndicator type="warning">{t("alerts.unacknowledged")}: {counts.unacked}</StatusIndicator>
            </div>
            <div>
              <StatusIndicator type={isConnected ? "success" : "error"}>
                {isConnected ? t("alerts.connected") : t("alerts.disconnected")}
              </StatusIndicator>
            </div>
          </ColumnLayout>
        </Container>

        <TextFilter filteringText={filter} onChange={({ detail }) => setFilter(detail.filteringText)} filteringPlaceholder={t("alerts.search")} />

        {/* Natural language alert rule management */}
        <AlertRuleChat />

        {/* Manual alert reporting */}
        <Container header={<Header variant="h2">🖊️ {t("alertsHuman.reportIssue")}</Header>}>
          <ReportIssueForm />
        </Container>

        <Cards
          items={filtered}
          cardDefinition={{
            header: (a) => (
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%" }}>
                <Box fontWeight="bold">{translateAlertText(a.title, locale)}</Box>
                <Button iconName="close" variant="icon" onClick={() => {
                  const key = (a as any).alertKey;
                  if (sendMessage && key) {
                    sendMessage({ action: "machine_data", payload: { operation: "delete_user_alert", alertKey: key } });
                  }
                  // Remove from local state immediately
                  useStore.setState((s) => ({ alerts: s.alerts.filter((al: any) => al.id !== a.id) }));
                }} ariaLabel="Delete" />
              </div>
            ),
            sections: [
              {
                id: "severity",
                content: (a) => (
                  <SpaceBetween direction="horizontal" size="xs">
                    {severityBadge(a.severity, t)}
                    <Badge color={a.acknowledged ? "green" : "grey"}>{a.acknowledged ? t("alertsAgentic.ack") : t("alertsAgentic.new")}</Badge>
                    <Box variant="small" color="text-body-secondary">{translateAlertText(a.machineName, locale)}</Box>
                  </SpaceBetween>
                ),
              },
              {
                id: "message",
                content: (a) => (
                  <Box variant="p" color="text-body-secondary" fontSize="body-s">
                    {translateAlertText(a.message, locale).substring(0, 150)}{a.message.length > 150 ? "..." : ""}
                  </Box>
                ),
              },
              {
                id: "actions",
                content: (a) => (
                  <SpaceBetween direction="horizontal" size="l">
                    <Box variant="small" color="text-body-secondary">{timeAgo(a.timestamp, t("alerts.justNow"), t)}</Box>
                    <Button variant="inline-link" onClick={() => setSelected(a)}>{t("alerts.view")}</Button>
                    <Button variant="inline-link" onClick={() => analyzeAlert(a)}>{t("analytics.analyze")}</Button>
                    {!a.acknowledged && (
                      <Button variant="inline-link" onClick={() => handleAcknowledge(a)}>{t("alerts.acknowledge")}</Button>
                    )}
                  </SpaceBetween>
                ),
              },
            ],
          }}
          empty={
            <Box textAlign="center" padding="l">
              <Box variant="h4">{t("alerts.noAlerts")}</Box>
              <Box variant="p" color="text-body-secondary">{t("alerts.noAlertsDesc")}</Box>
            </Box>
          }
        />
      </SpaceBetween>

      <Modal visible={!!selected} onDismiss={() => setSelected(null)} header={translateAlertText(selected?.title || "", locale)}
        size="large"
        footer={
          <Box float="right">
            <SpaceBetween direction="horizontal" size="xs">
              {selected && !selected.acknowledged && (
                <Button onClick={() => handleAcknowledge(selected!)}>{t("alerts.acknowledge")}</Button>
              )}
              <Button onClick={() => { setSelected(null); if (selected) handleCreateTicket(selected); }}>{t("alerts.createTicket")}</Button>
              <Button variant="primary" onClick={() => setSelected(null)}>{t("alerts.close")}</Button>
            </SpaceBetween>
          </Box>
        }
      >
        {selected && (
          <SpaceBetween size="m">
            <ColumnLayout columns={3}>
              <div>
                <Box variant="awsui-key-label">{t("alerts.severity")}</Box>
                {severityBadge(selected.severity, t)}
              </div>
              <div>
                <Box variant="awsui-key-label">{t("alerts.machine")}</Box>
                <Box>{translateAlertText(selected.machineName, locale)}</Box>
              </div>
              <div>
                <Box variant="awsui-key-label">{t("alerts.status")}</Box>
                <Box>{selected.acknowledged ? <span style={{ color: "#2ea043" }}>{t("alerts.acked")}</span> : <span style={{ color: "#d4a017" }}>{t("alerts.pending")}</span>}</Box>
              </div>
            </ColumnLayout>
            <div>
              <Box variant="awsui-key-label">{t("alerts.message")}</Box>
              <Box variant="p">{translateAlertText(selected.message, locale)}</Box>
            </div>
            <ColumnLayout columns={2}>
              <div>
                <Box variant="awsui-key-label">{t("alerts.timestamp")}</Box>
                <Box>{timeAgo(selected.timestamp, t("alerts.justNow"), t)} — {new Date(selected.timestamp).toLocaleString()}</Box>
              </div>
              <div>
                <Box variant="awsui-key-label">{t("alerts.alertId")}</Box>
                <Box variant="small">{selected.id}</Box>
              </div>
            </ColumnLayout>
          </SpaceBetween>
        )}
      </Modal>

      <Modal
        visible={!!analysisAlert}
        onDismiss={() => setAnalysisAlert(null)}
        header={`${t("alertsAgentic.aiAnalysis")}: ${translateAlertText(analysisAlert?.title || "", locale)}`}
        size="large"
        footer={<Box float="right">
          <SpaceBetween direction="horizontal" size="xs">
            {analysisResult && analysisAlert && (
              <Button onClick={() => {
                const a = analysisAlert;
                setAnalysisAlert(null);
                navigate("/ticketing", { state: { fromAlert: {
                  title: a.title,
                  description: `${a.message}\n\n--- AI Analysis ---\n\n${analysisResult}`,
                  machineId: a.machineId,
                  machineName: a.machineName,
                  priority: a.severity === "critical" ? "critical" : "high",
                  category: "other",
                } } });
              }}>{t("alerts.createTicket")}</Button>
            )}
            <Button variant="primary" onClick={() => setAnalysisAlert(null)}>{t("common.close")}</Button>
          </SpaceBetween>
        </Box>}
      >
        <SpaceBetween size="m">
          {analysisSteps.length > 0 && (
            <Steps
              ariaLabel="Agent progress"
              steps={analysisSteps.map((step, i) => ({
                header: translateStep(step, locale),
                status: (analysisLoading && i === analysisSteps.length - 1 ? "loading" : "success") as any,
              }))}
            />
          )}
          {analysisLoading && analysisSteps.length === 0 && (
            <SpaceBetween direction="horizontal" size="xs" alignItems="center">
              <Spinner size="normal" />
              <Box>{t("dashboard.analyzing")}</Box>
            </SpaceBetween>
          )}
          {analysisResult && (
            <div style={{ whiteSpace: "pre-wrap", lineHeight: 1.7, fontSize: 14 }}>{analysisResult.replace(/<\/?result>/g, "").trim()}</div>
          )}
        </SpaceBetween>
      </Modal>
    </ContentLayout>
    </div>

    {/* Right: Settings panel */}
    {showThresholds && (
      <div style={{
        width: 380, borderLeft: "1px solid var(--color-border-divider-default, rgba(255,255,255,0.08))",
        overflowY: "auto", padding: 16, flexShrink: 0, height: "calc(100vh - 56px)",
      }}>
        <SpaceBetween size="m">
          <Header variant="h3" actions={<Button iconName="close" variant="icon" onClick={() => setShowThresholds(false)} ariaLabel="Close" />}>
            {t("scenario.alertThresholds")}
          </Header>

          {/* Predictive Agent Cadence */}
          <Container>
            <SpaceBetween size="xs">
              <Box variant="awsui-key-label">{t("alertsAgentic.cadence")}: {predictiveCadence}s</Box>
              <input
                type="range"
                min={5}
                max={120}
                step={5}
                value={predictiveCadence}
                onChange={(e) => { setPredictiveCadence(parseInt(e.target.value)); setThresholdsDirty(true); }}
                style={{ width: "100%" }}
              />
              <Box variant="small" color="text-body-secondary">
                {t("alertsAgentic.cadenceDesc")}
              </Box>
              <Button variant="primary" onClick={handleSaveCadence} loading={thresholdsSaving} disabled={!thresholdsDirty}>{t("scenario.save")}</Button>
            </SpaceBetween>
          </Container>

          {/* Active Alert Rules (read-only, created via natural language chat) */}
          <Header variant="h3">{t("alertsAgentic.activeRules")}</Header>
          {thresholds.length > 0 ? (
            <SpaceBetween size="s">
              {thresholds.map((r, idx) => (
                <Container key={idx}>
                  <SpaceBetween size="xxs">
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <Box variant="awsui-key-label">{SENSORS.find((s) => s.value === r.property)?.label || r.property}</Box>
                      <Button iconName="remove" variant="icon" onClick={() => {
                        const updated = thresholds.filter((_, i) => i !== idx);
                        setThresholds(updated);
                        if (sendMessage) sendMessage({ action: "machine_data", payload: { operation: "save_thresholds", thresholds: updated } });
                      }} ariaLabel="Remove" />
                    </div>
                    <div style={{ display: "flex", gap: 12 }}>
                      <StatusIndicator type="warning">{r.direction === "above" ? ">" : "<"} {r.warning}</StatusIndicator>
                      <StatusIndicator type="error">{r.direction === "above" ? ">" : "<"} {r.critical}</StatusIndicator>
                    </div>
                  </SpaceBetween>
                </Container>
              ))}
            </SpaceBetween>
          ) : (
            <Box textAlign="center" color="text-body-secondary" padding="l">
              {t("alertsAgentic.noRules")}
            </Box>
          )}
        </SpaceBetween>
      </div>
    )}
    </div>
  );
}
