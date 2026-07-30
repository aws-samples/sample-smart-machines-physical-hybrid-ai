import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface Machine {
  id: string;
  name: string;
  type: string;
  machineId?: string;
  status: "operational" | "warning" | "critical" | "offline";
  location: string;
  gpsLocation?: { lat: number; lng: number };
  lastUpdated?: string;
  isStaleData?: boolean;
  dataAgeSeconds?: number;
  metrics?: Record<string, any>;
  previousMetrics?: Record<string, any>;
  previousGpsLocation?: { lat: number; lng: number };
  lastReceivedAt?: number;
}

export interface DemoMachineConfig {
  enabled: boolean;
  units: number;
  enabledSubsystems: string[];
}

export interface HistoryPoint {
  timestamp: number;
  value: number;
}

interface AppState {
  // Connection (not persisted — re-established on load)
  isConnected: boolean;
  connectionStatus: string;
  sendMessage: ((msg: any) => void) | null;
  setConnection: (connected: boolean, status: string, sendFn: ((msg: any) => void) | null) => void;

  // Machines (not persisted — repopulated by polling)
  machines: Record<string, Machine>;
  updateMachine: (machine: Machine) => void;
  getAllMachines: () => Machine[];

  // History (not persisted — built from live data, last 60 points per sensor)
  history: Record<string, HistoryPoint[]>;

  // Simulator (persisted)
  simulatorRunning: boolean;
  simulatorConfig: any | null;
  demoCity: string;
  setSimulatorRunning: (running: boolean) => void;
  setSimulatorConfig: (config: any) => void;
  setDemoCity: (city: string) => void;

  // Demo Setup config (persisted)
  demoConfigs: Record<string, DemoMachineConfig>;
  setDemoConfigs: (configs: Record<string, DemoMachineConfig>) => void;
  updateDemoConfig: (key: string, patch: Partial<DemoMachineConfig>) => void;

  // Knowledge Base
  kbLoading: boolean;
  kbAnswer: string | null;
  kbSources: Array<{ text: string; score: number; source: string; uri: string }>;
  kbCitations: Array<{ text: string; source: string; uri: string }>;
  kbSessionId: string | null;
  kbMessages: Array<{ role: "user" | "assistant"; content: string; sources?: any[]; citations?: any[] }>;

  // AI Assistant
  aiMessages: Array<{ role: "user" | "assistant" | "thinking" | "steps"; content: string; steps?: string[] }>;
  aiLoading: boolean;

  // Scenario Builder
  scenarioMessages: Array<{ role: "user" | "assistant" | "thinking" | "steps"; content: string; steps?: string[] }>;
  scenarioLoading: boolean;

  // Polling (persisted)
  pollingActive: boolean;
  setPollingActive: (active: boolean) => void;

  // Chat history
  chatSessions: Record<string, Array<{ chatId: string; title: string; chatType: string; createdAt: string; messages: any[]; messageCount: number }>>;
  currentChatIds: Record<string, string | null>;

  // Ticketing
  tickets: any[];

  // Alerts
  alerts: any[];

  // WebSocket message handler
  handleMessage: (msg: any) => void;
}

export const useStore = create<AppState>()(
  persist(
    (set, get) => ({
      // Connection
      isConnected: false,
      connectionStatus: "Disconnected",
      sendMessage: null,
      setConnection: (connected, status, sendFn) =>
        set({ isConnected: connected, connectionStatus: status, sendMessage: sendFn }),

      // Machines
      machines: {},
      history: {},
      updateMachine: (machine) => {
        const now = Date.now();
        set((s) => {
          const prev = s.machines[machine.name];
          const gpsChanged = !prev?.gpsLocation || !machine.gpsLocation ||
            prev.gpsLocation.lat !== machine.gpsLocation.lat ||
            prev.gpsLocation.lng !== machine.gpsLocation.lng;

          const newHistory = { ...s.history };
          const m = machine.metrics;
          if (m) {
            const append = (sensor: string, val: number | undefined) => {
              if (val == null) return;
              const key = `${machine.name}:${sensor}`;
              newHistory[key] = [...(newHistory[key] || []), { timestamp: now, value: val }].slice(-60);
            };
            append("Engine/Temperature", m.engine?.temperature);
            append("Engine/RPM", m.engine?.rpm);
            append("Hydraulic/SystemPressure", m.hydraulicSystem?.systemPressure);
            append("Fuel/Level", m.fuel?.level);
            append("Coolant/Temperature", m.coolant?.temperature);
            append("Oil/Temperature", m.engineOil?.temperature);
            append("Pump/Pressure", m.hydraulicPump?.pressure);
            append("Fluid/Temperature", m.hydraulicFluid?.temperature);
            append("Left/Speed", m.leftTrack?.speed);
            append("Right/Speed", m.rightTrack?.speed);
          }
          return {
            machines: {
              ...s.machines,
              [machine.name]: {
                ...machine,
                previousMetrics: prev?.metrics ?? machine.metrics,
                previousGpsLocation: gpsChanged ? (prev?.gpsLocation ?? machine.gpsLocation) : prev?.previousGpsLocation,
                lastReceivedAt: gpsChanged ? now : (prev?.lastReceivedAt ?? now),
              },
            },
            history: newHistory,
          };
        });
      },
      getAllMachines: () => Object.values(get().machines),

      // Simulator
      simulatorRunning: false,
      simulatorConfig: null,
      demoCity: "stockholm",
      setSimulatorRunning: (running) => set({ simulatorRunning: running }),
      setSimulatorConfig: (config) => set({ simulatorConfig: config }),
      setDemoCity: (city) => set({ demoCity: city }),

      // Demo Setup config
      demoConfigs: {},
      setDemoConfigs: (configs) => set({ demoConfigs: configs }),
      updateDemoConfig: (key, patch) =>
        set((s) => ({ demoConfigs: { ...s.demoConfigs, [key]: { ...s.demoConfigs[key], ...patch } } })),

      // Knowledge Base
      kbLoading: false,
      kbAnswer: null,
      kbSources: [],
      kbCitations: [],
      kbSessionId: null,
      kbMessages: [],

      // AI Assistant
      aiMessages: [],
      aiLoading: false,

      // Scenario Builder
      scenarioMessages: [],
      scenarioLoading: false,

      // Polling
      pollingActive: false,
      setPollingActive: (active) => set({ pollingActive: active }),

      // Ticketing
      tickets: [],

      // Alerts
      alerts: [],

      // Chat history
      chatSessions: {},
      currentChatIds: { ai: null, scenario: null, kb: null },

      // Message handler
      handleMessage: (msg) => {
        const { type, payload, data } = msg;
        const messageData = data || payload;

        switch (type) {
          case "machine_update":
            if (messageData?.name) {
              // Skip machines with no real data (stale probe from auto-detect)
              if (messageData.isStaleData && !get().machines[messageData.name]) break;
              get().updateMachine(messageData);
            }
            break;

          case "reset_simulator_response":
            get().setSimulatorRunning(msg.action !== "stop");
            break;

          case "simulator_status":
            set({ _simulatorStatus: messageData, simulatorRunning: messageData?.running || false } as any);
            break;

          case "reset_simulator_error":
            console.error("Simulator error:", messageData?.error || msg.error);
            break;

          case "sitewise_sync_complete":
            console.log("Sync complete:", messageData?.totalAssets, "assets");
            break;

          case "assistant_thinking":
            set((s) => ({
              aiMessages: [...s.aiMessages, { role: "steps" as const, content: "", steps: [messageData?.message || "Thinking..."] }],
            }));
            break;

          case "assistant_step":
            set((s) => {
              const msgs = [...s.aiMessages];
              const last = msgs[msgs.length - 1];
              if (last && last.role === "steps") {
                msgs[msgs.length - 1] = { ...last, steps: [...(last.steps || []), messageData?.message || ""] };
                return { aiMessages: msgs };
              }
              return { aiMessages: [...msgs, { role: "steps" as const, content: "", steps: [messageData?.message || ""] }] };
            });
            break;

          case "assistant_response":
            set((s) => {
              const msgs = [...s.aiMessages, { role: "assistant" as const, content: messageData?.answer || "No response." }];
              const send = get().sendMessage;
              if (send) {
                const title = (msgs.find((m) => m.role === "user")?.content || "Chat").slice(0, 28);
                const chatId = s.currentChatIds.ai || `ai#${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
                if (!s.currentChatIds.ai) set((prev) => ({ currentChatIds: { ...prev.currentChatIds, ai: chatId } }));
                send({ action: "chat_history", payload: { operation: "save", chatType: "ai", chatId, title, messages: msgs } });
              }
              return { aiMessages: msgs, aiLoading: false };
            });
            break;

          case "assistant_error":
            set((s) => ({
              aiMessages: [...s.aiMessages, { role: "assistant" as const, content: `Error: ${messageData?.error || msg.error || "Unknown error"}` }],
              aiLoading: false,
            }));
            break;

          case "scenario_thinking":
            set((s) => ({
              scenarioMessages: [...s.scenarioMessages, { role: "steps" as const, content: "", steps: [messageData?.message || "Building scenario..."] }],
            }));
            break;

          case "scenario_step":
            set((s) => {
              const msgs = [...s.scenarioMessages];
              const last = msgs[msgs.length - 1];
              if (last && last.role === "steps") {
                last.steps = [...(last.steps || []), messageData?.message || ""];
                return { scenarioMessages: msgs };
              }
              return { scenarioMessages: [...msgs, { role: "steps" as const, content: "", steps: [messageData?.message || ""] }] };
            });
            break;

          case "scenario_response":
            set((s) => {
              const msgs = [...s.scenarioMessages, { role: "assistant" as const, content: messageData?.answer || "Done." }];
              const send = get().sendMessage;
              if (send) {
                const title = (msgs.find((m) => m.role === "user")?.content || "Scenario").slice(0, 28);
                const chatId = s.currentChatIds.scenario || `scenario#${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
                if (!s.currentChatIds.scenario) set((prev) => ({ currentChatIds: { ...prev.currentChatIds, scenario: chatId } }));
                send({ action: "chat_history", payload: { operation: "save", chatType: "scenario", chatId, title, messages: msgs } });
              }
              return { scenarioMessages: msgs, scenarioLoading: false };
            });
            break;

          case "scenario_error":
            set((s) => ({
              scenarioMessages: [...s.scenarioMessages, { role: "assistant" as const, content: `Error: ${messageData?.error || msg.error || "Unknown error"}` }],
              scenarioLoading: false,
            }));
            break;

          case "kb_sources":
            set({ kbSources: messageData?.sources || [] });
            break;

          case "kb_answer":
            {
              const answer = messageData?.answer || null;
              const citations = messageData?.citations || [];
              const sessionId = messageData?.sessionId || null;
              set((s) => {
                const msgs = [...s.kbMessages, { role: "assistant" as const, content: answer || "No answer.", citations }];
                const send = get().sendMessage;
                if (send) {
                  const title = (msgs.find((m) => m.role === "user")?.content || "KB Chat").slice(0, 28);
                  const chatId = s.currentChatIds.kb || `kb#${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
                  if (!s.currentChatIds.kb) set((prev) => ({ currentChatIds: { ...prev.currentChatIds, kb: chatId } }));
                  send({ action: "chat_history", payload: { operation: "save", chatType: "kb", chatId, title, messages: msgs } });
                }
                return { kbAnswer: answer, kbCitations: citations, kbSessionId: sessionId, kbLoading: false, kbMessages: msgs };
              });
            }
            break;

          case "kb_error":
            console.error("KB error:", messageData?.error || msg.error);
            set({ kbLoading: false });
            break;

          case "chat_history_list":
            {
              const chats = messageData?.chats || [];
              const grouped: Record<string, any[]> = {};
              for (const c of chats) {
                const t = c.chatType || "unknown";
                if (!grouped[t]) grouped[t] = [];
                grouped[t].push(c);
              }
              set((s) => ({ chatSessions: { ...s.chatSessions, ...grouped } }));
            }
            break;

          case "chat_history_saved":
            if (messageData?.chatId && messageData?.chatType) {
              set((s) => ({ currentChatIds: { ...s.currentChatIds, [messageData.chatType]: messageData.chatId } }));
            }
            if (get().sendMessage) {
              get().sendMessage!({ action: "chat_history", payload: { operation: "list", chatType: messageData?.chatType } });
            }
            break;

          case "chat_history_deleted":
            set((s) => {
              const ct = messageData?.chatType;
              if (ct && ct !== "all") return { chatSessions: { ...s.chatSessions, [ct]: [] } };
              return { chatSessions: {} };
            });
            break;

          case "chat_history_loaded":
            {
              const chat = messageData;
              if (!chat?.messages) break;
              const ct = chat.chatType;
              if (ct === "ai") set({ aiMessages: chat.messages, aiLoading: false });
              else if (ct === "scenario") set({ scenarioMessages: chat.messages, scenarioLoading: false });
              else if (ct === "kb") set({ kbMessages: chat.messages, kbLoading: false });
            }
            break;

          case "ticketing_list":
            set({ tickets: messageData?.tickets || [] });
            break;

          case "ticketing_created":
            set((s) => ({ tickets: [messageData?.ticket, ...s.tickets].filter(Boolean) }));
            break;

          case "ticketing_updated":
            set((s) => ({ tickets: s.tickets.map((t: any) => t.ticketId === messageData?.ticket?.ticketId ? messageData.ticket : t) }));
            break;

          case "alerts_list":
            set({ alerts: messageData?.alerts || [] });
            break;

          case "alert_created":
            if (messageData?.alert) {
              set({ alerts: [messageData.alert, ...get().alerts] });
            }
            break;

          case "alerts_error":
            console.error("Alerts error:", messageData?.message);
            break;

          case "analyze_frame_result":
            set({ _analyzeFrameResult: messageData } as any);
            break;

          case "connect_thinking":
          case "connect_response":
          case "connect_error":
          case "connect_call_status":
          case "connect_call_error":
          case "send_email_status":
          case "send_email_error":
            set({ _connectMsg: { type, data: messageData } } as any);
            break;

          case "voice_step":
          case "voice_response":
          case "voice_error":
            set({ _voiceMsg: { type, data: messageData, ts: Date.now() } } as any);
            break;

          case "thresholds":
          case "thresholds_saved":
            set({ _thresholdsMsg: { type, payload: messageData, ts: Date.now() } } as any);
            break;

          case "user_preferences":
            if (messageData) {
              set({ demoCity: messageData.city || "las-vegas", demoConfigs: messageData.configs || {} });
            }
            break;

          case "preferences_saved":
            break;

          default:
            console.log("WS message:", type, messageData);
        }
      },
    }),
    {
      name: "smart-machines-v3",
      partialize: (state) => ({
        simulatorRunning: state.simulatorRunning,
        simulatorConfig: state.simulatorConfig,
        pollingActive: state.pollingActive,
      }),
    },
  ),
);
