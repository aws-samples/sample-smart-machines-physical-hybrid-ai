import { S3Client, GetObjectCommand } from "@aws-sdk/client-s3";
import {
  IoTSiteWiseClient,
  BatchPutAssetPropertyValueCommand,
  PutAssetPropertyValueEntry,
} from "@aws-sdk/client-iotsitewise";

const s3 = new S3Client({});
const sitewise = new IoTSiteWiseClient({});
const ALIAS_PREFIX = process.env.ALIAS_PREFIX || "v3";

const OVERRIDES_KEY = "overrides.json";

interface Override {
  machines: string[];
  property: string;
  mode: string;
  target: number;
  startValue: number | null;
  durationSeconds: number;
  startedAt: number;
}

const OVERRIDE_FIELD_MAP: Record<string, string[]> = {
  "battery.soc": ["battery", "soc"],
  "battery.voltage": ["battery", "voltage"],
  "battery.temperature": ["battery", "temperature"],
  "battery.health": ["battery", "health"],
  "frontMotor.rpm": ["frontMotor", "rpm"],
  "frontMotor.torque": ["frontMotor", "torque"],
  "frontMotor.temperature": ["frontMotor", "temperature"],
  "frontMotor.power": ["frontMotor", "power"],
  "rearMotors.rpm": ["rearMotors", "rpm"],
  "rearMotors.torque": ["rearMotors", "torque"],
  "rearMotors.temperature": ["rearMotors", "temperature"],
  "rearMotors.power": ["rearMotors", "power"],
  "inverter.temperature": ["inverter", "temperature"],
  "inverter.efficiency": ["inverter", "efficiency"],
  "brakes.pressure": ["brakes", "pressure"],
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
    let current = metrics;
    for (let i = 0; i < path.length - 1; i++) current = current?.[path[i]];
    if (!current) continue;
    const field = path[path.length - 1];
    const baseValue = current[field];
    let newValue: any;
    if (o.mode === "set" || o.durationSeconds === 0) {
      newValue = o.target;
    } else {
      const elapsed = now - o.startedAt;
      const progress = Math.min(1, elapsed / o.durationSeconds);
      const start = o.startValue ?? (typeof baseValue === "number" ? baseValue : 0);
      newValue = start + (o.target - start) * progress;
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

const CITY_OFFSETS: Record<string, [number, number]> = {
  "las-vegas":  [0, 0],
  "hannover":   [0, 0], // EVs already have Hannover coordinates baked in
  "madrid":     [-13.44, -11.95],
  "sydney":     [141.47, -86.24],
  "dubai":      [45.53, -27.17],
  "tokyo":      [129.95, -16.69],
  "london":     [-9.86, -0.86],
  "stockholm":  [8.33, 6.96],
  "amsterdam":  [-4.84, 0],
  "milano":     [-0.55, -6.91],
};

const SUBSYSTEM_PROPERTIES: Record<string, (name: string, m: any) => PutAssetPropertyValueEntry[]> = {
  battery: (name, m) => [
    dbl(name, "Battery/SOC", m.battery.soc),
    dbl(name, "Battery/Voltage", m.battery.voltage),
    dbl(name, "Battery/Temperature", m.battery.temperature),
    dbl(name, "Battery/Health", m.battery.health),
  ],
  charging: (name, m) => [
    str(name, "Charging/Status", m.charging.status),
    dbl(name, "Charging/ChargeRate", m.charging.chargeRate),
    dbl(name, "Charging/TimeToFull", m.charging.timeToFull),
    dbl(name, "Charging/Cycles", m.charging.cycles),
  ],
  thermal: (name, m) => [
    dbl(name, "Thermal/CoolantTemp", m.thermal.coolantTemp),
    dbl(name, "Thermal/FlowRate", m.thermal.flowRate),
    bool(name, "Thermal/CoolingActive", m.thermal.coolingActive),
  ],
  "front-motor": (name, m) => [
    dbl(name, "FrontMotor/RPM", m.frontMotor.rpm),
    dbl(name, "FrontMotor/Torque", m.frontMotor.torque),
    dbl(name, "FrontMotor/Temperature", m.frontMotor.temperature),
    dbl(name, "FrontMotor/Power", m.frontMotor.power),
  ],
  "rear-motors": (name, m) => [
    dbl(name, "RearMotors/RPM", m.rearMotors.rpm),
    dbl(name, "RearMotors/Torque", m.rearMotors.torque),
    dbl(name, "RearMotors/Temperature", m.rearMotors.temperature),
    dbl(name, "RearMotors/Power", m.rearMotors.power),
  ],
  inverter: (name, m) => [
    dbl(name, "Inverter/Temperature", m.inverter.temperature),
    dbl(name, "Inverter/Efficiency", m.inverter.efficiency),
    dbl(name, "Inverter/InputVoltage", m.inverter.inputVoltage),
  ],
  brakes: (name, m) => [
    dbl(name, "Brakes/Pressure", m.brakes.pressure),
    dbl(name, "Brakes/PadWear", m.brakes.padWear),
    bool(name, "Brakes/RegenActive", m.brakes.regenActive),
  ],
  "front-tires": (name, m) => [
    dbl(name, "FrontTires/Pressure", m.frontTires.pressure),
    dbl(name, "FrontTires/Temperature", m.frontTires.temperature),
  ],
  "rear-tires": (name, m) => [
    dbl(name, "RearTires/Pressure", m.rearTires.pressure),
    dbl(name, "RearTires/Temperature", m.rearTires.temperature),
  ],
};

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
  const enabledSubsystems = subsystems ? new Set(subsystems) : null;
  const offset = CITY_OFFSETS[city || "hannover"] || [0, 0];
  const overrides = await readOverrides(bucketName);
  let ok = 0, fail = 0;
  entryCounter = 0;

  for (const name of machineNames) {
    const key = `simulation-data/${name.toLowerCase()}.jsonl`;
    let metrics = await readLine(bucketName, key, lineIndex);

    if (overrides.length > 0) {
      metrics = applyOverrides(name, metrics, overrides);
    }

    const entries: PutAssetPropertyValueEntry[] = [...rootEntries(name, metrics, offset)];

    for (const [subsysKey, buildFn] of Object.entries(SUBSYSTEM_PROPERTIES)) {
      if (enabledSubsystems === null || enabledSubsystems.has(subsysKey)) {
        entries.push(...buildFn(name, metrics));
      }
    }

    for (let i = 0; i < entries.length; i += 10) {
      try {
        const res = await sitewise.send(new BatchPutAssetPropertyValueCommand({ entries: entries.slice(i, i + 10) }));
        if (res.errorEntries?.length) { fail++; console.error(`${name} batch errors:`, res.errorEntries); }
        else ok++;
      } catch (e) { fail++; console.error(`${name} batch failed:`, e); }
    }
  }

  const next = lineIndex + 1 >= 720 ? 0 : lineIndex + 1;
  console.log(`EV Line ${lineIndex} → ${next} | ${machineNames.length} machines | ${ok} ok ${fail} fail`);

  return { nextLineIndex: next };
};
