import { IoTSiteWiseClient, BatchGetAssetPropertyValueCommand } from "@aws-sdk/client-iotsitewise";
import { LambdaClient, InvokeCommand } from "@aws-sdk/client-lambda";

const sitewise = new IoTSiteWiseClient({});
const lambda = new LambdaClient({});

const ALIAS_PREFIX = process.env.ALIAS_PREFIX || "v3";
const AGENT_FUNCTION_ARN = process.env.AGENT_FUNCTION_ARN || "";

const EXCAVATOR_ALIASES = [
  "Engine/Temperature", "Engine/RPM", "Engine/HighTemperatureAlarm",
  "Hydraulic/SystemPressure", "Engine/Fuel/Level",
  "Engine/Coolant/Temperature", "Engine/Coolant/Level",
  "Engine/Oil/Temperature", "Engine/Oil/Pressure",
  "Hydraulic/Fluid/Temperature", "Hydraulic/Fluid/Level",
];


async function discoverActiveMachines(): Promise<string[]> {
  // Probe all 20 excavators — return those with fresh data
  const machines: string[] = [];
  for (let i = 1; i <= 20; i++) {
    const name = `Excavator-${String(i).padStart(3, "0")}`;
    try {
      const res = await sitewise.send(new BatchGetAssetPropertyValueCommand({
        entries: [{ entryId: "e0", propertyAlias: `${ALIAS_PREFIX}/${name}/Engine/Temperature` }],
      }));
      const val = res.successEntries?.[0]?.assetPropertyValue;
      if (val) {
        // Check if data is fresh (within last 60 seconds)
        const ts = val.timestamp?.timeInSeconds || 0;
        if (Date.now() / 1000 - ts < 60) {
          machines.push(name);
        }
      }
    } catch {}
  }
  return machines;
}

async function readTelemetry(machineName: string): Promise<string | null> {
  const entries = EXCAVATOR_ALIASES.map((a, i) => ({
    entryId: `e${i}`,
    propertyAlias: `${ALIAS_PREFIX}/${machineName}/${a}`,
  }));

  try {
    const res = await sitewise.send(new BatchGetAssetPropertyValueCommand({ entries }));
    const values: Record<string, any> = {};
    let hasData = false;

    for (const s of res.successEntries || []) {
      const idx = parseInt(s.entryId!.replace("e", ""));
      const v = s.assetPropertyValue?.value;
      const val = v?.doubleValue ?? v?.booleanValue ?? v?.stringValue;
      if (val !== undefined) {
        values[EXCAVATOR_ALIASES[idx]] = val;
        hasData = true;
      }
    }

    if (!hasData) return null;

    const lines = [`${machineName}:`];
    for (const [k, v] of Object.entries(values)) {
      const name = k.split("/").pop();
      lines.push(`  ${name}: ${typeof v === "number" ? v.toFixed(1) : v}`);
    }
    return lines.join("\n");
  } catch {
    return null;
  }
}

export const handler = async () => {
  console.log("Predictive maintenance monitor triggered");

  // Discover which machines have fresh data (no Step Function check needed)
  const activeMachines = await discoverActiveMachines();
  if (activeMachines.length === 0) {
    console.log("No active machines with fresh data — skipping");
    return { statusCode: 200, body: "No active machines" };
  }

  console.log(`Found ${activeMachines.length} active machines: ${activeMachines.join(", ")}`);

  // Read full telemetry for all active machines
  const readings: string[] = [];
  for (const machine of activeMachines) {
    const telemetry = await readTelemetry(machine);
    if (telemetry) readings.push(telemetry);
  }

  if (readings.length === 0) {
    console.log("No telemetry data available");
    return { statusCode: 200, body: "No data" };
  }

  const prompt = `[ACTIVE MACHINES: ${activeMachines.join(", ")}]

You are a background predictive maintenance monitor running autonomously every 60 seconds. Analyze the following live telemetry and take action ONLY if there are actual issues:

${readings.join("\n\n")}

Rules:
- If a value is clearly in a dangerous range, create an alert using create_alert.
- Critical: engine temp >105°C, oil pressure <15 PSI, fuel <5%, hydraulic pressure <1200 PSI
- Warning: engine temp >95°C, oil pressure <22 PSI, fuel <15%, hydraulic pressure <1800 PSI
- For values approaching thresholds (within 10% of warning), create a "genai" severity alert with a predictive message.
- Do NOT create alerts for normal values. Most machines will be fine — only flag real problems.
- If everything is normal, respond with just: "All clear."
- Be extremely concise.`;

  console.log(`Invoking agent with ${readings.length} machine readings`);

  try {
    const fakeEvent = {
      requestContext: {
        connectionId: "predictive-maintenance-bg",
        domainName: "internal",
        stage: "prod",
      },
      body: JSON.stringify({ payload: { query: prompt } }),
    };

    await lambda.send(new InvokeCommand({
      FunctionName: AGENT_FUNCTION_ARN,
      InvocationType: "Event",
      Payload: Buffer.from(JSON.stringify(fakeEvent)),
    }));

    console.log("Agent invoked (async)");
    return { statusCode: 200, body: `Monitoring ${activeMachines.length} machines` };
  } catch (e: any) {
    console.error("Failed to invoke agent:", e.message);
    return { statusCode: 500, body: e.message };
  }
};
