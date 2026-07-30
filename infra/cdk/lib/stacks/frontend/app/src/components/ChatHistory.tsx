import { useEffect } from "react";
import {
  Box,
  Button,
  ExpandableSection,
  SpaceBetween,
} from "@cloudscape-design/components";
import { useStore } from "../store";

interface ChatHistoryProps {
  chatType: "kb" | "ai" | "scenario";
  onLoad: (messages: any[]) => void;
}

const EMPTY: any[] = [];

export default function ChatHistory({ chatType, onLoad }: ChatHistoryProps) {
  const sendMessage = useStore((s) => s.sendMessage);
  const isConnected = useStore((s) => s.isConnected);
  const sessions = useStore((s) => s.chatSessions[chatType]) || EMPTY;

  useEffect(() => {
    if (isConnected && sendMessage) {
      sendMessage({ action: "chat_history", payload: { operation: "list", chatType } });
    }
  }, [isConnected, sendMessage, chatType]);

  const handleDelete = () => {
    if (!sendMessage) return;
    sendMessage({ action: "chat_history", payload: { operation: "delete_all", chatType } });
  };

  const handleLoad = (chat: any) => {
    if (chat.messages) onLoad(chat.messages);
  };

  return (
    <ExpandableSection
      headerText={`Chat history (${sessions.length})`}
      variant="footer"
    >
      <SpaceBetween size="s">
        {sessions.length === 0 ? (
          <Box color="text-body-secondary" fontSize="body-s">No saved chats.</Box>
        ) : (
          <>
            {sessions.map((chat) => (
              <div
                key={chat.chatId}
                onClick={() => handleLoad(chat)}
                style={{
                  padding: "8px 12px",
                  borderRadius: 8,
                  cursor: "pointer",
                  border: "1px solid var(--color-border-divider-default, rgba(255,255,255,0.08))",
                }}
                onMouseEnter={(e) => { e.currentTarget.style.background = "var(--color-background-dropdown-item-hover, rgba(255,255,255,0.04))"; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
              >
                <Box variant="small" fontWeight="bold">{chat.title}</Box>
                <Box variant="small" color="text-body-secondary">
                  {new Date(chat.createdAt).toLocaleString()} · {chat.messageCount} messages
                </Box>
              </div>
            ))}
            <Button variant="normal" iconName="remove" onClick={handleDelete}>
              Delete all chats
            </Button>
          </>
        )}
      </SpaceBetween>
    </ExpandableSection>
  );
}
