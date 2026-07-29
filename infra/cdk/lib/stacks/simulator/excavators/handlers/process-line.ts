import { S3Client, GetObjectCommand } from "@aws-sdk/client-s3";
import {
  IoTSiteWiseClient,
  BatchPutAssetPropertyValueCommand,
  PutAssetPropertyValueEntry,
} from "@aws-sdk/client-iotsitewise";
import {
  CloudWatchClient,
  PutMetricDataCommand,
  MetricDatum,
} from "@aws-sdk/client-cloudwatch";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, PutCommand } from "@aws-sdk/lib-dynamodb";

const s3 = new S3Client({});
const sitewise = new IoTSiteWiseClient({});
const cloudwatch = new CloudWatchClient({});
const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const ALIAS_PREFIX = process.env.ALIAS_PREFIX || "v3";
const CW_NAMESPACE = process.env.CW_NAMESPACE || "SmartMachines/V3";
const ALERTS_TABLE = process.env.ALERTS_TABLE_NAME || "";

const OVERRIDES_KEY = "overrides.json";
const THRESHOLDS_KEY = "alert-thresholds.json";

interface ThresholdDef { field: string[]; label: string; unit: string; warnAbove?: number; critAbove?: number; warnBelow?: number; critBelow?: number; }

const DEFAULT_THRESHOLDS: ThresholdDef[] = [
  { field: ["engine", "temperature"], label: "Engine Temperature", unit: "°C", warnAbove: 95, critAbove: 105 },
  { field: ["engine", "rpm"], label: "Engine RPM", unit: "rpm", warnAbove: 2400, critAbove: 2800 },
  { field: ["engineOil", "temperature"], label: "Oil Temperature", unit: "°C", warnAbove: 120, critAbove: 135 },
  { field: ["engineOil", "pressure"], label: "Oil Pressure", unit: "PSI", warnBelow: 22, critBelow: 15 },
  { field: ["coolant", "temperature"], label: "Coolant Temperature", unit: "°C", warnAbove: 95, critAbove: 105 },
  { field: ["coolant", "level"], label: "Coolant Level", unit: "%", warnBelow: 30, critBelow: 15 },
  { field: ["fuel", "level"], label: "Fuel Level", unit: "%", warnBelow: 15, critBelow: 5 },
  { field: ["hydraulic", "systemPressure"], label: "Hydraulic Pressure", unit: "PSI", warnBelow: 1800, critBelow: 1200 },
  { field: ["hydraulicFluid", "temperature"], label: "Hydraulic Fluid Temp", unit: "°C", warnAbove: 80, critAbove: 95 },
  { field: ["hydraulicFluid", "level"], label: "Hydraulic Fluid Level", unit: "%", warnBelow: 30, critBelow: 15 },
];

async function readThresholds(bucket: string): Promise<ThresholdDef[]> {
  try {
    const res = await s3.send(new GetObjectCommand({ Bucket: bucket, Key: THRESHOLDS_KEY }));
    const body = await res.Body?.transformToString();
    if (!body) return DEFAULT_THRESHOLDS;
    const custom = JSON.parse(body).thresholds;
    return custom?.length > 0 ? custom : DEFAULT_THRESHOLDS;
  } catch {
    return DEFAULT_THRESHOLDS;
  }
}

interface Override {
  machines: string[];
  property: string;
  mode: string;
  target: number;
  startValue: number | null;
  durationSeconds: number;
  startedAt: number;
}

// Property name → JSONL field path
const OVERRIDE_FIELD_MAP: Record<string, string[]> = {
  "engine.temperature": ["engine", "temperature"],
  "engine.rpm": ["engine", "rpm"],
  "engine.alarm": ["engine", "highTemperatureAlarm"],
  "oil.temperature": ["engineOil", "temperature"],
  "oil.pressure": ["engineOil", "pressure"],
  "oil.level": ["engineOil", "level"],
  "coolant.temperature": ["coolant", "temperature"],
  "coolant.level": ["coolant", "level"],
  "coolant.alarm": ["coolant", "highTemperatureAlarm"],
  "coolant.lowLevelAlarm": ["coolant", "lowLevelAlarm"],
  "fuel.level": ["fuel", "level"],
  "fuel.consumptionRate": ["fuel", "consumptionRate"],
  "hydraulic.systemPressure": ["hydraulic", "systemPressure"],
  "pump.pressure": ["hydraulicPump", "pressure"],
  "pump.rpm": ["hydraulicPump", "rpm"],
  "fluid.temperature": ["hydraulicFluid", "temperature"],
  "fluid.level": ["hydraulicFluid", "level"],
};

async function readOverrides(bucket: string): Promise<Override[]> {
  try {
    const res = await s3.send(new GetObjectCommand({ Bucket: bucket, Key: OVERRIDES_KEY }));
    const body = await res.Body?.transformToString();
    if (!body) return [];
    return JSON.parse(body).overrides || [];
  } catch {
    return [];
  }
}

function applyOverrides(name: string, metrics: any, overrides: Override[]): any {
  const now = Math.floor(Date.now() / 1000);
  for (const o of overrides) {
    if (!o.machines.includes(name)) continue;
    const path = OVERRIDE_FIELD_MAP[o.property];
    if (!path) continue;

    // Read current value from metrics
    let current = metrics;
    for (let i = 0; i < path.length - 1; i++) current = current?.[path[i]];
    if (!current) continue;
    const field = path[path.length - 1];
    const baseValue = current[field];

    let newValue: any;
    if (o.mode === "set" || o.durationSeconds === 0) {
      newValue = o.property.includes("alarm") ? o.target >= 1 : o.target;
    } else {
      // Ramp
      const elapsed = now - o.startedAt;
      const progress = Math.min(1, elapsed / o.durationSeconds);
      const start = o.startValue ?? (typeof baseValue === "number" ? baseValue : 0);
      if (o.property.includes("alarm")) {
        newValue = progress >= 1 ? o.target >= 1 : baseValue;
      } else {
        newValue = start + (o.target - start) * progress;
      }
    }
    current[field] = typeof baseValue === "boolean" ? !!newValue : newValue;
  }
  return metrics;
}

interface SimulationEvent {
  machineNames: string[];
  lineIndex: number;
  bucketName: string;
  subsystems: string[] | null;
  city: string | null;
}

// City GPS offsets from Las Vegas base coordinates (lng, lat)
const CITY_OFFSETS: Record<string, [number, number]> = {
  "las-vegas":  [0, 0],
  "hannover":   [124.92, 16.27],
  "madrid":     [111.48, 4.32],
  "sydney":     [266.39, -69.97],
  "dubai":      [170.45, -10.90],
  "tokyo":      [254.87, -0.42],
  "london":     [115.06, 15.41],
  "stockholm":  [133.25, 23.23],
  "amsterdam":  [120.08, 16.27],
  "milano":     [124.37, 9.36],
};

// Map subsystem keys to the property alias paths they control
const SUBSYSTEM_PROPERTIES: Record<string, (name: string, m: any) => PutAssetPropertyValueEntry[]> = {
  engine: (name, m) => [
    dbl(name, "Engine/RPM", m.engine.rpm),
    dbl(name, "Engine/Temperature", m.engine.temperature),
    dbl(name, "Engine/OperatingHours", m.engine.operatingHours),
    bool(name, "Engine/HighTemperatureAlarm", m.engine.highTemperatureAlarm),
    str(name, "Engine/DiagnosticCode", m.engine.diagnosticCode),
  ],
  "engine-oil": (name, m) => [
    dbl(name, "Engine/Oil/Temperature", m.engineOil.temperature),
    dbl(name, "Engine/Oil/Pressure", m.engineOil.pressure),
    dbl(name, "Engine/Oil/Level", m.engineOil.level),
  ],
  coolant: (name, m) => [
    dbl(name, "Engine/Coolant/Temperature", m.coolant.temperature),
    dbl(name, "Engine/Coolant/Level", m.coolant.level),
    bool(name, "Engine/Coolant/LowLevelAlarm", m.coolant.lowLevelAlarm),
    bool(name, "Engine/Coolant/HighTemperatureAlarm", m.coolant.highTemperatureAlarm),
  ],
  fuel: (name, m) => [
    dbl(name, "Engine/Fuel/Level", m.fuel.level),
    dbl(name, "Engine/Fuel/ConsumptionRate", m.fuel.consumptionRate),
  ],
  hydraulic: (name, m) => [
    dbl(name, "Hydraulic/SystemPressure", m.hydraulic.systemPressure),
  ],
  "hydraulic-pump": (name, m) => [
    dbl(name, "Hydraulic/Pump/Pressure", m.hydraulicPump.pressure),
    dbl(name, "Hydraulic/Pump/RPM", m.hydraulicPump.rpm),
  ],
  "hydraulic-fluid": (name, m) => [
    dbl(name, "Hydraulic/Fluid/Temperature", m.hydraulicFluid.temperature),
    dbl(name, "Hydraulic/Fluid/Level", m.hydraulicFluid.level),
  ],
  "left-track": (name, m) => [
    dbl(name, "Tracks/Left/Speed", m.leftTrack.speed),
    dbl(name, "Tracks/Left/Tension", m.leftTrack.tension),
  ],
  "right-track": (name, m) => [
    dbl(name, "Tracks/Right/Speed", m.rightTrack.speed),
    dbl(name, "Tracks/Right/Tension", m.rightTrack.tension),
  ],
};

// Root properties always written (Location — with city offset applied)
function rootEntries(name: string, m: any, offset: [number, number]): PutAssetPropertyValueEntry[] {
  let loc = m.location;
  if (offset[0] !== 0 || offset[1] !== 0) {
    const parts = loc.split(",").map((s: string) => parseFloat(s.trim()));
    if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
      loc = `${(parts[0] + offset[1]).toFixed(8)}, ${(parts[1] + offset[0]).toFixed(8)}`;
    }
  }
  return [str(name, "Location", loc)];
}

let entryCounter = 0;

function alias(machine: string, path: string): string {
  return `${ALIAS_PREFIX}/${machine}/${path}`;
}

function ts() {
  const now = Date.now();
  return { timeInSeconds: Math.floor(now / 1000), offsetInNanos: (now % 1000) * 1e6 };
}

function dbl(machine: string, path: string, value: number): PutAssetPropertyValueEntry {
  return { entryId: `e${entryCounter++}`, propertyAlias: alias(machine, path), propertyValues: [{ value: { doubleValue: value }, timestamp: ts() }] };
}

function str(machine: string, path: string, value: string): PutAssetPropertyValueEntry {
  return { entryId: `e${entryCounter++}`, propertyAlias: alias(machine, path), propertyValues: [{ value: { stringValue: value }, timestamp: ts() }] };
}

function bool(machine: string, path: string, value: boolean): PutAssetPropertyValueEntry {
  return { entryId: `e${entryCounter++}`, propertyAlias: alias(machine, path), propertyValues: [{ value: { booleanValue: value }, timestamp: ts() }] };
}

async function readLine(bucket: string, key: string, line: number): Promise<any> {
  const res = await s3.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
  const body = await res.Body?.transformToString();
  if (!body) throw new Error(`Empty file: ${key}`);
  const lines = body.trim().split("\n");
  if (line >= lines.length) throw new Error(`Line ${line} out of range (${lines.length})`);
  return JSON.parse(lines[line]);
}

export const handler = async (event: SimulationEvent) => {
  const { machineNames, lineIndex, bucketName, subsystems, city } = event;
  const enabledSubsystems = subsystems ? new Set(subsystems) : null; // null = all
  const offset = CITY_OFFSETS[city || "las-vegas"] || [0, 0];
  const overrides = await readOverrides(bucketName);
  let ok = 0, fail = 0;
  entryCounter = 0;

  for (const name of machineNames) {
    const key = `simulation-data/${name.toLowerCase()}.jsonl`;
    let metrics = await readLine(bucketName, key, lineIndex);

    // Apply scenario overrides
    if (overrides.length > 0) {
      metrics = applyOverrides(name, metrics, overrides);
    }

    // Build entries: root (with offset) + enabled subsystems only
    const entries: PutAssetPropertyValueEntry[] = [...rootEntries(name, metrics, offset)];

    for (const [subsysKey, buildFn] of Object.entries(SUBSYSTEM_PROPERTIES)) {
      if (enabledSubsystems === null || enabledSubsystems.has(subsysKey)) {
        entries.push(...buildFn(name, metrics));
      }
    }

    // Batch in groups of 10
    for (let i = 0; i < entries.length; i += 10) {
      try {
        const res = await sitewise.send(new BatchPutAssetPropertyValueCommand({ entries: entries.slice(i, i + 10) }));
        if (res.errorEntries?.length) { fail++; console.error(`${name} batch errors:`, res.errorEntries); }
        else ok++;
      } catch (e) { fail++; console.error(`${name} batch failed:`, e); }
    }
  }

  const next = lineIndex + 1 >= 720 ? 0 : lineIndex + 1;
  console.log(`Line ${lineIndex} → ${next} | ${machineNames.length} machines | subsystems: ${subsystems ? subsystems.join(",") : "all"} | ${ok} ok ${fail} fail`);

  // Publish key metrics to CloudWatch for dashboards
  try {
    const cwMetrics: MetricDatum[] = [];
    const now = new Date();
    for (const name of machineNames) {
      const key = `simulation-data/${name.toLowerCase()}.jsonl`;
      const m = await readLine(bucketName, key, lineIndex);
      const dims = [{ Name: "Machine", Value: name }];
      if (enabledSubsystems === null || enabledSubsystems.has("engine")) {
        cwMetrics.push({ MetricName: "EngineTemperature", Dimensions: dims, Value: m.engine.temperature, Unit: "None", Timestamp: now });
        cwMetrics.push({ MetricName: "EngineRPM", Dimensions: dims, Value: m.engine.rpm, Unit: "None", Timestamp: now });
      }
      if (enabledSubsystems === null || enabledSubsystems.has("hydraulic")) {
        cwMetrics.push({ MetricName: "HydraulicPressure", Dimensions: dims, Value: m.hydraulic.systemPressure, Unit: "None", Timestamp: now });
      }
      if (enabledSubsystems === null || enabledSubsystems.has("fuel")) {
        cwMetrics.push({ MetricName: "FuelLevel", Dimensions: dims, Value: m.fuel.level, Unit: "Percent", Timestamp: now });
      }
    }
    // CloudWatch accepts max 1000 metrics per call, batch in 20s
    for (let i = 0; i < cwMetrics.length; i += 20) {
      await cloudwatch.send(new PutMetricDataCommand({ Namespace: CW_NAMESPACE, MetricData: cwMetrics.slice(i, i + 20) }));
    }
  } catch (e) { console.error("CloudWatch publish error:", e); }

  // ── Threshold-based alert generation (only when overrides are active) ──
  if (ALERTS_TABLE && overrides.length > 0) {
    const thresholds = await readThresholds(bucketName);
    for (const name of machineNames) {
      if (!overrides.some((o) => o.machines.includes(name))) continue;
      const key = `simulation-data/${name.toLowerCase()}.jsonl`;
      try {
        let m = await readLine(bucketName, key, lineIndex);
        m = applyOverrides(name, m, overrides);
        await checkThresholds(name, m, thresholds);
      } catch {}
    }
  }

  return { nextLineIndex: next };
};

// ── Threshold checking ───────────────────────────────────────────────
const ALERT_WINDOW_SEC = 300;

async function checkThresholds(machineName: string, metrics: any, thresholds: ThresholdDef[]) {
  const nowSec = Math.floor(Date.now() / 1000);
  const bucket = Math.floor(nowSec / ALERT_WINDOW_SEC) * ALERT_WINDOW_SEC;

  for (const t of thresholds) {
    let val: any = metrics;
    for (const k of t.field) val = val?.[k];
    if (typeof val !== "number") continue;

    let severity: "critical" | "high" | null = null;
    let direction = "";
    if (t.critAbove != null && val > t.critAbove) { severity = "critical"; direction = `exceeded ${t.critAbove}${t.unit}`; }
    else if (t.critBelow != null && val < t.critBelow) { severity = "critical"; direction = `dropped below ${t.critBelow}${t.unit}`; }
    else if (t.warnAbove != null && val > t.warnAbove) { severity = "high"; direction = `above ${t.warnAbove}${t.unit}`; }
    else if (t.warnBelow != null && val < t.warnBelow) { severity = "high"; direction = `below ${t.warnBelow}${t.unit}`; }

    if (!severity) continue;

    // Deterministic ID: same breach in same 5-min window → same key → dedup
    const metricKey = t.field.join(".");
    const deterministicId = `${machineName}-${metricKey}-${severity}-${bucket}`;
    const timestamp = new Date(bucket * 1000).toISOString();

    await ddb.send(new PutCommand({
      TableName: ALERTS_TABLE,
      Item: {
        machineId: machineName.toLowerCase(),
        "timestamp#id": `${timestamp}#${deterministicId}`,
        id: deterministicId,
        machineName,
        severity,
        title: `${t.label} ${severity === "critical" ? "Critical" : "Warning"} — ${machineName}`,
        message: `${t.label} ${direction}. Current value: ${val.toFixed(1)}${t.unit}.`,
        timestamp,
        acknowledged: false,
      },
      ConditionExpression: "attribute_not_exists(machineId)",
    })).catch(() => {}); // Silently skip if alert already exists for this window
  }
}