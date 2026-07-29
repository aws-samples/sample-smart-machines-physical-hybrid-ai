import { useState, useEffect, useMemo, useCallback } from "react";
import {
  Badge,
  Box,
  Button,
  ColumnLayout,
  Container,
  ContentLayout,
  Header,
  Popover,
  SpaceBetween,
  StatusIndicator,
  Table,
} from "@cloudscape-design/components";
import { useI18n } from "../i18n";
import { useStore } from "../store";

function formatElapsed(startDate: string): string {
  const elapsed = Date.now() - new Date(startDate).getTime();
  const h = Math.floor(elapsed / 3600000);
  const m = Math.floor((elapsed % 3600000) / 60000);
  const s = Math.floor((elapsed % 60000) / 1000);
  return h > 0 ? `${h}h ${m}m ${s}s` : m > 0 ? `${m}m ${s}s` : `${s}s`;
}

function formatRemaining(startDate: string, maxHours = 24): string {
  const elapsed = Date.now() - new Date(startDate).getTime();
  const remaining = maxHours * 3600000 - elapsed;
  if (remaining <= 0) return "—";
  const h = Math.floor(remaining / 3600000);
  const m = Math.floor((remaining % 3600000) / 60000);
  return `${h}h ${m}m`;
}

interface MachineStatus {
  type: string;
  running: boolean;
  startDate: string | null;
  executionArn: string | null;
}

const MACHINE_TYPES = [
  { key: "excavator", labelKey: "demoSetup.machineTypes.excavator", units: 20, subsystems: ["engine", "engine-oil", "coolant", "fuel", "hydraulic", "hydraulic-pump", "hydraulic-fluid", "left-track", "right-track"], enabled: true, status: "ready" },
  { key: "ev", labelKey: "demoSetup.machineTypes.ev", units: 100, subsystems: [], enabled: false, status: "wip" },
  { key: "robot-arm", labelKey: "demoSetup.machineTypes.robotArm", units: 10, subsystems: [], enabled: false, status: "wip" },
  { key: "truck", labelKey: "demoSetup.machineTypes.truck", units: 10, subsystems: [], enabled: false, status: "planned" },
  { key: "tankTruck", labelKey: "demoSetup.machineTypes.tankTruck", units: 2, subsystems: [], enabled: false, status: "planned" },
  { key: "generator", labelKey: "demoSetup.machineTypes.generator", units: 3, subsystems: [], enabled: false, status: "planned" },
  { key: "pump", labelKey: "demoSetup.machineTypes.pump", units: 3, subsystems: [], enabled: false, status: "planned" },
  { key: "printer", labelKey: "demoSetup.machineTypes.printer", units: 5, subsystems: [], enabled: false, status: "planned" },
];

export default function Admin() {
  const { t } = useI18n();
  const sendMessage = useStore((s) => s.sendMessage);
  const isConnected = useStore((s) => s.isConnected);
  const setPollingActive = useStore((s) => s.setPollingActive);
  const machinesMap = useStore((s) => s.machines);
  const simStatus = useStore((s) => (s as any)._simulatorStatus) as { running: boolean; totalRunning: number; machines: MachineStatus[] } | undefined;

  const [startingType, setStartingType] = useState<string | null>(null);
  const [stoppingType, setStoppingType] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  const onlineCount = useMemo(() => Object.values(machinesMap).filter((m) => m.status !== "offline" && !m.isStaleData).length, [machinesMap]);

  const checkStatus = useCallback(() => {
    if (sendMessage && isConnected) {
      sendMessage({ action: "reset_simulator", payload: { operation: "status" } });
    }
  }, [sendMessage, isConnected]);

  useEffect(() => { checkStatus(); }, [checkStatus]);
  useEffect(() => {
    if (!isConnected) return;
    const id = setInterval(checkStatus, 30000);
    return () => clearInterval(id);
  }, [isConnected, checkStatus]);

  useEffect(() => {
    const id = setInterval(() => setTick((prev) => prev + 1), 1000);
    return () => clearInterval(id);
  }, []);

  const handleStart = (typeKey: string) => {
    if (!sendMessage) return;
    setStartingType(typeKey);
    const mt = MACHINE_TYPES.find((m) => m.key === typeKey)!;
    const config = { [typeKey]: { enabled: true, units: mt.units, subsystems: mt.subsystems } };
    sendMessage({ action: "reset_simulator", payload: { operation: "start", config, city: "las-vegas" } });
    setPollingActive(true);
    setTimeout(() => { checkStatus(); setStartingType(null); }, 3000);
  };

  const handleStop = (typeKey: string) => {
    if (!sendMessage) return;
    setStoppingType(typeKey);
    sendMessage({ action: "reset_simulator", payload: { operation: "stop" } });
    setTimeout(() => { checkStatus(); setStoppingType(null); }, 3000);
  };

  const handleStopAll = () => {
    if (!sendMessage) return;
    setStoppingType("all");
    sendMessage({ action: "reset_simulator", payload: { operation: "stop" } });
    setPollingActive(false);
    useStore.setState({ machines: {} });
    setTimeout(() => { checkStatus(); setStoppingType(null); }, 3000);
  };

  const runningMachines = simStatus?.machines?.filter((m) => m.running) || [];
  const runningTypes = new Set(runningMachines.map((m) => m.type));
  const totalRunning = simStatus?.totalRunning || 0;
  const isRunning = totalRunning > 0;

  return (
    <ContentLayout header={<Header variant="h1" description={t("admin.description")}>{t("admin.title")}</Header>}>
      <SpaceBetween size="l">

        <Container header={
          <Header variant="h2" actions={<Button iconName="refresh" onClick={checkStatus}>{t("admin.refresh")}</Button>}>
            {t("admin.simulatorStatus")}
          </Header>
        }>
          <ColumnLayout columns={4}>
            <div>
              <Box variant="awsui-key-label">{t("admin.connection")}</Box>
              <SpaceBetween direction="horizontal" size="xs" alignItems="center">
                <StatusIndicator type={isConnected ? "success" : "error"}>{isConnected ? t("admin.connected") : t("admin.disconnected")}</StatusIndicator>
                <Popover
                  content={isConnected ? t("admin.connectionHelpConnected") : t("admin.connectionHelpDisconnected")}
                  dismissButton={false}
                  triggerType="custom"
                >
                  <span style={{ color: "rgba(128,128,128,0.6)", cursor: "help", fontSize: 12 }}>?</span>
                </Popover>
              </SpaceBetween>
            </div>
            <div>
              <Box variant="awsui-key-label">{t("admin.stateMachines")}</Box>
              <StatusIndicator type={isRunning ? "in-progress" : "stopped"}>
                {isRunning ? `${totalRunning} ${t("admin.running_count")}` : t("admin.noneRunning")}
              </StatusIndicator>
            </div>
            <div>
              <Box variant="awsui-key-label">{t("admin.machinesOnline")}</Box>
              <Box variant="h3">{onlineCount}</Box>
            </div>
            <div>
              {isRunning && (
                <Button variant="normal" iconName="close" onClick={handleStopAll} loading={stoppingType === "all"}>{t("admin.stopAll")}</Button>
              )}
            </div>
          </ColumnLayout>
        </Container>

        {runningMachines.length > 0 && (
          <Container header={<Header variant="h2">{t("admin.runningExecutions")}</Header>}>
            <Table
              items={runningMachines}
              variant="embedded"
              columnDefinitions={[
                { id: "type", header: t("admin.type"), cell: (m) => { const mt = MACHINE_TYPES.find((x) => x.key === m.type); return mt ? t(mt.labelKey) : m.type; } },
                { id: "started", header: t("admin.started"), cell: (m) => m.startDate ? new Date(m.startDate).toLocaleTimeString() : "—" },
                { id: "elapsed", header: t("admin.elapsed"), cell: (m) => m.startDate ? formatElapsed(m.startDate) : "—" },
                { id: "remaining", header: t("admin.remaining"), cell: (m) => m.startDate ? formatRemaining(m.startDate) : "—" },
                { id: "status", header: "Status", cell: () => <StatusIndicator type="in-progress">{t("admin.running")}</StatusIndicator> },
              ]}
            />
          </Container>
        )}

        <Container header={<Header variant="h2">{t("admin.machineTypes")}</Header>}>
          <Table
            items={MACHINE_TYPES}
            variant="embedded"
            columnDefinitions={[
              { id: "label", header: t("admin.type"), cell: (mt) => t(mt.labelKey) },
              { id: "units", header: t("admin.units"), cell: (mt) => mt.units || "—" },
              { id: "status", header: "Status", cell: (mt) => (
                runningTypes.has(mt.key)
                  ? <StatusIndicator type="in-progress">{t("admin.running")}</StatusIndicator>
                  : <StatusIndicator type="stopped">{t("admin.stopped")}</StatusIndicator>
              )},
              { id: "action", header: t("admin.action"), cell: (mt) => (
                mt.status === "wip"
                  ? <Badge color="blue">{t("status.wip")}</Badge>
                  : mt.status === "planned"
                    ? <Box color="text-body-secondary">{t("admin.comingSoon")}</Box>
                    : runningTypes.has(mt.key)
                      ? <Button variant="normal" iconName="close" onClick={() => handleStop(mt.key)} loading={stoppingType === mt.key}>{t("admin.stop")}</Button>
                      : <Button variant="primary" onClick={() => handleStart(mt.key)} loading={startingType === mt.key} disabled={!isConnected}>{t("admin.start")}</Button>
              )},
            ]}
          />
        </Container>

      </SpaceBetween>
    </ContentLayout>
  );
}
