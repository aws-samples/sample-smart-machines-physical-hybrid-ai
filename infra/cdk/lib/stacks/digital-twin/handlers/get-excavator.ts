import { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, GetCommand, PutCommand } from "@aws-sdk/lib-dynamodb";

const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const TABLE = process.env.TABLE_NAME!;

export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  const id = event.pathParameters?.id;
  if (!id) return res(400, { message: "Missing excavator id" });

  try {
    const result = await ddb.send(new GetCommand({ TableName: TABLE, Key: { id } }));

    if (!result.Item) {
      const item = { id, x: 0, y: 0, z: 0, yaw: 0, updatedAt: new Date().toISOString() };
      await ddb.send(new PutCommand({ TableName: TABLE, Item: item }));
      return res(200, item);
    }

    return res(200, result.Item);
  } catch (e: any) {
    console.error("GET failed:", e);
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
