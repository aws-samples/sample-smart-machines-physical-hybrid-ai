import { ApiGatewayManagementApiClient, PostToConnectionCommand } from "@aws-sdk/client-apigatewaymanagementapi";
import { IoTSiteWiseClient, BatchGetAssetPropertyValueCommand } from "@aws-sdk/client-iotsitewise";
import { DynamoDBClient, QueryCommand, PutItemCommand, GetItemCommand, DeleteItemCommand, BatchWriteItemCommand } from "@aws-sdk/client-dynamodb";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { LambdaClient, InvokeCommand } from "@aws-sdk/client-lambda";
import { APIGatewayProxyWebsocketHandlerV2 } from "aws-lambda";

const sitewise = new IoTSiteWiseClient({});
const ddb = new DynamoDBClient({});
const ALIAS_PREFIX = process.env.ALIAS_PREFIX || "v3";
const USER_OVERRIDES_TABLE = process.env.USER_OVERRIDES_TABLE || "";

// ── Default thresholds ───────────────────────────────────────────────
export interface ThresholdRule {
  property: string;
  label: string;
  direction: "above" | "below";
  warning: number;
  critical: number;
}

const DEFAULT_THRESHOLDS: ThresholdRule[] = [
  { property: "Engine/Temperature", label: "Engine Temperature (°C)", direction: "above", warning: 90, critical: 105 },
  { property: "Engine/Oil/Pressure", label: "Oil Pressure (PSI)", direction: "below", warning: 20, critical: 10 },
];


async function loadThresholds(userId: string): Promise<ThresholdRule[]> {
  if (!USER_OVERRIDES_TABLE || !userId) return DEFAULT_THRESHOLDS;
  try {
    const res = await ddb.send(new GetItemCommand({
      TableName: USER_OVERRIDES_TABLE,
      Key: { userId: { S: userId }, machineProperty: { S: "__thresholds__" } },
    }));
    if (res.Item?.value?.S) return JSON.parse(res.Item.value.S);
  } catch {}
  return DEFAULT_THRESHOLDS;
}

async function saveThresholds(userId: string, thresholds: ThresholdRule[]): Promise<void> {
  if (!USER_OVERRIDES_TABLE || !userId) return;
  await ddb.send(new PutItemCommand({
    TableName: USER_OVERRIDES_TABLE,
    Item: {
      userId: { S: userId },
      machineProperty: { S: "__thresholds__" },
      value: { S: JSON.stringify(thresholds) },
    },
  }));
}

// ── Per-user overrides from DynamoDB ─────────────────────────────────

interface UserOverride {
  property: string; // SiteWise alias path e.g. "Engine/Temperature"
  value: number | boolean;
}

async function getUserOverrides(userId: string, machineName: string): Promise<UserOverride[]> {
  if (!USER_OVERRIDES_TABLE || !userId) return [];
  try {
    const res = await ddb.send(new QueryCommand({
      TableName: USER_OVERRIDES_TABLE,
      KeyConditionExpression: "userId = :uid AND begins_with(machineProperty, :prefix)",
      ExpressionAttributeValues: {
        ":uid": { S: userId },
        ":prefix": { S: `${machineName}#` },
      },
    }));
    return (res.Items || []).map((item) => ({
      property: item.machineProperty.S!.split("#")[1], // "Excavator-001#Engine/Temperature" -> "Engine/Temperature"
      value: item.value.N ? parseFloat(item.value.N) : item.value.BOOL ?? 0,
    }));
  } catch {
    return [];
  }
}

function applyUserOverrides(values: Map<string, any>, overrides: UserOverride[]): void {
  for (const o of overrides) {
    values.set(o.property, o.value);
  }
}

// ── City GPS offsets (applied per-user at read time) ─────────────────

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

function applyGpsOffset(gps: { lat: number; lng: number }, city: string): { lat: number; lng: number } {
  const offset = CITY_OFFSETS[city];
  if (!offset || (offset[0] === 0 && offset[1] === 0)) return gps;
  return { lat: gps.lat + offset[1], lng: gps.lng + offset[0] };
}

// ── User preferences (DynamoDB) ──────────────────────────────────────

interface UserPreferences {
  city: string;
  configs: Record<string, any>;
  predictiveCadence?: number;
}

async function getUserPreferences(userId: string): Promise<UserPreferences | null> {
  if (!USER_OVERRIDES_TABLE || !userId) return null;
  try {
    const res = await ddb.send(new GetItemCommand({
      TableName: USER_OVERRIDES_TABLE,
      Key: { userId: { S: userId }, machineProperty: { S: "__preferences__" } },
    }));
    if (!res.Item) return null;
    return JSON.parse(res.Item.value?.S || "null");
  } catch { return null; }
}

async function saveUserPreferences(userId: string, prefs: UserPreferences): Promise<void> {
  if (!USER_OVERRIDES_TABLE || !userId) return;
  await ddb.send(new PutItemCommand({
    TableName: USER_OVERRIDES_TABLE,
    Item: {
      userId: { S: userId },
      machineProperty: { S: "__preferences__" },
      value: { S: JSON.stringify(prefs) },
    },
  }));
}

// Root properties always queried
const ROOT_ALIASES = ["Location", "Machine ID", "Type"];

// Subsystem key → alias paths + metrics builder
const SUBSYSTEM_ALIASES: Record<string, { aliases: string[]; metrics: (v: Map<string, any>) => Record<string, any> }> = {
  engine: {
    aliases: ["Engine/RPM", "Engine/Temperature", "Engine/OperatingHours", "Engine/HighTemperatureAlarm", "Engine/DiagnosticCode"],
    metrics: (v) => ({
      engine: {
        rpm: v.get("Engine/RPM"), temperature: v.get("Engine/Temperature"),
        operatingHours: v.get("Engine/OperatingHours"), highTempAlarm: v.get("Engine/HighTemperatureAlarm"),
        diagnosticCode: v.get("Engine/DiagnosticCode"),
      },
    }),
  },
  "engine-oil": {
    aliases: ["Engine/Oil/Temperature", "Engine/Oil/Pressure", "Engine/Oil/Level"],
    metrics: (v) => ({ engineOil: { temperature: v.get("Engine/Oil/Temperature"), pressure: v.get("Engine/Oil/Pressure"), level: v.get("Engine/Oil/Level") } }),
  },
  coolant: {
    aliases: ["Engine/Coolant/Temperature", "Engine/Coolant/Level", "Engine/Coolant/LowLevelAlarm", "Engine/Coolant/HighTemperatureAlarm"],
    metrics: (v) => ({ coolant: { temperature: v.get("Engine/Coolant/Temperature"), level: v.get("Engine/Coolant/Level"), lowLevelAlarm: v.get("Engine/Coolant/LowLevelAlarm"), highTempAlarm: v.get("Engine/Coolant/HighTemperatureAlarm") } }),
  },
  fuel: {
    aliases: ["Engine/Fuel/Level", "Engine/Fuel/ConsumptionRate"],
    metrics: (v) => ({ fuel: { level: v.get("Engine/Fuel/Level"), consumptionRate: v.get("Engine/Fuel/ConsumptionRate") } }),
  },
  hydraulic: {
    aliases: ["Hydraulic/SystemPressure"],
    metrics: (v) => ({ hydraulicSystem: { systemPressure: v.get("Hydraulic/SystemPressure") } }),
  },
  "hydraulic-pump": {
    aliases: ["Hydraulic/Pump/Pressure", "Hydraulic/Pump/RPM"],
    metrics: (v) => ({ hydraulicPump: { pressure: v.get("Hydraulic/Pump/Pressure"), rpm: v.get("Hydraulic/Pump/RPM") } }),
  },
  "hydraulic-fluid": {
    aliases: ["Hydraulic/Fluid/Temperature", "Hydraulic/Fluid/Level"],
    metrics: (v) => ({ hydraulicFluid: { temperature: v.get("Hydraulic/Fluid/Temperature"), level: v.get("Hydraulic/Fluid/Level") } }),
  },
  "left-track": {
    aliases: ["Tracks/Left/Speed", "Tracks/Left/Tension"],
    metrics: (v) => ({ leftTrack: { speed: v.get("Tracks/Left/Speed"), tension: v.get("Tracks/Left/Tension") } }),
  },
  "right-track": {
    aliases: ["Tracks/Right/Speed", "Tracks/Right/Tension"],
    metrics: (v) => ({ rightTrack: { speed: v.get("Tracks/Right/Speed"), tension: v.get("Tracks/Right/Tension") } }),
  },
  // EV subsystems
  battery: {
    aliases: ["Battery/SOC", "Battery/Voltage", "Battery/Temperature", "Battery/Health"],
    metrics: (v) => ({ battery: { soc: v.get("Battery/SOC"), voltage: v.get("Battery/Voltage"), temperature: v.get("Battery/Temperature"), health: v.get("Battery/Health") } }),
  },
  charging: {
    aliases: ["Charging/Status", "Charging/ChargeRate", "Charging/TimeToFull", "Charging/Cycles"],
    metrics: (v) => ({ charging: { status: v.get("Charging/Status"), chargeRate: v.get("Charging/ChargeRate"), timeToFull: v.get("Charging/TimeToFull"), cycles: v.get("Charging/Cycles") } }),
  },
  thermal: {
    aliases: ["Thermal/CoolantTemp", "Thermal/FlowRate", "Thermal/CoolingActive"],
    metrics: (v) => ({ thermal: { coolantTemp: v.get("Thermal/CoolantTemp"), flowRate: v.get("Thermal/FlowRate"), coolingActive: v.get("Thermal/CoolingActive") } }),
  },
  "front-motor": {
    aliases: ["FrontMotor/RPM", "FrontMotor/Torque", "FrontMotor/Temperature", "FrontMotor/Power"],
    metrics: (v) => ({ frontMotor: { rpm: v.get("FrontMotor/RPM"), torque: v.get("FrontMotor/Torque"), temperature: v.get("FrontMotor/Temperature"), power: v.get("FrontMotor/Power") } }),
  },
  "rear-motors": {
    aliases: ["RearMotors/RPM", "RearMotors/Torque", "RearMotors/Temperature", "RearMotors/Power"],
    metrics: (v) => ({ rearMotors: { rpm: v.get("RearMotors/RPM"), torque: v.get("RearMotors/Torque"), temperature: v.get("RearMotors/Temperature"), power: v.get("RearMotors/Power") } }),
  },
  inverter: {
    aliases: ["Inverter/Temperature", "Inverter/Efficiency", "Inverter/InputVoltage"],
    metrics: (v) => ({ inverter: { temperature: v.get("Inverter/Temperature"), efficiency: v.get("Inverter/Efficiency"), inputVoltage: v.get("Inverter/InputVoltage") } }),
  },
  brakes: {
    aliases: ["Brakes/Pressure", "Brakes/PadWear", "Brakes/RegenActive"],
    metrics: (v) => ({ brakes: { pressure: v.get("Brakes/Pressure"), padWear: v.get("Brakes/PadWear"), regenActive: v.get("Brakes/RegenActive") } }),
  },
  "front-tires": {
    aliases: ["FrontTires/Pressure", "FrontTires/Temperature"],
    metrics: (v) => ({ frontTires: { pressure: v.get("FrontTires/Pressure"), temperature: v.get("FrontTires/Temperature") } }),
  },
  "rear-tires": {
    aliases: ["RearTires/Pressure", "RearTires/Temperature"],
    metrics: (v) => ({ rearTires: { pressure: v.get("RearTires/Pressure"), temperature: v.get("RearTires/Temperature") } }),
  },
  // Robot Arm subsystems
  base: {
    aliases: ["Base/RotationAngle", "Base/Speed", "Base/Torque"],
    metrics: (v) => ({ base: { rotationAngle: v.get("Base/RotationAngle"), speed: v.get("Base/Speed"), torque: v.get("Base/Torque") } }),
  },
  shoulder: {
    aliases: ["Shoulder/Angle", "Shoulder/Temperature", "Shoulder/Vibration", "Shoulder/Wear"],
    metrics: (v) => ({ shoulder: { angle: v.get("Shoulder/Angle"), temperature: v.get("Shoulder/Temperature"), vibration: v.get("Shoulder/Vibration"), wear: v.get("Shoulder/Wear") } }),
  },
  elbow: {
    aliases: ["Elbow/Angle", "Elbow/Temperature", "Elbow/Vibration", "Elbow/Wear"],
    metrics: (v) => ({ elbow: { angle: v.get("Elbow/Angle"), temperature: v.get("Elbow/Temperature"), vibration: v.get("Elbow/Vibration"), wear: v.get("Elbow/Wear") } }),
  },
  wrist: {
    aliases: ["Wrist/Angle", "Wrist/Temperature", "Wrist/Vibration"],
    metrics: (v) => ({ wrist: { angle: v.get("Wrist/Angle"), temperature: v.get("Wrist/Temperature"), vibration: v.get("Wrist/Vibration") } }),
  },
  "end-effector": {
    aliases: ["EndEffector/GripForce", "EndEffector/Temperature", "EndEffector/CycleCount"],
    metrics: (v) => ({ endEffector: { gripForce: v.get("EndEffector/GripForce"), temperature: v.get("EndEffector/Temperature"), cycleCount: v.get("EndEffector/CycleCount") } }),
  },
  controller: {
    aliases: ["Controller/CpuLoad", "Controller/ProgramStatus", "Controller/CalibrationOffset", "Controller/ErrorCode"],
    metrics: (v) => ({ controller: { cpuLoad: v.get("Controller/CpuLoad"), programStatus: v.get("Controller/ProgramStatus"), calibrationOffset: v.get("Controller/CalibrationOffset"), errorCode: v.get("Controller/ErrorCode") } }),
  },
};

function val(entry: any): any {
  const v = entry?.assetPropertyValue?.value;
  return v?.doubleValue ?? v?.booleanValue ?? v?.stringValue ?? null;
}

function tsMs(entry: any): number {
  const t = entry?.assetPropertyValue?.timestamp;
  return t?.timeInSeconds ? t.timeInSeconds * 1000 : 0;
}

async function queryMachine(name: string, subsystems: string[] | null, userId?: string, city?: string, thresholdsOverride?: ThresholdRule[]) {
  // Build alias list: root + enabled subsystems only
  const enabledSubs = subsystems ? new Set(subsystems) : null;
  const aliasPaths = [...ROOT_ALIASES];
  const activeSubKeys: string[] = [];

  for (const [key, def] of Object.entries(SUBSYSTEM_ALIASES)) {
    if (enabledSubs === null || enabledSubs.has(key)) {
      aliasPaths.push(...def.aliases);
      activeSubKeys.push(key);
    }
  }

  const entries = aliasPaths.map((path, i) => ({
    entryId: `e${i}`,
    propertyAlias: `${ALIAS_PREFIX}/${name}/${path}`,
  }));

  // Skip query if no properties to read
  if (entries.length === 0) {
    return { id: name, name, type: "Oktank 3000", status: "offline", location: "Site A", lastUpdated: new Date().toISOString(), isStaleData: true, metrics: {} };
  }

  const res = await sitewise.send(new BatchGetAssetPropertyValueCommand({ entries }));
  const values = new Map<string, any>();
  let latestTs = 0;

  for (const s of res.successEntries ?? []) {
    if (!s.assetPropertyValue?.value) continue;
    const idx = parseInt(s.entryId!.replace("e", ""));
    values.set(aliasPaths[idx], val(s));
    const t = tsMs(s);
    if (t > latestTs) latestTs = t;
  }

  const dataAge = latestTs > 0 ? (Date.now() - latestTs) / 1000 : Infinity;
  const isStale = dataAge > 300;

  // Apply per-user overrides from DynamoDB
  if (userId) {
    const userOverrides = await getUserOverrides(userId, name);
    applyUserOverrides(values, userOverrides);
  }

  // Status — per-user dynamic thresholds
  const thresholds = thresholdsOverride || DEFAULT_THRESHOLDS;
  let status: string = "operational";

  // Boolean alarms always trigger critical
  if (activeSubKeys.includes("engine") && values.get("Engine/HighTemperatureAlarm")) status = "critical";
  if (activeSubKeys.includes("coolant") && values.get("Engine/Coolant/HighTemperatureAlarm")) status = "critical";
  if (activeSubKeys.includes("coolant") && values.get("Engine/Coolant/LowLevelAlarm") && status !== "critical") status = "warning";

  // Numeric thresholds
  for (const rule of thresholds) {
    const v = values.get(rule.property) as number | undefined;
    if (v == null) continue;
    if (rule.direction === "above") {
      if (v > rule.critical) status = "critical";
      else if (v > rule.warning && status !== "critical") status = "warning";
    } else {
      if (v < rule.critical) status = "critical";
      else if (v < rule.warning && status !== "critical") status = "warning";
    }
  }

  // Generate per-user alert if status is warning or critical (only for fresh data)
  if (userId && USER_OVERRIDES_TABLE && !isStale && (status === "warning" || status === "critical")) {
    // Find which threshold was breached for the alert message
    let breachedRule = "";
    let breachedValue = 0;
    for (const rule of thresholds) {
      const v = values.get(rule.property) as number | undefined;
      if (v == null) continue;
      if (rule.direction === "above" && v > rule.warning) { breachedRule = rule.label || rule.property; breachedValue = v; break; }
      if (rule.direction === "below" && v < rule.warning) { breachedRule = rule.label || rule.property; breachedValue = v; break; }
    }
    const alertKey = `__alert__#${name}#${status}`;
    // Only write if no recent alert exists (check last 60s)
    try {
      const existing = await ddb.send(new GetItemCommand({
        TableName: USER_OVERRIDES_TABLE,
        Key: { userId: { S: userId }, machineProperty: { S: alertKey } },
      }));
      const lastTs = existing.Item?.timestamp?.N ? parseInt(existing.Item.timestamp.N) : 0;
      if (Date.now() - lastTs > 60000) {
        await ddb.send(new PutItemCommand({
          TableName: USER_OVERRIDES_TABLE,
          Item: {
            userId: { S: userId },
            machineProperty: { S: alertKey },
            timestamp: { N: String(Date.now()) },
            value: { S: JSON.stringify({
              id: `${name}-${Date.now()}`,
              alertKey,
              machineId: name,
              machineName: name,
              severity: status === "critical" ? "critical" : "high",
              title: `${name}: ${breachedRule} ${status}`,
              message: `${breachedRule} is ${breachedValue.toFixed(1)} — ${status} threshold breached.`,
              timestamp: new Date().toISOString(),
              acknowledged: false,
            }) },
            ttl: { N: String(Math.floor(Date.now() / 1000) + 86400) }, // 24h TTL
          },
        }));
      }
    } catch {}
  }

  // GPS — apply per-user city offset
  let gpsLocation: { lat: number; lng: number } | undefined;
  const loc = values.get("Location");
  if (typeof loc === "string" && loc.includes(",")) {
    const [lat, lng] = loc.split(",").map((s: string) => parseFloat(s.trim()));
    if (!isNaN(lat) && !isNaN(lng)) {
      gpsLocation = city ? applyGpsOffset({ lat, lng }, city) : { lat, lng };
    }
  }

  // Build metrics only for enabled subsystems
  let metrics: Record<string, any> = {};
  for (const key of activeSubKeys) {
    Object.assign(metrics, SUBSYSTEM_ALIASES[key].metrics(values));
  }

  return {
    id: name,
    name,
    type: values.get("Type") || "Oktank 3000",
    machineId: values.get("Machine ID"),
    status,
    location: "Site A",
    gpsLocation,
    lastUpdated: new Date().toISOString(),
    isStaleData: isStale,
    dataAgeSeconds: dataAge,
    metrics,
  };
}

export const handler: APIGatewayProxyWebsocketHandlerV2 = async (event) => {
  const { connectionId, domainName, stage } = event.requestContext;
  const userId = (event.requestContext as any).authorizer?.userId || "";
  const api = new ApiGatewayManagementApiClient({ endpoint: `https://${domainName}/${stage}` });
  const body = event.body ? JSON.parse(event.body) : {};
  const payload = body.payload || {};

  try {
    // Thresholds CRUD
    if (payload.operation === "get_thresholds") {
      const thresholds = await loadThresholds(userId);
      await api.send(new PostToConnectionCommand({
        ConnectionId: connectionId,
        Data: JSON.stringify({ type: "thresholds", payload: { thresholds } }),
      }));
      return { statusCode: 200, body: "OK" };
    }
    if (payload.operation === "save_thresholds") {
      const thresholds = payload.thresholds as ThresholdRule[];
      await saveThresholds(userId, thresholds);
      await api.send(new PostToConnectionCommand({
        ConnectionId: connectionId,
        Data: JSON.stringify({ type: "thresholds_saved", payload: { thresholds } }),
      }));
      return { statusCode: 200, body: "OK" };
    }

    // User preferences CRUD
    if (payload.operation === "get_preferences") {
      const prefs = await getUserPreferences(userId);
      await api.send(new PostToConnectionCommand({
        ConnectionId: connectionId,
        Data: JSON.stringify({ type: "user_preferences", payload: prefs || { city: "las-vegas", configs: {} } }),
      }));
      return { statusCode: 200, body: "OK" };
    }
    if (payload.operation === "save_preferences") {
      // Merge with existing preferences so partial saves don't wipe other fields
      const existing = await getUserPreferences(userId) || { city: "las-vegas", configs: {} };
      const merged: UserPreferences = {
        city: payload.city ?? existing.city,
        configs: payload.configs ?? existing.configs,
        predictiveCadence: payload.predictiveCadence ?? existing.predictiveCadence ?? 60,
      };
      await saveUserPreferences(userId, merged);
      await api.send(new PostToConnectionCommand({
        ConnectionId: connectionId,
        Data: JSON.stringify({ type: "preferences_saved", payload: merged }),
      }));
      return { statusCode: 200, body: "OK" };
    }

    // Per-user alerts
    if (payload.operation === "get_user_alerts") {
      try {
        const res = await ddb.send(new QueryCommand({
          TableName: USER_OVERRIDES_TABLE,
          KeyConditionExpression: "userId = :uid AND begins_with(machineProperty, :prefix)",
          ExpressionAttributeValues: { ":uid": { S: userId }, ":prefix": { S: "__alert__#" } },
        }));
        const alerts = (res.Items || []).map((item) => {
          try {
            const alert = JSON.parse(item.value?.S || "{}");
            alert.alertKey = item.machineProperty?.S || "";
            return alert;
          } catch { return null; }
        }).filter(Boolean).sort((a: any, b: any) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
        await api.send(new PostToConnectionCommand({
          ConnectionId: connectionId,
          Data: JSON.stringify({ type: "alerts_list", data: { alerts } }),
        }));
      } catch {
        await api.send(new PostToConnectionCommand({
          ConnectionId: connectionId,
          Data: JSON.stringify({ type: "alerts_list", data: { alerts: [] } }),
        }));
      }
      return { statusCode: 200, body: "OK" };
    }
    if (payload.operation === "create_user_alert" && payload.alert) {
      const a = payload.alert;
      const alertKey = `__alert__#${a.machineName}#${a.severity}#human-${Date.now()}`;
      const alertData = {
        id: `${a.machineName}-human-${Date.now()}`,
        machineId: a.machineName,
        machineName: a.machineName,
        severity: a.severity || "high",
        title: a.title,
        message: a.message || "",
        timestamp: new Date().toISOString(),
        acknowledged: false,
        source: "human",
      };
      await ddb.send(new PutItemCommand({
        TableName: USER_OVERRIDES_TABLE,
        Item: {
          userId: { S: userId },
          machineProperty: { S: alertKey },
          timestamp: { N: String(Date.now()) },
          value: { S: JSON.stringify(alertData) },
          ttl: { N: String(Math.floor(Date.now() / 1000) + 86400) },
        },
      }));
      await api.send(new PostToConnectionCommand({
        ConnectionId: connectionId,
        Data: JSON.stringify({ type: "alert_created", data: { alert: alertData } }),
      }));
      return { statusCode: 200, body: "OK" };
    }
    if (payload.operation === "delete_user_alert" && payload.alertKey) {
      try {
        await ddb.send(new DeleteItemCommand({
          TableName: USER_OVERRIDES_TABLE,
          Key: { userId: { S: userId }, machineProperty: { S: payload.alertKey } },
        }));
      } catch {}
      return { statusCode: 200, body: "OK" };
    }
    if (payload.operation === "clear_user_alerts") {
      try {
        const res = await ddb.send(new QueryCommand({
          TableName: USER_OVERRIDES_TABLE,
          KeyConditionExpression: "userId = :uid AND begins_with(machineProperty, :prefix)",
          ExpressionAttributeValues: { ":uid": { S: userId }, ":prefix": { S: "__alert__#" } },
          ProjectionExpression: "userId, machineProperty",
        }));
        const items = res.Items || [];
        for (let i = 0; i < items.length; i += 25) {
          await ddb.send(new BatchWriteItemCommand({
            RequestItems: { [USER_OVERRIDES_TABLE]: items.slice(i, i + 25).map((item) => ({ DeleteRequest: { Key: { userId: item.userId, machineProperty: item.machineProperty } } })) },
          }));
        }
      } catch {}
      await api.send(new PostToConnectionCommand({
        ConnectionId: connectionId,
        Data: JSON.stringify({ type: "alerts_list", data: { alerts: [] } }),
      }));
      return { statusCode: 200, body: "OK" };
    }

    if (payload.operation === "analyze_frame" && payload.imageBase64) {
      try {
        const s3 = new S3Client({ region: process.env.AWS_REGION || "us-east-1" });
        const lambdaClient = new LambdaClient({ region: process.env.AWS_REGION || "us-east-1" });
        const key = `frames/analyze-${Date.now()}.jpg`;
        const bucket = process.env.KVS_BUCKET || "dev-smart-mach-v3-kvs-agent-assets";
        const fnName = process.env.KVS_INVOKE_LAMBDA || "dev-smart-mach-v3-kvs-invoke-lambda";
        const imgBuffer = Buffer.from(payload.imageBase64, "base64");
        await s3.send(new PutObjectCommand({ Bucket: bucket, Key: key, Body: imgBuffer, ContentType: "image/jpeg" }));
        const res = await lambdaClient.send(new InvokeCommand({
          FunctionName: fnName,
          Payload: Buffer.from(JSON.stringify({ body: { query: `Analyze the image at ${key}. Report any equipment anomalies, safety hazards, or concerning conditions.`, session_id: `web-${Date.now()}` } })),
        }));
        const result = JSON.parse(Buffer.from(res.Payload!).toString());
        await api.send(new PostToConnectionCommand({
          ConnectionId: connectionId,
          Data: JSON.stringify({ type: "analyze_frame_result", data: { answer: result.answer || "No issues detected." } }),
        }));
      } catch (e: any) {
        await api.send(new PostToConnectionCommand({
          ConnectionId: connectionId,
          Data: JSON.stringify({ type: "analyze_frame_result", data: { error: e.message } }),
        }));
      }
      return { statusCode: 200, body: "OK" };
    }

    if (payload.operation === "sync") {
      const names = Array.from({ length: 20 }, (_, i) => `Excavator-${String(i + 1).padStart(3, "0")}`);
      await api.send(new PostToConnectionCommand({
        ConnectionId: connectionId,
        Data: JSON.stringify({
          type: "sitewise_sync_complete",
          data: { machines: names.map((n) => ({ name: n, type: "excavator" })), totalAssets: names.length },
        }),
      }));
    } else {
      const machineName = payload.machineName;
      const subsystems = payload.subsystems || null; // null = all
      if (!machineName) throw new Error("machineName required");

      // Load user's thresholds for status calculation
      const userThresholds = await loadThresholds(userId);

      // Load user preferences for city offset
      const userPrefs = await getUserPreferences(userId);
      const userCity = userPrefs?.city || "las-vegas";

      const data = await queryMachine(machineName, subsystems, userId, userCity, userThresholds);
      await api.send(new PostToConnectionCommand({
        ConnectionId: connectionId,
        Data: JSON.stringify({ type: "machine_update", payload: data, timestamp: new Date().toISOString() }),
      }));
    }
    return { statusCode: 200, body: "OK" };
  } catch (e: any) {
    console.error("machine_data error:", e);
    await api.send(new PostToConnectionCommand({
      ConnectionId: connectionId,
      Data: JSON.stringify({ type: "error", data: { message: e.message } }),
    }));
    return { statusCode: 500, body: e.message };
  }
};
