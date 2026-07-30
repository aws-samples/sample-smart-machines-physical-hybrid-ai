import { useState, useRef, useEffect, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { useI18n } from "../i18n";
import { translateStep } from "../utils/translateStep";
import {
  Box,
  Button,
  Container,
  ExpandableSection,
  Header,
  SpaceBetween,
  Spinner,
  StatusIndicator,
  Table,
  FileUpload,
  Select,
  Alert,
  Badge,
} from "@cloudscape-design/components";
import type { SelectProps } from "@cloudscape-design/components";
import { fetchAuthSession } from "aws-amplify/auth";
import { SignatureV4 } from "@smithy/signature-v4";
import { Sha256 } from "@aws-crypto/sha256-js";
import { HttpRequest } from "@smithy/protocol-http";
import { useStore } from "../store";
import { AUTH_DISABLED } from "../auth";

const KB_UPLOAD_API_URL = (import.meta.env.VITE_KB_UPLOAD_API_URL || "").replace(/\/+$/, "");
const AWS_REGION = "us-east-1";

const ALLOWED_EXTENSIONS = [".pdf", ".txt", ".md", ".docx", ".html", ".csv"];
const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50 MB

async function getAwsCredentials() {
  if (!AUTH_DISABLED) {
    try {
      const session = await fetchAuthSession();
      if (session.credentials) return session.credentials;
    } catch { /* fall through */ }
  }
  const ak = import.meta.env.VITE_AWS_ACCESS_KEY_ID;
  const sk = import.meta.env.VITE_AWS_SECRET_ACCESS_KEY;
  const st = import.meta.env.VITE_AWS_SESSION_TOKEN;
  if (ak && sk) return { accessKeyId: ak, secretAccessKey: sk, sessionToken: st };
  throw new Error("No AWS credentials available");
}

async function signedFetch(url: string, init: RequestInit = {}): Promise<Response> {
  const creds = await getAwsCredentials();
  const parsedUrl = new URL(url);
  const method = (init.method ?? "GET").toUpperCase();
  const body = init.body as string | undefined;

  const signer = new SignatureV4({
    service: "lambda", region: AWS_REGION,
    credentials: { accessKeyId: creds.accessKeyId, secretAccessKey: creds.secretAccessKey, sessionToken: creds.sessionToken },
    sha256: Sha256,
  });

  const signed = await signer.sign(new HttpRequest({
    method, protocol: parsedUrl.protocol, hostname: parsedUrl.hostname, path: parsedUrl.pathname,
    query: Object.fromEntries(parsedUrl.searchParams),
    headers: { host: parsedUrl.hostname, ...(body ? { "content-type": "application/json" } : {}) },
    ...(body ? { body } : {}),
  }));

  const headers: Record<string, string> = {};
  for (const [k, v] of Object.entries(signed.headers)) if (k !== "host") headers[k] = String(v);
  return fetch(url, { method, headers, body: signed.body as string | undefined });
}

interface KBDocument {
  key: string;
  filename: string;
  category: string;
  size: number;
  lastModified: string;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function DocumentsUploadSection() {
  const { t } = useI18n();
  const [documents, setDocuments] = useState<KBDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [files, setFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [category, setCategory] = useState<SelectProps.Option>({ label: "General", value: "general" });

  const categoryOptions: SelectProps.Options = [
    { label: "General", value: "general" },
    { label: "Excavator", value: "excavator" },
    { label: "Electric Vehicle", value: "ev" },
    { label: "Truck", value: "truck" },
    { label: "Generator", value: "generator" },
    { label: "Common", value: "common" },
  ];

  const fetchDocuments = useCallback(async () => {
    if (!KB_UPLOAD_API_URL) { setLoading(false); return; }
    try {
      const res = await signedFetch(`${KB_UPLOAD_API_URL}/documents`);
      if (res.ok) {
        const data = await res.json();
        setDocuments(data.documents || []);
      }
    } catch { /* silent */ }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchDocuments(); }, [fetchDocuments]);

  const handleUpload = async () => {
    if (!files.length || !KB_UPLOAD_API_URL) return;
    setUploading(true);
    setError(null);
    setSuccess(null);

    let uploaded = 0;
    for (const file of files) {
      // Validate extension
      const ext = file.name.substring(file.name.lastIndexOf(".")).toLowerCase();
      if (!ALLOWED_EXTENSIONS.includes(ext)) {
        setError(`"${file.name}" has unsupported format. Allowed: ${ALLOWED_EXTENSIONS.join(", ")}`);
        setUploading(false);
        return;
      }
      // Validate size
      if (file.size > MAX_FILE_SIZE) {
        setError(`"${file.name}" exceeds 50 MB limit.`);
        setUploading(false);
        return;
      }

      try {
        // Get presigned URL
        const res = await signedFetch(`${KB_UPLOAD_API_URL}/upload-url`, {
          method: "POST",
          body: JSON.stringify({ filename: file.name, contentType: file.type || "application/octet-stream", category: category.value }),
        });
        if (!res.ok) {
          const err = await res.json();
          setError(err.error || "Failed to get upload URL");
          setUploading(false);
          return;
        }
        const { uploadUrl } = await res.json();

        // Upload directly to S3 via presigned URL
        const uploadRes = await fetch(uploadUrl, {
          method: "PUT",
          headers: { "Content-Type": file.type || "application/octet-stream" },
          body: file,
        });
        if (!uploadRes.ok) {
          setError(`Failed to upload "${file.name}"`);
          setUploading(false);
          return;
        }
        uploaded++;
      } catch (err) {
        setError(`Upload failed: ${err instanceof Error ? err.message : "unknown error"}`);
        setUploading(false);
        return;
      }
    }

    setFiles([]);
    setSuccess(`${uploaded} file(s) uploaded successfully. Click "Sync Knowledge Base" to make them searchable.`);
    setUploading(false);
    fetchDocuments();
  };

  const handleSync = async () => {
    if (!KB_UPLOAD_API_URL) return;
    setSyncing(true);
    setError(null);
    try {
      const res = await signedFetch(`${KB_UPLOAD_API_URL}/sync`, { method: "POST" });
      if (res.ok) {
        setSuccess("Knowledge base sync started. New documents will be searchable in 30-60 seconds.");
      } else {
        const err = await res.json();
        setError(err.error || "Sync failed");
      }
    } catch (err) {
      setError(`Sync failed: ${err instanceof Error ? err.message : "unknown error"}`);
    }
    finally { setSyncing(false); }
  };

  const handleDelete = async (doc: KBDocument) => {
    if (!KB_UPLOAD_API_URL) return;
    try {
      const encodedKey = encodeURIComponent(doc.key);
      const res = await signedFetch(`${KB_UPLOAD_API_URL}/documents/${encodedKey}`, { method: "DELETE" });
      if (res.ok) {
        setDocuments((prev) => prev.filter((d) => d.key !== doc.key));
        setSuccess(`"${doc.filename}" deleted. Sync to update the knowledge base.`);
      }
    } catch { setError("Failed to delete document"); }
  };

  if (!KB_UPLOAD_API_URL) return null;

  return (
    <Container
      header={
        <Header
          variant="h2"
          description="Add equipment manuals, SOPs, and diagnostic guides. Supported: PDF, TXT, MD, DOCX, HTML, CSV (max 50 MB)."
          actions={
            <Button onClick={handleSync} loading={syncing} iconName="refresh">
              Sync
            </Button>
          }
        >
          Knowledge Sources
        </Header>
      }
    >
      <SpaceBetween size="m">
        {error && <Alert type="error" dismissible onDismiss={() => setError(null)}>{error}</Alert>}
        {success && <Alert type="success" dismissible onDismiss={() => setSuccess(null)}>{success}</Alert>}

        <SpaceBetween direction="horizontal" size="s" alignItems="end">
          <div style={{ flex: 1 }}>
            <FileUpload
              value={files}
              onChange={({ detail }) => setFiles(detail.value)}
              multiple
              accept={ALLOWED_EXTENSIONS.join(",")}
              constraintText={`Formats: ${ALLOWED_EXTENSIONS.join(", ")} — Max 50 MB per file`}
              i18nStrings={{
                uploadButtonText: (e) => e ? "Choose files" : "Choose file",
                dropzoneText: (e) => e ? "Drop files to upload" : "Drop file to upload",
                removeFileAriaLabel: (e) => `Remove file ${e + 1}`,
                limitShowFewer: "Show fewer files",
                limitShowMore: "Show more files",
                errorIconAriaLabel: "Error",
              }}
            />
          </div>
          <Select
            selectedOption={category}
            onChange={({ detail }) => setCategory(detail.selectedOption)}
            options={categoryOptions}
          />
          <Button variant="primary" onClick={handleUpload} loading={uploading} disabled={!files.length}>
            Upload
          </Button>
        </SpaceBetween>

        <ExpandableSection headerText={`Current documents (${documents.length})`} defaultExpanded={false}>
          {loading ? (
            <Box variant="p" color="text-body-secondary" textAlign="center">Loading...</Box>
          ) : (
            <Table
              items={documents}
              columnDefinitions={[
                { id: "filename", header: "File", cell: (item) => item.filename },
                { id: "category", header: "Category", cell: (item) => <Badge>{item.category}</Badge>, width: 120 },
                { id: "size", header: "Size", cell: (item) => formatFileSize(item.size), width: 100 },
                { id: "actions", header: "", cell: (item) => (
                  <Button variant="inline-link" onClick={() => handleDelete(item)}>Delete</Button>
                ), width: 80 },
              ]}
              empty={<Box variant="p" color="text-body-secondary" textAlign="center">No documents yet.</Box>}
              variant="embedded"
            />
          )}
        </ExpandableSection>
      </SpaceBetween>
    </Container>
  );
}

const SUGGESTION_KEYS = ["kb.pill1", "kb.pill2", "kb.pill3", "kb.pill4"];

export default function KnowledgeBase() {
  const { locale, t } = useI18n();
  const sendMessage = useStore((s) => s.sendMessage);
  const isConnected = useStore((s) => s.isConnected);
  const kbLoading = useStore((s) => s.kbLoading);
  const kbAnswer = useStore((s) => s.kbAnswer);
  const kbSources = useStore((s) => s.kbSources);
  const kbCitations = useStore((s) => s.kbCitations);
  const kbSessionId = useStore((s) => s.kbSessionId);
  const messages = useStore((s) => s.kbMessages);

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
  }, [messages, kbLoading]);

  const handleSend = (text?: string) => {
    const q = (text || query).trim();
    if (!q || !sendMessage || kbLoading) return;
    setQuery("");
    useStore.setState((s) => ({
      kbMessages: [...s.kbMessages, { role: "user" as const, content: q }],
      kbLoading: true, kbAnswer: null, kbSources: [], kbCitations: [],
    }));
    sendMessage({ action: "knowledge_base", payload: { query: locale !== "en" ? `[RESPOND IN LANGUAGE: ${locale}] ${q}` : q, sessionId: kbSessionId } });
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      handleSend();
    }
  };

  const hasMessages = messages.length > 0;

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "calc(100vh - 56px)", background: "transparent" }}>

      {/* Document library section at top */}
      <div style={{ padding: "16px 24px 0", flexShrink: 0, maxHeight: "40vh", overflowY: "auto" }}>
        <div style={{ maxWidth: 800, margin: "0 auto" }}>
          <DocumentsUploadSection />
        </div>
      </div>

      {/* Messages area */}
      <div style={{ flex: 1, overflowY: "auto", padding: "24px 0" }}>
        <div style={{ maxWidth: 800, margin: "0 auto", padding: "0 24px" }}>

          {/* Empty state */}
          {!hasMessages && !kbLoading && (
            <div style={{ textAlign: "center", paddingTop: 80 }}>
              <div style={{ fontSize: 32, marginBottom: 8 }}>📚</div>
              <Box variant="h1">{t("kb.title")}</Box>
              <Box variant="p" color="text-body-secondary" margin={{ top: "s", bottom: "xl" }}>
                {t("kb.description")}
              </Box>
            </div>
          )}

          {/* Messages */}
          {messages.map((msg, i) => (
            <div key={i} style={{ marginBottom: 24 }}>
              {/* Role label */}
              <div style={{
                fontSize: 13,
                fontWeight: 600,
                marginBottom: 6,
                color: msg.role === "user" ? "rgba(255,255,255,0.9)" : "rgba(83,159,229,0.9)",
              }}>
                {msg.role === "user" ? t("kb.you") : t("kb.agentName")}
              </div>

              {/* Content */}
              <div style={{
                fontSize: 14,
                lineHeight: 1.7,
                whiteSpace: "pre-wrap",
                color: "rgba(255,255,255,0.85)",
              }}>
                {msg.content}
              </div>

              {/* Citations */}
              {msg.citations && msg.citations.length > 0 && (
                <div style={{ marginTop: 12 }}>
                  <ExpandableSection
                    headerText={`${msg.citations.length} ${t("kb.sources")}`}
                    defaultExpanded={false}
                  >
                    <SpaceBetween size="xs">
                      {msg.citations.map((c, j) => (
                        <div key={j} style={{
                          padding: "10px 14px",
                          borderRadius: 8,
                          background: "rgba(255,255,255,0.03)",
                          border: "1px solid rgba(255,255,255,0.08)",
                        }}>
                          <div style={{ fontSize: 12, fontWeight: 600, color: "rgba(83,159,229,0.8)", marginBottom: 4 }}>
                            📄 {c.source}
                          </div>
                          <div style={{ fontSize: 12, color: "rgba(255,255,255,0.5)", lineHeight: 1.5 }}>
                            {c.text}
                          </div>
                        </div>
                      ))}
                    </SpaceBetween>
                  </ExpandableSection>
                </div>
              )}

              {/* Divider between messages */}
              {i < messages.length - 1 && (
                <div style={{ borderBottom: "1px solid rgba(255,255,255,0.06)", marginTop: 24 }} />
              )}
            </div>
          ))}

          {/* Loading */}
          {kbLoading && (
            <div style={{ marginBottom: 24 }}>
              <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 6, color: "rgba(83,159,229,0.9)" }}>
                {t("kb.agentName")}
              </div>
              <SpaceBetween direction="horizontal" size="xs" alignItems="center">
                <Spinner size="normal" />
                <span style={{ fontSize: 14, color: "rgba(255,255,255,0.5)" }}>{translateStep("🔍 Knowledge Agent → Searching equipment documentation", locale)}</span>
              </SpaceBetween>
            </div>
          )}

          <div ref={bottomRef} />
        </div>
      </div>

      {/* Input area — fixed at bottom */}
      <div style={{ borderTop: "1px solid rgba(255,255,255,0.08)", padding: "16px 24px 24px" }}>
        <div style={{ maxWidth: 800, margin: "0 auto" }}>

          {/* Input box */}
          <div style={{
            display: "flex",
            gap: 8,
            background: "rgba(255,255,255,0.06)",
            border: "1px solid rgba(255,255,255,0.15)",
            borderRadius: 12,
            padding: "8px 12px",
            alignItems: "flex-end",
          }}>
            <textarea
              ref={inputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={t("kb.placeholder")}
              disabled={!isConnected || kbLoading}
              rows={1}
              style={{
                flex: 1,
                background: "transparent",
                border: "none",
                outline: "none",
                color: "rgba(255,255,255,0.9)",
                fontSize: 14,
                lineHeight: 1.5,
                resize: "none",
                fontFamily: "inherit",
                padding: "4px 0",
              }}
            />
            <button
              onClick={() => handleSend()}
              disabled={!isConnected || kbLoading || !query.trim()}
              style={{
                background: query.trim() ? "rgba(83,159,229,0.9)" : "rgba(255,255,255,0.1)",
                border: "none",
                borderRadius: 8,
                padding: "6px 12px",
                cursor: query.trim() ? "pointer" : "default",
                color: "white",
                fontSize: 13,
                fontWeight: 600,
                opacity: query.trim() ? 1 : 0.4,
              }}
            >
              ↑
            </button>
          </div>

          {/* Suggestions */}
          {(
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 12, justifyContent: "center" }}>
              {SUGGESTION_KEYS.map((key, i) => (
                <button
                  key={i}
                  onClick={() => handleSend(t(key))}
                  disabled={!isConnected || kbLoading}
                  style={{
                    background: "rgba(255,255,255,0.04)",
                    border: "1px solid rgba(255,255,255,0.1)",
                    borderRadius: 20,
                    padding: "8px 16px",
                    color: "rgba(255,255,255,0.7)",
                    fontSize: 13,
                    cursor: "pointer",
                    transition: "all 0.15s",
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = "rgba(255,255,255,0.08)";
                    e.currentTarget.style.borderColor = "rgba(83,159,229,0.4)";
                    e.currentTarget.style.color = "rgba(255,255,255,0.9)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = "rgba(255,255,255,0.04)";
                    e.currentTarget.style.borderColor = "rgba(255,255,255,0.1)";
                    e.currentTarget.style.color = "rgba(255,255,255,0.7)";
                  }}
                >
                  {t(key)}
                </button>
              ))}
            </div>
          )}

          {/* Connection status */}
          <div style={{ textAlign: "center", marginTop: 8 }}>
            <StatusIndicator type={isConnected ? "success" : "error"}>
              <span style={{ fontSize: 11 }}>{isConnected ? `${t("scenario.connected")} · ${t("kb.title")}` : t("scenario.disconnected")}</span>
            </StatusIndicator>
          </div>
        </div>
      </div>
    </div>
  );
}
