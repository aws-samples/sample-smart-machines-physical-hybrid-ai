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
  "base.rotationAngle": ["base", "rotationAngle"],
  "base.speed": ["base", "speed"],
  "base.torque": ["base", "torque"],
  "shoulder.angle": ["shoulder", "angle"],
  "shoulder.temperature": ["shoulder", "temperature"],
  "shoulder.vibration": ["shoulder", "vibration"],
  "shoulder.wear": ["shoulder", "wear"],
  "elbow.angle": ["elbow", "angle"],
  "elbow.temperature": ["elbow", "temperature"],
  "elbow.vibration": ["elbow", "vibration"],
  "elbow.wear": ["elbow", "wear"],
  "wrist.angle": ["wrist", "angle"],
  "wrist.temperature": ["wrist", "temperature"],
  "wrist.vibration": ["wrist", "vibration"],
  "endEffector.gripForce": ["endEffector", "gripForce"],
  "endEffector.temperature": ["endEffector", "temperature"],
  "controller.cpuLoad": ["controller", "cpuLoad"],
  "controller.calibrationOffset": ["controller", "calibrationOffset"],
};

async function readOverrides(bucket: string): Promise<Override[]> {
  try {
    const res = await s3.send(new GetObjectCommand({ Bucket: bucket, Key: OVERRIDES_KEY }));
    const body = await res.Body?.transformToString();
    if (!body) return [];
    return JSON.parse(body).overrides || [];
  } catch { return []; }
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
    current[field] = newValue;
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
  "las-vegas": [0, 0],
  "hannover": [124.92, 16.27],
  "madrid": [111.48, 4.32],
  "sydney": [266.39, -69.97],
  "dubai": [170.45, -10.90],
  "tokyo": [254.87, -0.42],
  "london": [115.06, 15.41],
  "stockholm": [133.25, 23.23],
  "amsterdam": [120.08, 16.27],
  "milano": [124.37, 9.36],
};

const SUBSYSTEM_PROPERTIES: Record<string, (name: string, m: any) => PutAssetPropertyValueEntry[]> = {
  base: (name, m) => [
    dbl(name, "Base/RotationAngle", m.base.rotationAngle),
    dbl(name, "Base/Speed", m.base.speed),
    dbl(name, "Base/Torque", m.base.torque),
  ],
  shoulder: (name, m) => [
    dbl(name, "Shoulder/Angle", m.shoulder.angle),
    dbl(name, "Shoulder/Temperature", m.shoulder.temperature),
    dbl(name, "Shoulder/Vibration", m.shoulder.vibration),
    dbl(name, "Shoulder/Wear", m.shoulder.wear),
  ],
  elbow: (name, m) => [
    dbl(name, "Elbow/Angle", m.elbow.angle),
    dbl(name, "Elbow/Temperature", m.elbow.temperature),
    dbl(name, "Elbow/Vibration", m.elbow.vibration),
    dbl(name, "Elbow/Wear", m.elbow.wear),
  ],
  wrist: (name, m) => [
    dbl(name, "Wrist/Angle", m.wrist.angle),
    dbl(name, "Wrist/Temperature", m.wrist.temperature),
    dbl(name, "Wrist/Vibration", m.wrist.vibration),
  ],
  "end-effector": (name, m) => [
    dbl(name, "EndEffector/GripForce", m.endEffector.gripForce),
    dbl(name, "EndEffector/Temperature", m.endEffector.temperature),
    dbl(name, "EndEffector/CycleCount", m.endEffector.cycleCount),
  ],
  controller: (name, m) => [
    dbl(name, "Controller/CpuLoad", m.controller.cpuLoad),
    str(name, "Controller/ProgramStatus", m.controller.programStatus),
    dbl(name, "Controller/CalibrationOffset", m.controller.calibrationOffset),
    str(name, "Controller/ErrorCode", m.controller.errorCode),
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
  const offset = CITY_OFFSETS[city || "las-vegas"] || [0, 0];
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
  console.log(`Line ${lineIndex} → ${next} | ${machineNames.length} robot arms | subsystems: ${subsystems ? subsystems.join(",") : "all"} | ${ok} ok ${fail} fail`);
  return { nextLineIndex: next };
};
