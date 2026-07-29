import { useMemo, useState, useEffect, useRef } from "react";
import {
  Box,
  Button,
  ColumnLayout,
  Container,
  ContentLayout,
  Header,
  LineChart,
  Modal,
  SpaceBetween,
  Spinner,
  StatusIndicator,
  Steps,
} from "@cloudscape-design/components";
import { useI18n } from "../i18n";
import { useStore } from "../store";
import { useInterpolatedMachines } from "../hooks/useInterpolatedMachines";

const SENSOR_KEYS = [
  { value: "Engine/Temperature", labelKey: "sensors.engineTemp" },
  { value: "Engine/RPM", labelKey: "sensors.engineRpm" },
  { value: "Hydraulic/SystemPressure", labelKey: "sensors.hydraulicPressure" },
  { value: "Fuel/Level", labelKey: "sensors.fuelLevel" },
  { value: "Coolant/Temperature", labelKey: "sensors.coolantTemp" },
  { value: "Oil/Temperature", labelKey: "sensors.oilTemp" },
  { value: "Pump/Pressure", labelKey: "sensors.pumpPressure" },
  { value: "Fluid/Temperature", labelKey: "sensors.fluidTemp" },
  { value: "Left/Speed", labelKey: "sensors.leftTrackSpeed" },
  { value: "Right/Speed", labelKey: "sensors.rightTrackSpeed" },
];

const DASHBOARD_URL = "https://us-east-1.console.aws.amazon.com/cloudwatch/home?region=us-east-1#dashboards/dashboard/smart-mach-v3-fleet-analytics";

function statusColor(status: string): string {
  switch (status) {
    case "operational": return "#2ea043";
    case "warning": return "#d4a017";
    case "critical": return "#d13212";
    default: return "#687078";
  }
}

export default function Analytics() {
  const { t, locale } = useI18n();
  const machinesMap = useInterpolatedMachines();
  const history = useStore((s) => s.history);
  const simulatorRunning = useStore((s) => s.simulatorRunning);
  const demoCity = useStore((s) => s.demoCity);
  const [highlighted, setHighlighted] = useState<Set<string>>(new Set());
  const [dragging, setDragging] = useState(false);
  const [timezone, setTimezone] = useState(() => {
    const cityTz: Record<string, string> = {
      tokyo: "Asia/Tokyo", stockholm: "Europe/Stockholm", hannover: "Europe/Berlin",
      madrid: "Europe/Madrid", london: "Europe/London", amsterdam: "Europe/Amsterdam",
      milano: "Europe/Rome", dubai: "Asia/Dubai", sydney: "Australia/Sydney", "las-vegas": "America/Los_Angeles",
    };
    return cityTz[demoCity] || "Asia/Tokyo";
  });
  const [analysisVisible, setAnalysisVisible] = useState(false);
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [analysisResult, setAnalysisResult] = useState("");
  const [analysisSteps, setAnalysisSteps] = useState<string[]>([]);
  const [analysisTitle, setAnalysisTitle] = useState("");
  const sendMessage = useStore((s) => s.sendMessage);
  const aiMessages = useStore((s) => s.aiMessages);
  const aiLoading = useStore((s) => s.aiLoading);
  const prevAiLenRef = useRef(0);

  // Watch for AI response when analysis is loading
  useEffect(() => {
    if (!analysisLoading) { prevAiLenRef.current = aiMessages.length; return; }
    const newMsgs = aiMessages.slice(prevAiLenRef.current);
    // Collect steps
    const steps: string[] = [];
    for (const msg of newMsgs) {
      if (msg.role === "steps" && msg.steps) steps.push(...msg.steps);
    }
    if (steps.length > 0) setAnalysisSteps((prev) => [...prev, ...steps.filter((s) => !prev.includes(s))]);
    // Check for final response
    const lastAssistant = [...newMsgs].reverse().find((m) => m.role === "assistant");
    if (lastAssistant) {
      setAnalysisResult(lastAssistant.content);
      setAnalysisLoading(false);
    }
    if (!aiLoading && analysisLoading && newMsgs.length > 0) setAnalysisLoading(false);
  }, [aiMessages, aiLoading, analysisLoading]);

  const analyzeMachine = (machineName: string) => {
    if (!sendMessage) return;
    setAnalysisTitle(`AI Analysis: ${machineName}`);
    setAnalysisResult("");
    setAnalysisSteps([]);
    setAnalysisLoading(true);
    setAnalysisVisible(true);
    prevAiLenRef.current = aiMessages.length;
    const machineData = machinesMap[machineName];
    const metrics = machineData ? JSON.stringify(machineData.metrics, null, 2) : "No data";
    const prompt = `[ACTIVE MACHINES: ${machineName}]\n\nAnalyze ${machineName} in detail. Here is the current telemetry:\n${metrics}\n\nProvide: 1) Current health assessment 2) Any concerning trends 3) Predictive insights 4) Recommended actions. Be concise.`;
    useStore.setState((s) => ({ aiMessages: [...s.aiMessages, { role: "user" as const, content: `Analyze ${machineName}` }], aiLoading: true }));
    sendMessage({ action: "assistant", payload: { query: prompt } });
  };

  const analyzeSensor = (sensorLabel: string, sensorValue: string) => {
    if (!sendMessage) return;
    setAnalysisTitle(`AI Analysis: ${sensorLabel} (All Machines)`);
    setAnalysisResult("");
    setAnalysisSteps([]);
    setAnalysisLoading(true);
    setAnalysisVisible(true);
    prevAiLenRef.current = aiMessages.length;
    const readings = machines.map((m) => {
      const pts = history[`${m.name}:${sensorValue}`] || [];
      const latest = pts[pts.length - 1];
      return latest ? `${m.name}: ${latest.value.toFixed(1)}` : null;
    }).filter(Boolean).join(", ");
    const prompt = `[ACTIVE MACHINES: ${machines.map((m) => m.name).join(", ")}]\n\nAnalyze the ${sensorLabel} readings across the fleet:\n${readings}\n\nProvide: 1) Fleet-wide assessment 2) Outliers or anomalies 3) Machines at risk 4) Recommended actions. Be concise.`;
    useStore.setState((s) => ({ aiMessages: [...s.aiMessages, { role: "user" as const, content: `Analyze ${sensorLabel} fleet-wide` }], aiLoading: true }));
    sendMessage({ action: "assistant", payload: { query: prompt } });
  };

  const SENSORS = useMemo(() => SENSOR_KEYS.map((s) => ({ value: s.value, label: t(s.labelKey) })), [t]);

  const machines = useMemo(() =>
    Object.values(machinesMap).sort((a, b) => a.name.localeCompare(b.name)),
    [machinesMap],
  );

  const toggleHighlight = (name: string) => {
    setHighlighted((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  };

  const hasFilter = highlighted.size > 0;

  const buildSeries = (sensor: typeof SENSORS[0]) =>
    machines.map((m) => {
      const pts = history[`${m.name}:${sensor.value}`] || [];
      const isHighlighted = !hasFilter || highlighted.has(m.name);
      return {
        title: m.name.replace("Excavator-", "E"),
        type: "line" as const,
        data: pts.map((p) => ({ x: new Date(p.timestamp), y: p.value })),
        color: isHighlighted ? undefined : "rgba(128,128,128,0.15)",
      };
    }).filter((s) => s.data.length > 0);

  const xDomain = useMemo((): [Date, Date] | undefined => {
    const allKeys = Object.keys(history);
    if (allKeys.length === 0) return undefined;
    const firstPts = history[allKeys[0]] || [];
    if (firstPts.length === 0) return undefined;
    return [new Date(firstPts[0].timestamp), new Date()];
  }, [history]);

  const heatmap = useMemo(() =>
    machines.map((m) => ({
      name: m.name,
      shortName: m.name.replace("Excavator-", "E"),
      status: (m.isStaleData ? "offline" : m.status) as string,
    })),
    [machines],
  );

  if (machines.length === 0) {
    return (
      <ContentLayout header={<Header variant="h1">{t("nav.analytics")}</Header>}>
        <Container>
          <Box textAlign="center" padding="l">
            <Box variant="h4">{t("analytics.noData")}</Box>
            <Box variant="p" color="text-body-secondary">
              {simulatorRunning ? t("analytics.waitingForData") : t("analytics.goToDemoSetup")}
            </Box>
          </Box>
        </Container>
      </ContentLayout>
    );
  }

  return (
    <ContentLayout header={
      <Header variant="h1" actions={
        <SpaceBetween direction="horizontal" size="xs">
          <select
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
            style={{ padding: "6px 10px", borderRadius: 8, border: "1px solid rgba(255,255,255,0.2)", background: "rgba(255,255,255,0.06)", color: "inherit", fontSize: 13 }}
          >
            <option value="Asia/Tokyo">{t("city.tokyo")} (JST)</option>
            <option value="Europe/Stockholm">{t("city.stockholm")} (CET)</option>
            <option value="Europe/Berlin">{t("city.hannover")} (CET)</option>
            <option value="Europe/Madrid">{t("city.madrid")} (CET)</option>
            <option value="Europe/London">{t("city.london")} (GMT)</option>
            <option value="Europe/Amsterdam">{t("city.amsterdam")} (CET)</option>
            <option value="Europe/Rome">{t("city.milano")} (CET)</option>
            <option value="Asia/Dubai">{t("city.dubai")} (GST)</option>
            <option value="Australia/Sydney">{t("city.sydney")} (AEST)</option>
            <option value="America/Los_Angeles">{t("city.las-vegas")} (PST)</option>
          </select>
          {hasFilter && <Button variant="normal" onClick={() => setHighlighted(new Set())}>{t("analytics.clearFilter")}</Button>}
          <Button variant="normal" iconName="external" href={DASHBOARD_URL} target="_blank">
            {t("analytics.openCloudWatch")}
          </Button>
        </SpaceBetween>
      }>
        {t("nav.analytics")}
      </Header>
    }>
      <SpaceBetween size="l">

        {/* Fleet Status Heatmap — clickable */}
        <Container header={<Header variant="h2" actions={
          hasFilter ? <Button variant="inline-link" onClick={() => {
            const names = [...highlighted];
            if (names.length === 1) { analyzeMachine(names[0]); }
            else {
              setAnalysisTitle(`AI Analysis: ${names.length} machines`);
              setAnalysisResult("");
              setAnalysisSteps([]);
              setAnalysisLoading(true);
              setAnalysisVisible(true);
              prevAiLenRef.current = aiMessages.length;
              const readings = names.map((n) => { const m = machinesMap[n]; return m ? `${n} (${m.status}): Engine ${m.metrics?.engine?.temperature?.toFixed(1) || "?"}°C, Oil ${m.metrics?.engineOil?.pressure?.toFixed(0) || "?"} PSI` : n; }).join("\n");
              const prompt = `[ACTIVE MACHINES: ${names.join(", ")}]\n\nAnalyze these ${names.length} machines:\n${readings}\n\nProvide: 1) Fleet health summary 2) Which machines need attention 3) Correlations or patterns 4) Recommended actions. Be concise.`;
              useStore.setState((s) => ({ aiMessages: [...s.aiMessages, { role: "user" as const, content: `Analyze ${names.length} selected machines` }], aiLoading: true }));
              if (sendMessage) sendMessage({ action: "assistant", payload: { query: prompt } });
            }
          }}>Analyze ({highlighted.size})</Button> : undefined
        }>{t("analytics.fleetStatus")} {hasFilter && <Box variant="small" display="inline" color="text-body-secondary">({highlighted.size} {t("analytics.selected")})</Box>}</Header>}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, userSelect: "none" }} onMouseLeave={() => setDragging(false)} onMouseUp={() => setDragging(false)}>
            {heatmap.map((m) => {
              const isSelected = highlighted.has(m.name);
              const dimmed = hasFilter && !isSelected;
              return (
                <div
                  key={m.name}
                  onMouseDown={(e) => { if (e.button === 0) { e.preventDefault(); setDragging(true); toggleHighlight(m.name); } }}
                  onMouseEnter={() => { if (dragging) setHighlighted((prev) => new Set([...prev, m.name])); }}
                  style={{
                    width: 56, height: 48, borderRadius: 6,
                    background: dimmed ? "rgba(128,128,128,0.05)" : statusColor(m.status) + "20",
                    border: `2px solid ${dimmed ? "rgba(128,128,128,0.2)" : statusColor(m.status)}`,
                    display: "flex", flexDirection: "column",
                    alignItems: "center", justifyContent: "center",
                    gap: 2, cursor: "pointer", transition: "all 0.15s",
                    opacity: dimmed ? 0.4 : 1,
                    boxShadow: isSelected ? `0 0 8px ${statusColor(m.status)}60` : "none",
                  }}
                >
                  <span style={{ fontSize: 11, fontWeight: 600 }}>{m.shortName}</span>
                  <span style={{ fontSize: 8, color: dimmed ? "#687078" : statusColor(m.status) }}>{t(`dashboard.${m.status === "operational" ? "operational" : m.status === "warning" ? "warning" : m.status === "critical" ? "critical" : "offline"}`)}</span>
                </div>
              );
            })}
          </div>
        </Container>

        {/* Charts for all sensors with data */}
        <ColumnLayout columns={2}>
          {SENSORS.map((sensor) => {
            const series = buildSeries(sensor);
            if (series.length === 0) return null;
            // If filter active, only show highlighted series prominently
            const filteredSeries = hasFilter
              ? series.map((s) => {
                  const machineName = "Excavator-" + s.title.replace("E", "");
                  const isH = highlighted.has(machineName);
                  return { ...s, color: isH ? undefined : "rgba(128,128,128,0.12)" };
                })
              : series;
            return (
              <Container key={sensor.value} header={
                <Header variant="h2" actions={<Button variant="inline-link" onClick={() => analyzeSensor(sensor.label, sensor.value)}>{t("analytics.analyze")}</Button>}>
                  {sensor.label}
                </Header>
              }>
                <LineChart
                  series={filteredSeries}
                  xDomain={xDomain}
                  yTitle={sensor.label}
                  xScaleType="time"
                  height={200}
                  hideFilter
                  i18nStrings={{
                    xTickFormatter: (d: Date) => d.toLocaleTimeString(locale === "ja" ? "ja-JP" : locale === "es" ? "es-ES" : locale === "de" ? "de-DE" : locale === "fr" ? "fr-FR" : locale === "ko" ? "ko-KR" : locale === "it" ? "it-IT" : locale === "sv" ? "sv-SE" : locale === "nl" ? "nl-NL" : "en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: timezone }),
                    yTickFormatter: (v: number) => v.toLocaleString(locale === "ja" ? "ja-JP" : locale),
                  }}
                  empty={<Box textAlign="center">{t("analytics.collectingData")}</Box>}
                  noMatch={<Box textAlign="center">{t("analytics.noData")}</Box>}
                />
              </Container>
            );
          })}
        </ColumnLayout>

        {/* AWS info */}
        <Container>
          <SpaceBetween direction="horizontal" size="m" alignItems="center">
            <StatusIndicator type={simulatorRunning ? "success" : "stopped"}>
              {simulatorRunning ? t("analytics.liveDataFlowing") : t("analytics.simulatorStopped")}
            </StatusIndicator>
            <Box variant="small" color="text-body-secondary">
              {t("analytics.cloudwatchInfo")}
            </Box>
          </SpaceBetween>
        </Container>

      </SpaceBetween>

      <Modal
        visible={analysisVisible}
        onDismiss={() => setAnalysisVisible(false)}
        header={analysisTitle}
        size="large"
        footer={<Box float="right"><Button variant="primary" onClick={() => setAnalysisVisible(false)}>{t("common.close")}</Button></Box>}
      >
        <SpaceBetween size="m">
          {analysisSteps.length > 0 && (
            <Steps
              ariaLabel="Agent progress"
              steps={analysisSteps.map((step, i) => ({
                header: step,
                status: (analysisLoading && i === analysisSteps.length - 1 ? "loading" : "success") as any,
              }))}
            />
          )}
          {analysisLoading && analysisSteps.length === 0 && (
            <SpaceBetween direction="horizontal" size="xs" alignItems="center">
              <Spinner size="normal" />
              <Box>{t("dashboard.analyzing")}</Box>
            </SpaceBetween>
          )}
          {analysisResult && (
            <div style={{ whiteSpace: "pre-wrap", lineHeight: 1.7, fontSize: 14 }}>{analysisResult}</div>
          )}
        </SpaceBetween>
      </Modal>
    </ContentLayout>
  );
}
