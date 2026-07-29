import { useState, useMemo, useRef } from "react";
import {
  Alert,
  Badge,
  Box,
  Button,
  Cards,
  ColumnLayout,
  Container,
  ContentLayout,
  Header,
  LineChart,
  Select,
  SpaceBetween,
  StatusIndicator,
} from "@cloudscape-design/components";
import { useI18n } from "../i18n";
import { useStore } from "../store";
import { useInterpolatedMachines } from "../hooks/useInterpolatedMachines";

const ML_ALGORITHMS = [
  { value: "random-forest", label: "Random Forest", description: "Ensemble of decision trees for classification. Detects anomalies by majority vote across trees trained on normal operating patterns." },
  { value: "xgboost", label: "XGBoost", description: "Gradient boosted trees optimized for structured data. High accuracy for predicting remaining useful life (RUL) and failure probability." },
  { value: "isolation-forest", label: "Isolation Forest", description: "Unsupervised anomaly detection. Isolates outliers by randomly partitioning features — anomalies require fewer splits to isolate." },
  { value: "lstm", label: "LSTM (Deep Learning)", description: "Long Short-Term Memory neural network for time-series forecasting. Learns temporal patterns and predicts future sensor values." },
  { value: "svm", label: "One-Class SVM", description: "Support Vector Machine trained on normal data only. Detects deviations from the learned boundary of normal operation." },
  { value: "autoencoder", label: "Autoencoder", description: "Neural network that learns to compress and reconstruct normal data. High reconstruction error indicates anomalous behavior." },
];

// Simple seeded PRNG (mulberry32) for deterministic "random" values per machine
function seededRandom(seed: number): () => number {
  return () => {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash) + str.charCodeAt(i);
    hash |= 0;
  }
  return hash;
}

function generateAnomalyScores(machines: any[], algorithm: string): { name: string; score: number; alert: boolean }[] {
  return machines.map((m) => {
    const rng = seededRandom(hashString(m.name + algorithm));
    const base = m.status === "critical" ? 0.85 + rng() * 0.15 : m.status === "warning" ? 0.5 + rng() * 0.3 : rng() * 0.25;
    const sensitivity = algorithm === "isolation-forest" ? 1.1 : algorithm === "autoencoder" ? 1.05 : algorithm === "lstm" ? 0.95 : 1.0;
    const score = Math.min(1, base * sensitivity);
    return { name: m.name, score, alert: score > 0.6 };
  });
}

function generateTimeSeries(machineName: string, algorithm: string): { timestamp: Date; actual: number; predicted: number; anomalyScore: number }[] {
  const rng = seededRandom(hashString(machineName + algorithm));
  const now = Date.now();
  const points = [];
  for (let i = 0; i < 60; i++) {
    const t = now - (59 - i) * 5000;
    const base = 82 + Math.sin(i * 0.1) * 3;
    const noise = (rng() - 0.5) * 2;
    const actual = base + noise + (i > 45 ? (i - 45) * 0.8 : 0);
    const predicted = base + Math.sin(i * 0.1) * 3;
    const anomalyScore = Math.abs(actual - predicted) / 10;
    points.push({ timestamp: new Date(t), actual, predicted, anomalyScore: Math.min(1, anomalyScore) });
  }
  return points;
}

export default function AlertsClassical() {
  const { t } = useI18n();
  const machinesMap = useInterpolatedMachines();
  const [selectedAlgorithm, setSelectedAlgorithm] = useState(ML_ALGORITHMS[0]);

  // Snapshot machine names + statuses only when they meaningfully change (not on every interpolation tick)
  const machinesRef = useRef<{ name: string; status: string }[]>([]);
  const machines = useMemo(() => {
    const current = Object.values(machinesMap).filter((m: any) => !m.isStaleData).sort((a: any, b: any) => a.name.localeCompare(b.name));
    // Only update ref if machine list or statuses changed
    const key = current.map((m: any) => `${m.name}:${m.status}`).join(",");
    const prevKey = machinesRef.current.map((m) => `${m.name}:${m.status}`).join(",");
    if (key !== prevKey) {
      machinesRef.current = current.map((m: any) => ({ name: m.name, status: m.status }));
    }
    return machinesRef.current;
  }, [machinesMap]);

  const anomalyScores = useMemo(() => generateAnomalyScores(machines, selectedAlgorithm.value), [machines, selectedAlgorithm]);
  const alerts = useMemo(() => anomalyScores.filter((a) => a.alert), [anomalyScores]);

  const topMachines = useMemo(() => [...anomalyScores].sort((a, b) => b.score - a.score).slice(0, 3), [anomalyScores]);
  const timeSeries = useMemo(() => topMachines.map((m) => ({
    name: m.name,
    data: generateTimeSeries(m.name, selectedAlgorithm.value),
  })), [topMachines, selectedAlgorithm]);

  return (
    <ContentLayout header={
      <Header variant="h1" description="Classical machine learning algorithms for predictive maintenance, deployed on Amazon SageMaker.">
        Predictive ML — Reference Architecture
      </Header>
    }>
      <SpaceBetween size="l">

        <Alert type="info">
          This page is a <strong>reference architecture</strong> — the anomaly scores and charts shown here are simulated to illustrate how classical ML models (Random Forest, XGBoost, LSTM, etc.) could be deployed on Amazon SageMaker for predictive maintenance. No real SageMaker endpoint is connected. In a production implementation, a trained model would score live telemetry data and generate alerts automatically.
        </Alert>

        {/* Algorithm Selector */}
        <Container header={<Header variant="h2">ML Algorithm</Header>}>
          <SpaceBetween size="m">
            <Select
              selectedOption={selectedAlgorithm}
              onChange={({ detail }) => setSelectedAlgorithm(detail.selectedOption as any)}
              options={ML_ALGORITHMS}
            />
            <Box variant="p" color="text-body-secondary">{selectedAlgorithm.description}</Box>
          </SpaceBetween>
        </Container>

        {/* Amazon SageMaker Architecture */}
        <Container header={<Header variant="h2">How it works — Amazon SageMaker</Header>}>
          <SpaceBetween size="s">
            <Box variant="p">
              The classical ML pipeline runs on Amazon SageMaker with the following architecture:
            </Box>
            <ColumnLayout columns={4}>
              <div style={{ textAlign: "center", padding: 12, background: "rgba(255,153,0,0.05)", borderRadius: 8, border: "1px solid rgba(255,153,0,0.2)" }}>
                <Box variant="h4">1. Data Ingestion</Box>
                <Box variant="small" color="text-body-secondary">IoT SiteWise → S3 Data Lake. Historical telemetry stored in Parquet format.</Box>
              </div>
              <div style={{ textAlign: "center", padding: 12, background: "rgba(9,114,211,0.05)", borderRadius: 8, border: "1px solid rgba(9,114,211,0.2)" }}>
                <Box variant="h4">2. Training</Box>
                <Box variant="small" color="text-body-secondary">SageMaker Training Job. {selectedAlgorithm.label} trained on 30 days of normal operation data.</Box>
              </div>
              <div style={{ textAlign: "center", padding: 12, background: "rgba(46,160,67,0.05)", borderRadius: 8, border: "1px solid rgba(46,160,67,0.2)" }}>
                <Box variant="h4">3. Inference</Box>
                <Box variant="small" color="text-body-secondary">SageMaker Endpoint (real-time). Scores each telemetry reading every 5 seconds.</Box>
              </div>
              <div style={{ textAlign: "center", padding: 12, background: "rgba(209,50,18,0.05)", borderRadius: 8, border: "1px solid rgba(209,50,18,0.2)" }}>
                <Box variant="h4">4. Alerting</Box>
                <Box variant="small" color="text-body-secondary">Anomaly score &gt; 0.6 triggers alert. No reasoning — just statistical deviation.</Box>
              </div>
            </ColumnLayout>
            <Box variant="small" color="text-body-secondary">
              Limitation: Classical ML detects THAT something is wrong, but cannot explain WHY or recommend specific actions. That's where Agentic PM adds value.
            </Box>
          </SpaceBetween>
        </Container>

        {/* Anomaly Scores Heatmap */}
        <Container header={<Header variant="h2">Fleet Anomaly Scores — {selectedAlgorithm.label}</Header>}>
          {machines.length === 0 ? (
            <Box textAlign="center" padding="l" color="text-body-secondary">Start the simulator to see ML analysis.</Box>
          ) : (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {anomalyScores.map((m) => {
                const color = m.score > 0.8 ? "#d13212" : m.score > 0.6 ? "#d4a017" : "#2ea043";
                return (
                  <div key={m.name} style={{
                    width: 64, height: 52, borderRadius: 6,
                    background: color + "20", border: `2px solid ${color}`,
                    display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 2,
                  }}>
                    <span style={{ fontSize: 10, fontWeight: 600 }}>{m.name.replace("Excavator-", "E")}</span>
                    <span style={{ fontSize: 11, fontWeight: 700, color }}>{(m.score * 100).toFixed(0)}%</span>
                  </div>
                );
              })}
            </div>
          )}
        </Container>

        {/* Time Series Analysis */}
        {timeSeries.length > 0 && (
          <ColumnLayout columns={timeSeries.length}>
            {timeSeries.map((ts) => (
              <Container key={ts.name} header={<Header variant="h2">{ts.name.replace("Excavator-", "E")} — Predicted vs Actual</Header>}>
                <LineChart
                  series={[
                    { title: "Actual", type: "line", data: ts.data.map((d) => ({ x: d.timestamp, y: d.actual })), color: "#d13212" },
                    { title: "Predicted", type: "line", data: ts.data.map((d) => ({ x: d.timestamp, y: d.predicted })), color: "#0972d3" },
                  ]}
                  xScaleType="time"
                  height={180}
                  hideFilter
                  yTitle="Engine Temp (°C)"
                  empty={<Box>No data</Box>}
                />
                <Box variant="small" color="text-body-secondary" margin={{ top: "xs" }}>
                  Red = actual reading. Blue = model prediction. Divergence indicates anomaly.
                </Box>
              </Container>
            ))}
          </ColumnLayout>
        )}

        {/* Generated Alerts */}
        <Container header={<Header variant="h2" counter={`(${alerts.length})`}>ML-Generated Alerts</Header>}>
          {alerts.length === 0 ? (
            <Box textAlign="center" padding="l" color="text-body-secondary">No anomalies detected by {selectedAlgorithm.label}.</Box>
          ) : (
            <Cards
              items={alerts}
              cardDefinition={{
                header: (a) => <Box fontWeight="bold">{a.name}: Anomaly Detected</Box>,
                sections: [
                  { id: "info", content: (a) => (
                    <SpaceBetween direction="horizontal" size="xs">
                      <Badge color={a.score > 0.8 ? "red" : "blue"}>{a.score > 0.8 ? "Critical" : "Warning"}</Badge>
                      <Box variant="small">Score: {(a.score * 100).toFixed(1)}%</Box>
                      <Box variant="small" color="text-body-secondary">Algorithm: {selectedAlgorithm.label}</Box>
                    </SpaceBetween>
                  )},
                  { id: "message", content: (a) => (
                    <Box variant="p" color="text-body-secondary">
                      Statistical deviation detected. Anomaly score {(a.score * 100).toFixed(1)}% exceeds threshold (60%). No root cause analysis available — use Agentic PM for diagnosis.
                    </Box>
                  )},
                ],
              }}
            />
          )}
        </Container>

      </SpaceBetween>
    </ContentLayout>
  );
}
