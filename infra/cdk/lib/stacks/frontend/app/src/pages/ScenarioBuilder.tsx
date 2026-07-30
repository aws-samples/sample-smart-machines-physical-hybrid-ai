import { useState, useRef, useEffect, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Box,
  Button,
  Container,
  SpaceBetween,
  Spinner,
  StatusIndicator,
  Steps,
} from "@cloudscape-design/components";
import { useStore } from "../store";
import { useI18n } from "../i18n";
import { translateStep } from "../utils/translateStep";

// Pre-made scenario suggestions based on running machine count
function buildSuggestions(machineCount: number, t: (key: string) => string): string[] {
  if (machineCount === 0) return [t("scenario.startFirst")];
  return [
    t("scenario.pill1"),
    t("scenario.pill2"),
    t("scenario.pill3"),
    t("scenario.pill4"),
    t("scenario.pill5"),
    t("scenario.pill6"),
  ];
}


export default function ScenarioBuilder() {
  const { t, locale } = useI18n();
  const sendMessage = useStore((s) => s.sendMessage);
  const isConnected = useStore((s) => s.isConnected);
  const simulatorRunning = useStore((s) => s.simulatorRunning);
  const machines = useStore((s) => s.machines);
  const messages = useStore((s) => s.scenarioMessages);
  const loading = useStore((s) => s.scenarioLoading);

  const [query, setQuery] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const [searchParams] = useSearchParams();

  const machineList = useMemo(() => Object.values(machines), [machines]);
  const onlineCount = useMemo(() => machineList.filter((m) => !m.isStaleData && m.status !== "offline").length, [machineList]);
  const criticalCount = useMemo(() => machineList.filter((m) => m.status === "critical").length, [machineList]);
  const warningCount = useMemo(() => machineList.filter((m) => m.status === "warning").length, [machineList]);
  const suggestions = useMemo(() => buildSuggestions(onlineCount, t), [onlineCount, t]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const handleSend = (text?: string) => {
    const q = (text || query).trim();
    if (!q || !sendMessage || loading) return;
    setQuery("");

    // Prefix with scenario context so the agent knows what's running
    const langInstruction = locale !== "en" ? `[RESPOND IN LANGUAGE: ${locale}]\n` : "";
    const context = onlineCount > 0
      ? `${langInstruction}[SCENARIO MODE — ${onlineCount} machines online, ${criticalCount} critical, ${warningCount} warning. Running machines: ${machineList.filter((m) => !m.isStaleData).map((m) => `${m.name}(${m.status})`).slice(0, 10).join(", ")}${machineList.length > 10 ? "..." : ""}]\n\n${q}`
      : `${langInstruction}${q}`;

    useStore.setState((s) => ({
      scenarioMessages: [...s.scenarioMessages.filter((m) => m.role !== "thinking"), { role: "user" as const, content: q }],
      scenarioLoading: true,
    }));
    sendMessage({ action: "scenario", payload: { query: context } });
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); handleSend(); }
  };

  const hasMessages = messages.length > 0;

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "calc(100vh - 56px)" }}>

      {/* Fleet status bar */}
      <div style={{ padding: "12px 24px", borderBottom: "1px solid var(--color-border-divider-default, rgba(255,255,255,0.08))" }}>
        <div style={{ maxWidth: 800, margin: "0 auto" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 24 }}>
            <Box variant="h3">{onlineCount} {t("scenario.online")}</Box>
            <StatusIndicator type="success">{t("common.operational")}: {onlineCount - criticalCount - warningCount}</StatusIndicator>
            <StatusIndicator type="warning">{t("common.warning")}: {warningCount}</StatusIndicator>
            <StatusIndicator type="error">{t("common.critical")}: {criticalCount}</StatusIndicator>
          </div>
          <div style={{ display: "flex", justifyContent: "center", marginTop: 8 }}>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div style={{ flex: 1, overflowY: "auto", padding: "24px 0" }}>
        <div style={{ maxWidth: 800, margin: "0 auto", padding: "0 24px" }}>

          {!hasMessages && !loading && (
            <div style={{ textAlign: "center", paddingTop: 60 }}>
              <div style={{ fontSize: 32, marginBottom: 8 }}>🎬</div>
              <Box variant="h1">{t("scenario.title")}</Box>
              <Box variant="p" color="text-body-secondary" margin={{ top: "s", bottom: "l" }}>
                {t("scenario.description")}
              </Box>
              {!simulatorRunning && (
                <Container>
                  <StatusIndicator type="warning">
                    {t("scenario.startFirst")}
                  </StatusIndicator>
                </Container>
              )}
            </div>
          )}

          {messages.map((msg, i) => (
            <div key={i} style={{ marginBottom: 24 }}>
              {msg.role === "thinking" ? (
                <>
                  <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 6, color: "rgba(255,153,0,0.9)" }}>{t("scenario.agentName")}</div>
                  <SpaceBetween direction="horizontal" size="xs" alignItems="center">
                    <Spinner size="normal" />
                    <span style={{ fontSize: 14, opacity: 0.5 }}>{msg.content}</span>
                  </SpaceBetween>
                </>
              ) : msg.role === "steps" ? (
                <Steps
                  ariaLabel="Scenario progress"
                  steps={(msg.steps || []).map((step, si) => {
                    const isLast = si === (msg.steps?.length || 0) - 1;
                    const isLatestBlock = i === messages.map((m) => m.role).lastIndexOf("steps");
                    const status = loading && isLast && isLatestBlock ? "loading" : "success";
                    return { header: translateStep(step, locale), status: status as any };
                  })}
                />
              ) : (
                <>
                  <div style={{
                    fontSize: 13, fontWeight: 600, marginBottom: 6,
                    color: msg.role === "user" ? "var(--color-text-body-default, rgba(255,255,255,0.9))" : "rgba(255,153,0,0.9)",
                  }}>
                    {msg.role === "user" ? t("scenario.you") : t("scenario.agentName")}
                  </div>
                  <div style={{ fontSize: 14, lineHeight: 1.7, whiteSpace: "pre-wrap" }}>
                    {msg.content}
                  </div>
                </>
              )}
              {i < messages.length - 1 && msg.role !== "thinking" && (
                <div style={{ borderBottom: "1px solid var(--color-border-divider-default, rgba(255,255,255,0.06))", marginTop: 24 }} />
              )}
            </div>
          ))}

          <div ref={bottomRef} />
        </div>
      </div>

      {/* Input */}
      <div style={{ borderTop: "1px solid var(--color-border-divider-default, rgba(255,255,255,0.08))", padding: "16px 24px 24px" }}>
        <div style={{ maxWidth: 800, margin: "0 auto" }}>
          <div style={{
            display: "flex", gap: 8,
            background: "var(--color-background-input-default, rgba(255,255,255,0.06))",
            border: "1px solid var(--color-border-input-default, rgba(255,255,255,0.15))",
            borderRadius: 12, padding: "8px 12px", alignItems: "flex-end",
          }}>
            <textarea
              ref={inputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={t("scenario.placeholder")}
              disabled={!isConnected || loading || !simulatorRunning}
              rows={1}
              style={{
                flex: 1, background: "transparent", border: "none", outline: "none",
                color: "var(--color-text-body-default, rgba(255,255,255,0.9))", fontSize: 14, lineHeight: 1.5,
                resize: "none", fontFamily: "inherit", padding: "4px 0",
              }}
            />
            <button
              onClick={() => handleSend()}
              disabled={!isConnected || loading || !query.trim() || !simulatorRunning}
              style={{
                background: query.trim() ? "rgba(255,153,0,0.9)" : "rgba(128,128,128,0.2)",
                border: "none", borderRadius: 8, padding: "6px 12px", cursor: query.trim() ? "pointer" : "default",
                color: "white", fontSize: 13, fontWeight: 600, opacity: query.trim() ? 1 : 0.4,
              }}
            >↑</button>
          </div>

          {!hasMessages && simulatorRunning && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 12, justifyContent: "center" }}>
              {suggestions.map((s, i) => (
                <button key={i} onClick={() => handleSend(s)} disabled={!isConnected || loading}
                  style={{
                    background: "var(--color-background-container-content, rgba(255,255,255,0.04))",
                    border: "1px solid var(--color-border-divider-default, rgba(255,255,255,0.1))",
                    borderRadius: 20, padding: "8px 16px",
                    color: "var(--color-text-body-secondary, rgba(255,255,255,0.7))",
                    fontSize: 13, cursor: "pointer", transition: "all 0.15s",
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.borderColor = "rgba(255,153,0,0.4)"; }}
                  onMouseLeave={(e) => { e.currentTarget.style.borderColor = "var(--color-border-divider-default, rgba(255,255,255,0.1))"; }}
                >{s}</button>
              ))}
            </div>
          )}

          <div style={{ textAlign: "center", marginTop: 8 }}>
            <StatusIndicator type={isConnected && simulatorRunning ? "success" : "warning"}>
              <span style={{ fontSize: 11 }}>
                {!isConnected ? t("scenario.disconnected") : !simulatorRunning ? t("scenario.waitingForDemo") : `${t("scenario.connected")} · ${onlineCount} ${t("scenario.machinesLive")}`}
              </span>
            </StatusIndicator>
          </div>
        </div>
      </div>
    </div>
  );
}
