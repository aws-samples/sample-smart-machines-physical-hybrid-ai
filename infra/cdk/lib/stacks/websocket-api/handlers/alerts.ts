import { ApiGatewayManagementApiClient, PostToConnectionCommand } from "@aws-sdk/client-apigatewaymanagementapi";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, ScanCommand, QueryCommand, UpdateCommand, BatchWriteCommand, PutCommand } from "@aws-sdk/lib-dynamodb";
import { APIGatewayProxyWebsocketHandlerV2 } from "aws-lambda";
import { seedAlerts } from "./seed-alerts";

const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const TABLE = process.env.ALERTS_TABLE_NAME || "";

async function send(api: ApiGatewayManagementApiClient, connectionId: string, data: any) {
  await api.send(new PostToConnectionCommand({ ConnectionId: connectionId, Data: JSON.stringify(data) }));
}

export const handler: APIGatewayProxyWebsocketHandlerV2 = async (event) => {
  const { connectionId, domainName, stage } = event.requestContext;
  const api = new ApiGatewayManagementApiClient({ endpoint: `https://${domainName}/${stage}` });
  const body = event.body ? JSON.parse(event.body) : {};
  const payload = body.payload || body;
  const action = payload.action || "list";

  try {
    let alerts: any[] = [];

    if (action === "list") {
      if (payload.machineId) {
        const res = await ddb.send(new QueryCommand({
          TableName: TABLE,
          KeyConditionExpression: "machineId = :m",
          ExpressionAttributeValues: { ":m": payload.machineId },
          ScanIndexForward: false,
        }));
        alerts = res.Items || [];
      } else {
        const res = await ddb.send(new ScanCommand({ TableName: TABLE }));
        alerts = (res.Items || []).sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
      }
    } else if (action === "query" && payload.severity) {
      const res = await ddb.send(new QueryCommand({
        TableName: TABLE,
        IndexName: "SeverityTimestampIndex",
        KeyConditionExpression: "severity = :s",
        ExpressionAttributeValues: { ":s": payload.severity },
        ScanIndexForward: false,
      }));
      alerts = res.Items || [];
    } else if (action === "acknowledge" && payload.machineId && payload.alertId && payload.timestamp) {
      await ddb.send(new UpdateCommand({
        TableName: TABLE,
        Key: { machineId: payload.machineId, "timestamp#id": `${payload.timestamp}#${payload.alertId}` },
        UpdateExpression: "SET acknowledged = :ack",
        ExpressionAttributeValues: { ":ack": true },
      }));
      const res = await ddb.send(new ScanCommand({ TableName: TABLE }));
      alerts = (res.Items || []).sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    } else if (action === "reset") {
      // Delete all existing
      const scan = await ddb.send(new ScanCommand({ TableName: TABLE }));
      const items = scan.Items || [];
      for (let i = 0; i < items.length; i += 25) {
        await ddb.send(new BatchWriteCommand({
          RequestItems: { [TABLE]: items.slice(i, i + 25).map((a: any) => ({ DeleteRequest: { Key: { machineId: a.machineId, "timestamp#id": a["timestamp#id"] } } })) },
        }));
      }
      // Insert seeds
      await Promise.all(seedAlerts.map((a) => ddb.send(new PutCommand({ TableName: TABLE, Item: a }))));
      const res = await ddb.send(new ScanCommand({ TableName: TABLE }));
      alerts = (res.Items || []).sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    }

    await send(api, connectionId, { type: "alerts_list", data: { alerts } });
    return { statusCode: 200, body: "OK" };
  } catch (e: any) {
    console.error("alerts error:", e);
    await send(api, connectionId, { type: "alerts_error", data: { message: e.message } });
    return { statusCode: 500, body: e.message };
  }
};
