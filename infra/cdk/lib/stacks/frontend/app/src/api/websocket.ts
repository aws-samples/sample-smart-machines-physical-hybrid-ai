import { fetchAuthSession } from "aws-amplify/auth";
import { useEffect, useRef, useState } from "react";
import useWebSocket, { ReadyState } from "react-use-websocket";

const WEBSOCKET_URL = import.meta.env.VITE_WEBSOCKET_URL;

export function useWebSocketApi(options?: {
  onMessage?: (data: any) => void;
}) {
  const [socketUrl, setSocketUrl] = useState<string | null>(null);
  const onMessageRef = useRef(options?.onMessage);

  useEffect(() => { onMessageRef.current = options?.onMessage; }, [options?.onMessage]);

  useEffect(() => {
    (async () => {
      try {
        const session = await fetchAuthSession();
        const token = session.tokens?.idToken?.toString();
        if (token && WEBSOCKET_URL) setSocketUrl(`${WEBSOCKET_URL}?token=${token}`);
      } catch (e) {
        console.error("Failed to get auth token:", e);
      }
    })();
  }, []);

  const { sendJsonMessage, lastJsonMessage, readyState } = useWebSocket(
    socketUrl,
    {
      shouldReconnect: () => true,
      reconnectAttempts: 10,
      reconnectInterval: 3000,
    },
    !!socketUrl,
  );

  useEffect(() => {
    if (lastJsonMessage) {
      setTimeout(() => onMessageRef.current?.(lastJsonMessage), 0);
    }
  }, [lastJsonMessage]);

  return {
    sendMessage: sendJsonMessage,
    isConnected: readyState === ReadyState.OPEN,
    connectionStatus: {
      [ReadyState.CONNECTING]: "Connecting",
      [ReadyState.OPEN]: "Connected",
      [ReadyState.CLOSING]: "Closing",
      [ReadyState.CLOSED]: "Disconnected",
      [ReadyState.UNINSTANTIATED]: "Uninstantiated",
    }[readyState],
  };
}
