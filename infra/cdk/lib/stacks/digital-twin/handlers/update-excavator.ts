import { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, GetCommand, PutCommand } from "@aws-sdk/lib-dynamodb";

const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const TABLE = process.env.TABLE_NAME!;

type State = { id: string; x: number; y: number; z: number; yaw: number; updatedAt: string };

export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  const id = event.pathParameters?.id;
  if (!id) return res(400, { message: "Missing excavator id" });
  if (!event.body) return res(400, { message: "Missing request body" });

  try {
    const body = JSON.parse(event.body) as Partial<State> & { dx?: number; dy?: number; dz?: number; dyaw?: number };

    const result = await ddb.send(new GetCommand({ TableName: TABLE, Key: { id } }));
    const current: State = (result.Item as State) ?? { id, x: 0, y: 0, z: 0, yaw: 0, updatedAt: new Date().toISOString() };

    const next: State = {
      id,
      x: typeof body.x === "number" ? body.x : current.x + (body.dx ?? 0),
      y: typeof body.y === "number" ? body.y : current.y + (body.dy ?? 0),
      z: typeof body.z === "number" ? body.z : current.z + (body.dz ?? 0),
      yaw: typeof body.yaw === "number" ? body.yaw : current.yaw + (body.dyaw ?? 0),
      updatedAt: new Date().toISOString(),
    };

    await ddb.send(new PutCommand({ TableName: TABLE, Item: next }));
    return res(200, next);
  } catch (e: any) {
    console.error("POST failed:", e);
    return res(500, { message: "Internal server error" });
  }
};

function res(statusCode: number, body: unknown): APIGatewayProxyResult {
  return {
    statusCode,
    headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
    body: JSON.stringify(body),
  };
}
