import { S3Client, GetObjectCommand } from "@aws-sdk/client-s3";
import {
  IoTSiteWiseClient,
  BatchPutAssetPropertyValueCommand,
  PutAssetPropertyValueEntry,
} from "@aws-sdk/client-iotsitewise";

const s3 = new S3Client({});
const sitewise = new IoTSiteWiseClient({});
const ALIAS_PREFIX = process.env.ALIAS_PREFIX || "v3";

/**
 * Field mappings: JSON path in JSONL → SiteWise alias path.
 * Loaded from FIELD_MAP env var as JSON string.
 * Example: [["engine.rpm", "Engine/RPM", "double"], ["engine.temperature", "Engine/Temperature", "double"]]
 */
const FIELD_MAP: [string, string, string][] = JSON.parse(process.env.FIELD_MAP || "[]");

interface SimulationEvent {
  machineNames: string[];
  lineIndex: number;
  bucketName: string;
  city: string | null;
}

const CITY_OFFSETS: Record<string, [number, number]> = {
  "las-vegas": [0, 0], "hannover": [124.92, 16.27], "madrid": [111.48, 4.32],
  "sydney": [266.39, -69.97], "dubai": [170.45, -10.90], "tokyo": [254.87, -0.42],
  "london": [115.06, 15.41],
  "stockholm": [133.25, 23.23],
  "amsterdam": [120.08, 16.27],
  "milano": [124.37, 9.36],
};

let entryCounter = 0;

function ts() {
  const now = Date.now();
  return { timeInSeconds: Math.floor(now / 1000), offsetInNanos: (now % 1000) * 1e6 };
}

function getNestedValue(obj: any, path: string): any {
  return path.split(".").reduce((o, k) => o?.[k], obj);
}

function makeEntry(machine: string, aliasPath: string, value: any, type: string): PutAssetPropertyValueEntry {
  const propertyAlias = `${ALIAS_PREFIX}/${machine}/${aliasPath}`;
  let propertyValue: any;
  if (type === "double") propertyValue = { doubleValue: typeof value === "number" ? value : parseFloat(value) || 0 };
  else if (type === "integer") propertyValue = { integerValue: typeof value === "number" ? Math.round(value) : parseInt(value) || 0 };
  else if (type === "boolean") propertyValue = { booleanValue: !!value };
  else propertyValue = { stringValue: String(value ?? "") };

  return {
    entryId: `e${entryCounter++}`,
    propertyAlias,
    propertyValues: [{ value: propertyValue, timestamp: ts() }],
  };
}

async function readLine(bucket: string, key: string, line: number): Promise<any> {
  const res = await s3.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
  const body = await res.Body?.transformToString();
  if (!body) throw new Error(`Empty file: ${key}`);
  const lines = body.trim().split("\n");
  return JSON.parse(lines[line % lines.length]);
}

export const handler = async (event: SimulationEvent) => {
  const { machineNames, lineIndex, bucketName, city } = event;
  const offset = CITY_OFFSETS[city || "las-vegas"] || [0, 0];
  let ok = 0, fail = 0;
  entryCounter = 0;

  for (const name of machineNames) {
    const key = `simulation-data/${name.toLowerCase()}.jsonl`;
    const metrics = await readLine(bucketName, key, lineIndex);

    const entries: PutAssetPropertyValueEntry[] = [];

    // Location with city offset
    if (metrics.location) {
      let loc = metrics.location;
      if (offset[0] !== 0 || offset[1] !== 0) {
        const parts = loc.split(",").map((s: string) => parseFloat(s.trim()));
        if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
          loc = `${(parts[0] + offset[1]).toFixed(8)}, ${(parts[1] + offset[0]).toFixed(8)}`;
        }
      }
      entries.push(makeEntry(name, "Location", loc, "string"));
    }

    // Map all fields
    for (const [jsonPath, aliasPath, type] of FIELD_MAP) {
      const value = getNestedValue(metrics, jsonPath);
      if (value !== undefined && value !== null) {
        entries.push(makeEntry(name, aliasPath, value, type));
      }
    }

    // Batch in groups of 10
    for (let i = 0; i < entries.length; i += 10) {
      try {
        const res = await sitewise.send(new BatchPutAssetPropertyValueCommand({ entries: entries.slice(i, i + 10) }));
        if (res.errorEntries?.length) { fail++; console.error(`${name} errors:`, JSON.stringify(res.errorEntries)); }
        else ok++;
      } catch (e) { fail++; console.error(`${name} failed:`, e); }
    }
  }

  const totalLines = 720;
  const next = lineIndex + 1 >= totalLines ? 0 : lineIndex + 1;
  console.log(`Line ${lineIndex} → ${next} | ${machineNames.length} machines | ${ok} ok ${fail} fail`);
  return { nextLineIndex: next };
};
