import { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, QueryCommand } from "@aws-sdk/lib-dynamodb";

const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const TABLE = process.env.SENSOR_TABLE!;

export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  const topic = event.pathParameters?.topic;
  if (!topic) return res(400, { message: "Missing topic" });

  const limit = parseInt(event.queryStringParameters?.limit || "50");
  const decodedTopic = `sensor/${decodeURIComponent(topic)}`;

  try {
    const result = await ddb.send(new QueryCommand({
      TableName: TABLE,
      KeyConditionExpression: "topic = :t",
      ExpressionAttributeValues: { ":t": decodedTopic },
      ScanIndexForward: false,
      Limit: limit,
    }));

    return res(200, { topic: decodedTopic, count: result.Items?.length || 0, data: result.Items || [] });
  } catch (e: any) {
    console.error("Query failed:", e);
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
