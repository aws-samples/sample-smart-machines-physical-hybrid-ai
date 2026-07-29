import { useState, useRef, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { useI18n } from "../i18n";
import { translateStep } from "../utils/translateStep";
import {
  Box,
  SpaceBetween,
  Spinner,
  StatusIndicator,
  Steps,
} from "@cloudscape-design/components";
import { useStore } from "../store";

const SUGGESTION_KEYS = ["ai.pill1", "ai.pill2", "ai.pill3", "ai.pill4", "ai.pill5"];

export default function AiAssistant() {
  const { locale, t } = useI18n();
  const sendMessage = useStore((s) => s.sendMessage);
  const isConnected = useStore((s) => s.isConnected);
  const messages = useStore((s) => s.aiMessages);
  const loading = useStore((s) => s.aiLoading);

  const [query, setQuery] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const [searchParams] = useSearchParams();

  useEffect(() => {
    const chatId = searchParams.get("chat");
    if (chatId && sendMessage && isConnected) {
      sendMessage({ action: "chat_history", payload: { operation: "load", chatId } });
    }
  }, [searchParams, sendMessage, isConnected]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const handleSend = (text?: string) => {
    const q = (text || query).trim();
    if (!q || !sendMessage || loading) return;
    setQuery("");
    const activeMachines = Object.keys(useStore.getState().machines);
    const langInstruction = locale !== "en" ? `[RESPOND IN LANGUAGE: ${locale}]\n` : "";
    const context = `${langInstruction}[ACTIVE MACHINES: ${activeMachines.join(", ") || "NONE"}]\n\n${q}`;
    useStore.setState((s) => ({
      aiMessages: [...s.aiMessages.filter((m) => m.role !== "thinking"), { role: "user" as const, content: q }],
      aiLoading: true,
    }));
    sendMessage({ action: "assistant", payload: { query: context } });
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); handleSend(); }
  };

  const hasMessages = messages.length > 0;

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "calc(100vh - 56px)" }}>

      {/* Messages */}
      <div style={{ flex: 1, overflowY: "auto", padding: "24px 0" }}>
        <div style={{ maxWidth: 800, margin: "0 auto", padding: "0 24px" }}>

          {!hasMessages && !loading && (
            <div style={{ textAlign: "center", paddingTop: 80 }}>
              <div style={{ fontSize: 32, marginBottom: 8 }}>🤖</div>
              <Box variant="h1">{t("ai.title")}</Box>
              <Box variant="p" color="text-body-secondary" margin={{ top: "s", bottom: "xl" }}>
                {t("ai.description")}
              </Box>
            </div>
          )}

          {messages.map((msg, i) => (
            <div key={i} style={{ marginBottom: 24 }}>
              {msg.role === "thinking" ? (
                <>
                  <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 6, color: "rgba(255,153,0,0.9)" }}>{t("ai.title")}</div>
                  <SpaceBetween direction="horizontal" size="xs" alignItems="center">
                    <Spinner size="normal" />
                    <span style={{ fontSize: 14, color: "rgba(255,255,255,0.5)" }}>{translateStep(msg.content, locale)}</span>
                  </SpaceBetween>
                </>
              ) : msg.role === "steps" ? (
                <Steps
                  ariaLabel="Agent progress"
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
                    color: msg.role === "user" ? "rgba(255,255,255,0.9)" : "rgba(255,153,0,0.9)",
                  }}>
                    {msg.role === "user" ? t("kb.you") : t("ai.title")}
                  </div>
                  <div style={{ fontSize: 14, lineHeight: 1.7, whiteSpace: "pre-wrap", color: "rgba(255,255,255,0.85)" }}>
                    {msg.content}
                  </div>
                </>
              )}
              {i < messages.length - 1 && msg.role !== "thinking" && (
                <div style={{ borderBottom: "1px solid rgba(255,255,255,0.06)", marginTop: 24 }} />
              )}
            </div>
          ))}

          <div ref={bottomRef} />
        </div>
      </div>

      {/* Input */}
      <div style={{ borderTop: "1px solid rgba(255,255,255,0.08)", padding: "16px 24px 24px" }}>
        <div style={{ maxWidth: 800, margin: "0 auto" }}>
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
              placeholder={t("ai.placeholder")}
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

          {(
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 12, justifyContent: "center" }}>
              {SUGGESTION_KEYS.map((key, i) => (
                <button key={i} onClick={() => handleSend(t(key))} disabled={!isConnected || loading}
                  style={{
                    background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)",
                    borderRadius: 20, padding: "8px 16px", color: "rgba(255,255,255,0.7)",
                    fontSize: 13, cursor: "pointer", transition: "all 0.15s",
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(255,255,255,0.08)"; e.currentTarget.style.borderColor = "rgba(255,153,0,0.4)"; e.currentTarget.style.color = "rgba(255,255,255,0.9)"; }}
                  onMouseLeave={(e) => { e.currentTarget.style.background = "rgba(255,255,255,0.04)"; e.currentTarget.style.borderColor = "rgba(255,255,255,0.1)"; e.currentTarget.style.color = "rgba(255,255,255,0.7)"; }}
                >{t(key)}</button>
              ))}
            </div>
          )}

          <div style={{ textAlign: "center", marginTop: 8 }}>
            <StatusIndicator type={isConnected ? "success" : "error"}>
              <span style={{ fontSize: 11 }}>{isConnected ? t("ai.connectedStatus") : t("scenario.disconnected")}</span>
            </StatusIndicator>
          </div>
        </div>
      </div>
    </div>
  );
}
