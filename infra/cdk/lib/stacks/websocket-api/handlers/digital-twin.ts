import { APIGatewayProxyHandler } from "aws-lambda";
import { IoTDataPlaneClient, PublishCommand } from "@aws-sdk/client-iot-data-plane";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, GetCommand, PutCommand } from "@aws-sdk/lib-dynamodb";

const iot = new IoTDataPlaneClient({ region: process.env.AWS_REGION });
const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const TOPIC = "motor/cmd";
const TABLE = process.env.TWIN_TABLE!;
const ID = "excavator-1";

// Movement deltas per command tick (called every 200ms from frontend hold)
const DELTAS: Record<string, { dx?: number; dy?: number; dz?: number; dyaw?: number }> = {
  f:    { dx: -50 },
  b:    { dx: 50 },
  l:    { dyaw: -2 },
  r:    { dyaw: 2 },
  rotl: { dyaw: -2 },
  rotr: { dyaw: 2 },
  armu: { dz: 3 },
  armd: { dz: -3 },
};

async function updateTwin(delta: { dx?: number; dy?: number; dz?: number; dyaw?: number }) {
  const result = await ddb.send(new GetCommand({ TableName: TABLE, Key: { id: ID } }));
  const cur = result.Item ?? { id: ID, x: 0, y: 0, z: 0, yaw: 0 };
  const next = {
    id: ID,
    x: (cur.x ?? 0) + (delta.dx ?? 0),
    y: (cur.y ?? 0) + (delta.dy ?? 0),
    z: Math.max(0, (cur.z ?? 0) + (delta.dz ?? 0)),
    yaw: (cur.yaw ?? 0) + (delta.dyaw ?? 0),
    updatedAt: new Date().toISOString(),
  };
  await ddb.send(new PutCommand({ TableName: TABLE, Item: next }));
}

export const handler: APIGatewayProxyHandler = async (event) => {
  try {
    const body = JSON.parse(event.body || "{}");
    const cmd = body.payload?.command as string;
    if (!cmd) return { statusCode: 400, body: "Missing command" };

    // Reset to origin
    if (cmd === "reset") {
      await ddb.send(new PutCommand({
        TableName: TABLE,
        Item: { id: ID, x: -150, y: 0, z: 0, yaw: 104, updatedAt: new Date().toISOString() },
      }));
      return { statusCode: 200, body: "Reset" };
    }

    // Publish MQTT
    await iot.send(new PublishCommand({
      topic: TOPIC,
      payload: new TextEncoder().encode(cmd),
      qos: 0,
    }));

    // Update twin state if this command has a delta
    const delta = DELTAS[cmd];
    if (delta) await updateTwin(delta);

    return { statusCode: 200, body: "OK" };
  } catch (e: any) {
    console.error("Digital twin handler failed:", e);
    return { statusCode: 500, body: e.message };
  }
};
