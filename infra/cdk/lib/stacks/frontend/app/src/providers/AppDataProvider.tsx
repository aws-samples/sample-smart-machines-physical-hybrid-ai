import { ReactNode, useEffect } from "react";
import { useWebSocketApi } from "../api/websocket";
import { useStore } from "../store";

export function AppDataProvider({ children }: { children: ReactNode }) {
  const handleMessage = useStore((s) => s.handleMessage);
  const setConnection = useStore((s) => s.setConnection);
  const simulatorRunning = useStore((s) => s.simulatorRunning);
  const pollingActive = useStore((s) => s.pollingActive);
  const simulatorConfig = useStore((s) => s.simulatorConfig);
  const demoConfigs = useStore((s) => s.demoConfigs);

  const { sendMessage, isConnected, connectionStatus } = useWebSocketApi({
    onMessage: handleMessage,
  });

  useEffect(() => {
    setConnection(isConnected, connectionStatus, sendMessage);
    // Load user preferences from DynamoDB on connect
    if (isConnected && sendMessage) {
      sendMessage({ action: "machine_data", payload: { operation: "get_preferences" } });
    }
  }, [isConnected, connectionStatus, sendMessage]);

  // Poll machine data every 5s — uses user's DynamoDB preferences
  useEffect(() => {
    if (!isConnected || !sendMessage) return;

    const machineNames: string[] = [];

    // Use per-user demoConfigs from DynamoDB if available
    const configs = Object.keys(demoConfigs).length > 0 ? demoConfigs : null;

    if (configs) {
      for (const [type, typeConfig] of Object.entries(configs) as [string, any][]) {
        if (!typeConfig.enabled) continue;
        const units = typeConfig.units || 0;
        for (let i = 1; i <= units; i++) {
          if (type === "excavator") machineNames.push(`Excavator-${String(i).padStart(3, "0")}`);
          else if (type === "ev") machineNames.push(`EV-${String(i).padStart(3, "0")}`);
          else if (type === "truck") machineNames.push(`Truck-${String(i).padStart(3, "0")}`);
          else if (type === "tankTruck") machineNames.push(`TankTruck-${String(i).padStart(3, "0")}`);
          else if (type === "printer") machineNames.push(`Printer-${String(i).padStart(3, "0")}`);
          else if (type === "generator") machineNames.push(`Generator-${String(i).padStart(3, "0")}`);
          else if (type === "pump") machineNames.push(`Pump-${String(i).padStart(3, "0")}`);
          else if (type === "robot-arm") machineNames.push(`RobotArm-${String(i).padStart(3, "0")}`);
        }
      }
    } else {
      // No user config yet — poll default excavators to detect running demo
      for (let i = 1; i <= 20; i++) machineNames.push(`Excavator-${String(i).padStart(3, "0")}`);
    }

    if (machineNames.length === 0) return;

    const poll = () => {
      for (const name of machineNames) {
        const typeKey = name.startsWith("Excavator") ? "excavator" : name.startsWith("EV-") ? "ev" : name.startsWith("RobotArm") ? "robot-arm" : "unknown";
        const subsystems = configs?.[typeKey]?.enabledSubsystems || null;
        sendMessage({ action: "machine_data", payload: { machineName: name, subsystems } });
      }
    };

    poll();
    const interval = setInterval(poll, 5000);
    return () => clearInterval(interval);
  }, [isConnected, demoConfigs, sendMessage]);

  return <>{children}</>;
}
