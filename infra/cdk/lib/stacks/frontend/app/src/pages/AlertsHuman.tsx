import { useState, useMemo, useEffect } from "react";
import {
  Box,
  Button,
  Cards,
  ColumnLayout,
  Container,
  ContentLayout,
  FormField,
  Header,
  Input,
  Select,
  SpaceBetween,
  StatusIndicator,
  Textarea,
} from "@cloudscape-design/components";
import { useI18n } from "../i18n";
import { useStore } from "../store";
import { translateAlertText } from "../utils/translateAlert";

interface HumanAlert {
  id: string;
  machineName: string;
  severity: string;
  title: string;
  message: string;
  timestamp: string;
  createdBy: string;
}

export default function AlertsHuman() {
  const { t, locale } = useI18n();
  const sendMessage = useStore((s) => s.sendMessage);
  const isConnected = useStore((s) => s.isConnected);
  const machines = useStore((s) => s.machines);
  const globalAlerts = useStore((s) => s.alerts) as any[];

  const alerts = useMemo(() =>
    globalAlerts.filter((a) => a.source === "human").sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()),
    [globalAlerts],
  );
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [severity, setSeverity] = useState<any>({ value: "high", label: "High" });
  const [machine, setMachine] = useState<any>(null);

  // Load alerts on connect
  useEffect(() => {
    if (isConnected && sendMessage) {
      sendMessage({ action: "machine_data", payload: { operation: "get_user_alerts" } });
    }
  }, [isConnected, sendMessage]);

  const machineOptions = useMemo(() =>
    Object.keys(machines).map((name) => ({ value: name, label: name })),
    [machines],
  );

  const handleCreate = () => {
    if (!title.trim() || !machine || !sendMessage) return;
    // Persist to backend
    sendMessage({
      action: "machine_data",
      payload: {
        operation: "create_user_alert",
        alert: { machineName: machine.value, severity: severity.value, title: title.trim(), message: message.trim() },
      },
    });
    setTitle("");
    setMessage("");
  };

  return (
    <ContentLayout header={<Header variant="h1" description={t("alertsHuman.description")}>{t("nav.alertsHuman")}</Header>}>
      <SpaceBetween size="l">

        <Container header={<Header variant="h2">{t("alertsHuman.reportIssue")}</Header>}>
          <SpaceBetween size="m">
            <ColumnLayout columns={3}>
              <FormField label={t("alerts.machine")}>
                <Select
                  selectedOption={machine}
                  onChange={({ detail }) => setMachine(detail.selectedOption)}
                  options={machineOptions}
                  placeholder={t("alertsHuman.selectMachine")}
                />
              </FormField>
              <FormField label={t("alerts.severity")}>
                <Select
                  selectedOption={severity}
                  onChange={({ detail }) => setSeverity(detail.selectedOption)}
                  options={[
                    { value: "critical", label: t("alerts.critical") },
                    { value: "high", label: t("alerts.high") },
                    { value: "anomaly", label: t("alerts.anomaly") },
                  ]}
                />
              </FormField>
              <FormField label={t("alertsHuman.titleLabel")}>
                <Input value={title} onChange={({ detail }) => setTitle(detail.value)} placeholder={t("alertsHuman.titlePlaceholder")} />
              </FormField>
            </ColumnLayout>
            <FormField label={t("alertsHuman.descLabel")}>
              <Textarea value={message} onChange={({ detail }) => setMessage(detail.value)} placeholder={t("alertsHuman.descPlaceholder")} rows={3} />
            </FormField>
            <Button variant="primary" onClick={handleCreate} disabled={!title.trim() || !machine}>{t("alertsHuman.submit")}</Button>
          </SpaceBetween>
        </Container>

        <Container header={<Header variant="h2" counter={`(${alerts.length})`}>{t("alertsHuman.reported")}</Header>}>
          {alerts.length === 0 ? (
            <Box textAlign="center" padding="l" color="text-body-secondary">
              {t("alertsHuman.noAlerts")}
            </Box>
          ) : (
            <Cards
              items={alerts}
              cardDefinition={{
                header: (a) => (
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%" }}>
                    <Box fontWeight="bold">{a.title}</Box>
                    <Button iconName="close" variant="icon" onClick={() => {
                      const alertKey = `__alert__#${a.machineName}#${a.severity}#human`;
                      if (sendMessage) {
                        sendMessage({ action: "machine_data", payload: { operation: "delete_user_alert", alertKey: (a as any).alertKey || alertKey } });
                      }
                      useStore.setState((s) => ({ alerts: s.alerts.filter((al: any) => al.id !== a.id) }));
                    }} ariaLabel="Delete" />
                  </div>
                ),
                sections: [
                  { id: "info", content: (a) => (
                    <SpaceBetween direction="horizontal" size="xs">
                      <StatusIndicator type={a.severity === "critical" ? "error" : a.severity === "high" ? "warning" : "info"}>{a.severity}</StatusIndicator>
                      <Box variant="small">{a.machineName}</Box>
                      <Box variant="small" color="text-body-secondary">{new Date(a.timestamp).toLocaleTimeString()}</Box>
                    </SpaceBetween>
                  )},
                  { id: "message", content: (a) => <Box variant="p" color="text-body-secondary">{a.message}</Box> },
                ],
              }}
            />
          )}
        </Container>

      </SpaceBetween>
    </ContentLayout>
  );
}
