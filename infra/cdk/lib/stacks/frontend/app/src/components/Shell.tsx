import { ReactNode, useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import AppLayout from "@cloudscape-design/components/app-layout";
import SideNavigation, { SideNavigationProps } from "@cloudscape-design/components/side-navigation";
import TopNavigation from "@cloudscape-design/components/top-navigation";
import { TopNavigationProps } from "@cloudscape-design/components/top-navigation";
import { applyMode, Mode } from "@cloudscape-design/global-styles";
import { signOut } from "aws-amplify/auth";
import { useI18n } from "../i18n";
import { useSettingsUtility } from "./useSettingsUtility";
import { useStore } from "../store";

applyMode(Mode.Dark);

const EMPTY: any[] = [];
const CHATS_PER_PAGE = 3;

export default function Shell({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useI18n();
  const [navOpen, setNavOpen] = useState(true);
  const settingsUtility = useSettingsUtility();
  const sendMessage = useStore((s) => s.sendMessage);
  const isConnected = useStore((s) => s.isConnected);
  const aiSessions = useStore((s) => s.chatSessions["ai"]) || EMPTY;
  const scenarioSessions = useStore((s) => s.chatSessions["scenario"]) || EMPTY;
  const kbSessions = useStore((s) => s.chatSessions["kb"]) || EMPTY;
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (isConnected && sendMessage) {
      sendMessage({ action: "chat_history", payload: { operation: "list" } });
    }
  }, [isConnected, sendMessage]);

  const chatLinks = (sessions: any[], basePath: string, chatType: string): SideNavigationProps.Item[] => {
    const newChat: SideNavigationProps.Item = { type: "link" as const, text: t("nav.newChat"), href: `${basePath}?new=${chatType}&t=${Date.now()}` };
    const isExpanded = expanded[chatType];
    const visible = isExpanded ? sessions : sessions.slice(0, CHATS_PER_PAGE);
    const items = visible.map((s: any) => {
      const raw = s.title || "Untitled";
      const text = raw.length > 28 ? raw.slice(0, 28) + "..." : raw;
      return { type: "link" as const, text, href: `${basePath}?chat=${encodeURIComponent(s.chatId)}` };
    });
    const result: SideNavigationProps.Item[] = [newChat, ...items];
    if (sessions.length > CHATS_PER_PAGE) {
      result.push({
        type: "link" as const,
        text: isExpanded ? t("nav.showLess") : `${t("nav.showMore")} (${sessions.length - CHATS_PER_PAGE})`,
        href: `#toggle-${chatType}`,
      });
    }
    if (sessions.length > 0) {
      result.push({
        type: "link" as const,
        text: t("nav.clearHistory"),
        href: `#clear-${chatType}`,
      });
    }
    return result;
  };

  const isChatPage = ["/knowledge-base", "/ai-assistant", "/scenario-builder"].some((p) => location.pathname.startsWith(p));

  const navItems: SideNavigationProps.Item[] = [
    { type: "link", text: t("nav.home"), href: "/" },
    { type: "link", text: t("nav.admin"), href: "/admin" },
    { type: "link", text: t("nav.demoSetup"), href: "/demo-setup" },
    { type: "link", text: t("nav.scenarioBuilder"), href: "/scenario-builder" },
    { type: "divider" },
    { type: "section", text: t("nav.fleetOperations"), items: [
      { type: "link", text: t("nav.dashboard"), href: "/dashboard" },
      { type: "link", text: t("nav.machines"), href: "/machines" },
      { type: "link", text: t("nav.analytics"), href: "/analytics" },
      { type: "link", text: t("nav.alerts"), href: "/alerts-agentic" },
      { type: "link", text: t("nav.predictiveML"), href: "/alerts-classical" },
      { type: "link", text: t("nav.ticketing"), href: "/ticketing" },
    ]},
    { type: "section", text: t("nav.aiKnowledge"), items: [
      { type: "link", text: t("nav.aiAssistant"), href: "/ai-assistant" },
      { type: "link", text: t("nav.knowledgeBase"), href: "/knowledge-base" },
    ]},
    { type: "section", text: t("nav.physicalMachines"), items: [
      { type: "link", text: t("nav.excavatorControl"), href: "/digital-twin" },
      { type: "link", text: t("nav.edgeIntelligence"), href: "/edge" },
      { type: "link", text: t("nav.kvs"), href: "/kvs-frontend" },
    ]},
    { type: "divider" },
    { type: "section", text: t("nav.knowMore"), items: [
      { type: "link", text: t("nav.howWeBuiltThis"), href: "/how-we-built-this" },
    ]},
  ];

  const userUtility: TopNavigationProps.Utility = {
    type: "menu-dropdown",
    text: t("nav.user"),
    iconName: "user-profile",
    items: [{ id: "sign-out", text: t("settings.signOut") }],
    onItemClick: ({ detail }) => {
      if (detail.id === "sign-out") signOut();
    },
  };

  const utilities: TopNavigationProps.Utility[] = [
    settingsUtility,
    userUtility,
  ];

  return (
    <>
      <div id="top-nav" style={{ position: "sticky", top: 0, zIndex: 1002 }}>
        <TopNavigation
          identity={{ href: "/", title: t("app.title") }}
          utilities={utilities}
        />
      </div>
      <AppLayout
        navigation={
          <SideNavigation
            activeHref={location.pathname + location.search}
            items={navItems}
            onFollow={(e) => {
              e.preventDefault();
              const href = e.detail.href;
              if (!href) return;
              // Toggle show more/less
              if (href.startsWith("#toggle-")) {
                const type = href.replace("#toggle-", "");
                setExpanded((prev) => ({ ...prev, [type]: !prev[type] }));
                return;
              }
              // Clear history
              if (href.startsWith("#clear-")) {
                const type = href.replace("#clear-", "");
                if (sendMessage) sendMessage({ action: "chat_history", payload: { operation: "delete_all", chatType: type } });
                return;
              }
              // "New Chat" link
              if (href.includes("?new=")) {
                const path = href.split("?")[0];
                const params = new URLSearchParams(href.split("?")[1]);
                const type = params.get("new");
                if (type === "ai") useStore.setState((s) => ({ aiMessages: [], aiLoading: false, currentChatIds: { ...s.currentChatIds, ai: null } }));
                if (type === "scenario") useStore.setState((s) => ({ scenarioMessages: [], scenarioLoading: false, currentChatIds: { ...s.currentChatIds, scenario: null } }));
                if (type === "kb") useStore.setState((s) => ({ kbMessages: [], kbLoading: false, currentChatIds: { ...s.currentChatIds, kb: null } }));
                navigate(path);
                return;
              }
              // Parent expandable-link-group click — also starts new chat
              if (href === "/ai-assistant") useStore.setState((s) => ({ aiMessages: [], aiLoading: false, currentChatIds: { ...s.currentChatIds, ai: null } }));
              if (href === "/scenario-builder") useStore.setState((s) => ({ scenarioMessages: [], scenarioLoading: false, currentChatIds: { ...s.currentChatIds, scenario: null } }));
              if (href === "/knowledge-base") useStore.setState((s) => ({ kbMessages: [], kbLoading: false, currentChatIds: { ...s.currentChatIds, kb: null } }));
              navigate(href);
            }}
          />
        }
        navigationOpen={navOpen}
        onNavigationChange={({ detail }) => setNavOpen(detail.open)}
        toolsHide
        content={children}
      />
    </>
  );
}
