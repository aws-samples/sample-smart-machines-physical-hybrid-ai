import { useState, useEffect, useRef, useCallback } from "react";
import {
  Container,
  ExpandableSection,
  Header,
  SpaceBetween,
  Grid,
  Box,
  StatusIndicator,
  Input,
  Button,
  Toggle,
  Table,
  Badge,
  FormField,
  ColumnLayout,
  Textarea,
} from "@cloudscape-design/components";

const DEFAULT_IP = "172.20.10.3";
const DEFAULT_PORT = "8080";

interface Detection {
  class: string;
  confidence: number;
  bbox: number[];
}

interface Rule {
  type: string;
  target: string;
  near?: string;
  threshold?: number;
  description: string;
  source: string;
  created_at: string;
}

interface Alert {
  rule: string;
  timestamp: string;
  detections: Detection[];
}

export default function EdgeIntelligence() {
  const [ip, setIp] = useState(DEFAULT_IP);
  const [port, setPort] = useState(DEFAULT_PORT);
  const [connected, setConnected] = useState(false);
  const [health, setHealth] = useState<any>(null);
  const [detections, setDetections] = useState<Detection[]>([]);
  const [rules, setRules] = useState<Rule[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [edgeMode, setEdgeMode] = useState(true);
  const [ruleInput, setRuleInput] = useState("");
  const [ruleLoading, setRuleLoading] = useState(false);
  const [explainText, setExplainText] = useState<string | null>(null);
  const [explainLoading, setExplainLoading] = useState(false);
  const [explainMs, setExplainMs] = useState(0);
  const [explainDetections, setExplainDetections] = useState<string[]>([]);
  const [lastAlertTime, setLastAlertTime] = useState<string | null>(null);
  const [lastAlertRule, setLastAlertRule] = useState<string | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  const prevAlertCountRef = useRef(0);

  const baseUrl = `http://${ip}:${port}`;

  const [connectError, setConnectError] = useState<string | null>(null);
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);

  const copyCmd = (cmd: string) => {
    navigator.clipboard.writeText(cmd);
    setCopiedCmd(cmd);
    setTimeout(() => setCopiedCmd(null), 1500);
  };

  const connect = useCallback(() => {
    setConnectError(null);
    fetch(`${baseUrl}/health`, { signal: AbortSignal.timeout(5000) })
      .then((r) => r.json())
      .then((d) => {
        setHealth(d);
        setConnected(true);
      })
      .catch((e) => {
        setConnected(false);
        setConnectError(`Could not connect to ${baseUrl} — check IP and port. (${e.message})`);
      });
  }, [baseUrl]);

  const disconnect = useCallback(() => {
    setConnected(false);
    setHealth(null);
    setDetections([]);
    clearInterval(pollRef.current);
  }, []);

  // Poll detections, rules, alerts
  useEffect(() => {
    if (!connected) return;
    const poll = () => {
      fetch(`${baseUrl}/detections`).then((r) => r.json()).then((d) => setDetections(d.detections || [])).catch(() => {});
      fetch(`${baseUrl}/rules`).then((r) => r.json()).then((d) => setRules(d.rules || [])).catch(() => {});
      fetch(`${baseUrl}/alerts`).then((r) => r.json()).then((d) => {
        const a = (d.alerts || []).reverse();
        setAlerts(a);
        if (a.length > prevAlertCountRef.current && a.length > 0) {
          setLastAlertRule(a[0].rule);
          setLastAlertTime(Date.now().toString());
        }
        prevAlertCountRef.current = a.length;
      }).catch(() => {});
    };
    poll();
    pollRef.current = setInterval(poll, 2000);
    return () => clearInterval(pollRef.current);
  }, [connected, baseUrl]);

  const addRule = async () => {
    if (!ruleInput.trim()) return;
    setRuleLoading(true);
    try {
      const r = await fetch(`${baseUrl}/rule`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rule: ruleInput }),
      });
      const d = await r.json();
      if (d.rule) setRules((prev) => [...prev, d.rule]);
      setRuleInput("");
    } catch (e) {
      console.error("Rule creation failed:", e);
    }
    setRuleLoading(false);
  };

  const clearRules = async () => {
    try {
      await fetch(`${baseUrl}/rules`, { method: "DELETE" });
      setRules([]);
      setAlerts([]);
    } catch {}
  };

  const explain = async () => {
    const detected = [...new Set(detections.map((d) => d.class))];
    setExplainDetections(detected);
    setExplainLoading(true);
    setExplainText(null);
    const context = detected.length > 0
      ? `The following objects were already detected by YOLO: ${detected.join(", ")}. `
      : "";
    try {
      const r = await fetch(`${baseUrl}/explain`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: `${context}Describe ONLY what you actually see in this image. Do not invent or hallucinate objects. If you see a yellow or green machine with a boom arm and bucket, that is an excavator. Be specific about colors and shapes. 2-3 sentences.` }),
      });
      const d = await r.json();
      setExplainText(d.text || d.error || "No response");
      setExplainMs(d.inference_ms || 0);
    } catch (e: any) {
      setExplainText(`Error: ${e.message}`);
    }
    setExplainLoading(false);
  };

  return (
    <SpaceBetween size="l">
      <Header variant="h1" description="NVIDIA Jetson Orin Nano — YOLO real-time detection + VLM rule engine">
        Edge Intelligence
      </Header>

      {/* Connection + Mode Toggle */}
      <Container>
        <SpaceBetween size="m">
          <ColumnLayout columns={4}>
            <FormField label="Jetson IP">
              <Input value={ip} onChange={({ detail }) => setIp(detail.value)} disabled={connected} />
            </FormField>
            <FormField label="Port">
              <Input value={port} onChange={({ detail }) => setPort(detail.value)} disabled={connected} />
            </FormField>
            <FormField label="Mode">
              <Toggle checked={edgeMode} onChange={({ detail }) => setEdgeMode(detail.checked)}>
                {edgeMode ? "Edge (YOLO + VLM on Jetson)" : "Cloud (KVS + Bedrock)"}
              </Toggle>
            </FormField>
            <FormField label="Connection">
              {connected ? (
                <Button onClick={disconnect} variant="normal">Disconnect</Button>
              ) : (
                <Button onClick={connect} variant="primary">Connect</Button>
              )}
            </FormField>
          </ColumnLayout>
          {!connected && (
            <ExpandableSection headerText="How to find the Jetson IP" variant="footer">
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                <thead>
                  <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.1)" }}>
                    <th style={{ textAlign: "left", padding: "6px 12px", width: 140 }}>Method</th>
                    <th style={{ textAlign: "left", padding: "6px 12px" }}>Command</th>
                    <th style={{ textAlign: "left", padding: "6px 12px" }}>Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    { method: "USB-C cable", cmd: "ifconfig | grep 192.168.55", note: "Jetson is usually at .1 on that subnet" },
                    { method: "mDNS", cmd: "ping <jetson-hostname>.local", note: "Works if mDNS/Bonjour is available" },
                    { method: "MAC scan", cmd: 'arp -a | grep "f8:3d:c6:56:c8:c1"', note: "Jetson WiFi MAC address" },
                    { method: "Network scan", cmd: "nmap -sn 172.20.10.0/24", note: "Adjust subnet to your network" },
                    { method: "Serial console", cmd: "ls /dev/cu.usbmodem*", note: "Copy the result, then: screen <result> 115200" },
                    { method: "On the Jetson", cmd: "hostname -I", note: "Run directly if you have terminal access" },
                  ].map((m) => (
                    <tr key={m.method} style={{ borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
                      <td style={{ padding: "6px 12px", fontWeight: 600 }}>{m.method}</td>
                      <td style={{ padding: "6px 12px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                          <code style={{ background: "rgba(255,255,255,0.06)", padding: "2px 8px", borderRadius: 4, fontSize: 12 }}>{m.cmd}</code>
                          <button
                            onClick={() => copyCmd(m.cmd)}
                            title="Copy to clipboard"
                            style={{ background: copiedCmd === m.cmd ? "rgba(46,160,67,0.2)" : "none", border: `1px solid ${copiedCmd === m.cmd ? "#2ea043" : "rgba(255,255,255,0.15)"}`, borderRadius: 4, color: copiedCmd === m.cmd ? "#2ea043" : "rgba(255,255,255,0.6)", cursor: "pointer", padding: "2px 6px", fontSize: 11, transition: "all 0.2s" }}
                          >{copiedCmd === m.cmd ? "✓" : "📋"}</button>
                        </div>
                      </td>
                      <td style={{ padding: "6px 12px", color: "rgba(255,255,255,0.5)", fontSize: 12 }}>{m.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </ExpandableSection>
          )}
          {connected && health && (
            <SpaceBetween direction="horizontal" size="l">
              <StatusIndicator type="success">Connected</StatusIndicator>
              <StatusIndicator type={health.camera ? "success" : "error"}>Camera {health.camera ? "OK" : "Off"}</StatusIndicator>
              <StatusIndicator type={health.yolo ? "success" : "warning"}>YOLO {health.yolo ? "OK" : "N/A"}</StatusIndicator>
              <Box variant="small" color="text-body-secondary">VLM: {health.vlm} · Rules: {health.rules} · Alerts: {health.alerts}</Box>
            </SpaceBetween>
          )}
        </SpaceBetween>
      </Container>

      {!connected && (
        <Container>
          {connectError ? (
            <StatusIndicator type="error">{connectError}</StatusIndicator>
          ) : (
            <Box textAlign="center" padding="l" color="text-body-secondary">
              Enter the Jetson IP address and click Connect to start edge inference.
            </Box>
          )}
        </Container>
      )}

      {connected && edgeMode && (
        <>
          {/* Video + Detections */}
          <Grid gridDefinition={[{ colspan: 8 }, { colspan: 4 }]}>
            <Container header={<Header variant="h2">Live Feed (YOLO)</Header>}>
              <div style={{ position: "relative" }}>
                {lastAlertTime && (
                  <div
                    key={lastAlertTime}
                    style={{
                      position: "absolute", top: 0, left: 0, right: 0, zIndex: 10,
                      background: "rgba(255, 0, 0, 0.85)", color: "#fff",
                      padding: "8px 16px", fontSize: 14, fontWeight: 700,
                      display: "flex", justifyContent: "space-between", alignItems: "center",
                      animation: "flash 0.5s ease-in-out 3",
                      borderRadius: "8px 8px 0 0",
                    }}
                  >
                    <span>🚨 ALERT: {lastAlertRule}</span>
                    <button onClick={() => setLastAlertTime(null)} style={{
                      background: "none", border: "none", color: "#fff", cursor: "pointer", fontSize: 16,
                    }}>✕</button>
                  </div>
                )}
                <style>{`@keyframes flash { 0%,100% { opacity: 1; } 50% { opacity: 0.4; } }`}</style>
                <img
                  src={`${baseUrl}/stream`}
                  alt="Edge camera stream"
                  style={{ width: "100%", borderRadius: 8, background: "#000" }}
                />
              </div>
            </Container>

            <SpaceBetween size="m">
              <Container header={<Header variant="h2">Detections</Header>}>
                {detections.length === 0 ? (
                  <Box color="text-body-secondary">No objects detected</Box>
                ) : (
                  <SpaceBetween size="xs">
                    {detections.map((d, i) => (
                      <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <Box>{d.class}</Box>
                        <Badge color={d.confidence > 0.7 ? "green" : d.confidence > 0.5 ? "blue" : "grey"}>
                          {(d.confidence * 100).toFixed(0)}%
                        </Badge>
                      </div>
                    ))}
                  </SpaceBetween>
                )}
              </Container>

              {/* VLM Explain */}
              <Container header={<Header variant="h2">Scene Understanding (VLM)</Header>}>
                <SpaceBetween size="s">
                  <Button onClick={explain} loading={explainLoading} fullWidth>
                    🧠 Explain Scene
                  </Button>
                  {explainDetections.length > 0 && (
                    <div>
                      <Box variant="small" color="text-body-secondary" margin={{ bottom: "xxs" }}>Objects passed to VLM:</Box>
                      <SpaceBetween size="xxs">
                        {explainDetections.map((cls) => (
                          <div key={cls} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                            <span style={{ color: "#2ea043" }}>✓</span>
                            <Box variant="small">{cls}</Box>
                          </div>
                        ))}
                      </SpaceBetween>
                    </div>
                  )}
                  {explainText && (
                    <Box>
                      <Box variant="p">{explainText}</Box>
                      {explainMs > 0 && (
                        <Box variant="small" color="text-body-secondary">Inference: {explainMs}ms · Model: {health?.vlm}</Box>
                      )}
                    </Box>
                  )}
                </SpaceBetween>
              </Container>
            </SpaceBetween>
          </Grid>

          {/* Rules */}
          <Container header={
            <Header variant="h2" actions={rules.length > 0 ? <Button onClick={clearRules} variant="normal">Clear All</Button> : undefined}>
              Detection Rules (VLM-compiled)
            </Header>
          }>
            <SpaceBetween size="m">
              <div style={{ display: "flex", gap: 8 }}>
                <div style={{ flex: 1 }}>
                  <Input
                    value={ruleInput}
                    onChange={({ detail }) => setRuleInput(detail.value)}
                    placeholder='e.g. "Alert if a person gets close to heavy equipment"'
                    onKeyDown={({ detail }) => { if (detail.key === "Enter") addRule(); }}
                  />
                </div>
                <Button onClick={addRule} loading={ruleLoading} variant="primary">Add Rule</Button>
              </div>
              <Box variant="small" color="text-body-secondary">
                The VLM translates your natural language into a YOLO-enforceable detection rule.
              </Box>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {[
                  "Alert if an excavator is detected",
                  "Alert if a person gets too close to the excavator",
                  "Alert if the excavator is operating with no workers nearby",
                ].map((s) => (
                  <button
                    key={s}
                    onClick={() => { setRuleInput(s); }}
                    disabled={ruleLoading}
                    style={{
                      background: "var(--color-background-container-content, rgba(255,255,255,0.04))",
                      border: "1px solid var(--color-border-divider-default, rgba(255,255,255,0.1))",
                      borderRadius: 20, padding: "6px 14px",
                      color: "var(--color-text-body-secondary, rgba(255,255,255,0.7))",
                      fontSize: 12, cursor: "pointer", transition: "all 0.15s",
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.borderColor = "rgba(255,77,79,0.5)"; }}
                    onMouseLeave={(e) => { e.currentTarget.style.borderColor = "var(--color-border-divider-default, rgba(255,255,255,0.1))"; }}
                  >{s}</button>
                ))}
              </div>
              {rules.length > 0 && (
                <Table
                  items={rules}
                  columnDefinitions={[
                    { id: "description", header: "Rule", cell: (r) => r.description },
                    { id: "type", header: "Type", cell: (r) => <Badge>{r.type}</Badge> },
                    { id: "target", header: "Target", cell: (r) => r.target },
                    { id: "confidence", header: "Min Confidence", cell: (r: any) => {
                      const idx = rules.indexOf(r);
                      const conf = r.confidence ?? 0.15;
                      const update = (val: number) => {
                        const clamped = Math.max(0.05, Math.min(0.95, val));
                        fetch(`${baseUrl}/rule/${idx}`, {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ confidence: Math.round(clamped * 100) / 100 }),
                        }).then(() => {
                          setRules((prev) => prev.map((pr, pi) => pi === idx ? { ...pr, confidence: Math.round(clamped * 100) / 100 } : pr));
                        });
                      };
                      return (
                        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                          <button onClick={() => update(conf - 0.05)} style={{ background: "none", border: "1px solid #545b64", borderRadius: 4, color: "#d1d5db", cursor: "pointer", padding: "2px 6px" }}>▼</button>
                          <Box variant="code">{(conf * 100).toFixed(0)}%</Box>
                          <button onClick={() => update(conf + 0.05)} style={{ background: "none", border: "1px solid #545b64", borderRadius: 4, color: "#d1d5db", cursor: "pointer", padding: "2px 6px" }}>▲</button>
                        </div>
                      );
                    }},
                    { id: "source", header: "Original", cell: (r) => <Box variant="small" color="text-body-secondary">{r.source}</Box> },
                  ]}
                  variant="embedded"
                />
              )}
            </SpaceBetween>
          </Container>

          {/* Alerts */}
          {alerts.length > 0 && (
            <Container header={<Header variant="h2">🚨 Alerts ({alerts.length})</Header>}>
              <Table
                items={alerts.slice(0, 10)}
                columnDefinitions={[
                  { id: "time", header: "Time", cell: (a) => new Date(a.timestamp).toLocaleTimeString() },
                  { id: "rule", header: "Rule", cell: (a) => a.rule },
                  { id: "objects", header: "Detected", cell: (a) => a.detections.map((d) => `${d.class} (${(d.confidence * 100).toFixed(0)}%)`).join(", ") },
                ]}
                variant="embedded"
              />
            </Container>
          )}
        </>
      )}

      {connected && !edgeMode && (
        <Container>
          <Box textAlign="center" padding="l" color="text-body-secondary">
            Cloud mode streams video to KVS → Bedrock Claude for analysis.
            <br />
            Use the <strong>KVS Video Streaming</strong> page for cloud-based inference.
          </Box>
        </Container>
      )}
    </SpaceBetween>
  );
}
