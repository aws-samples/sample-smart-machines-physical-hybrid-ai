import { ApiGatewayManagementApiClient, PostToConnectionCommand } from "@aws-sdk/client-apigatewaymanagementapi";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, QueryCommand, PutCommand, UpdateCommand, GetCommand, ScanCommand, BatchWriteCommand } from "@aws-sdk/lib-dynamodb";
import { APIGatewayProxyWebsocketHandlerV2 } from "aws-lambda";
import { getDummyTickets } from "./dummy-tickets";

const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const TABLE = process.env.TICKETING_TABLE_NAME!;

async function send(api: ApiGatewayManagementApiClient, connectionId: string, data: any) {
  await api.send(new PostToConnectionCommand({ ConnectionId: connectionId, Data: JSON.stringify(data) }));
}

export const handler: APIGatewayProxyWebsocketHandlerV2 = async (event) => {
  const { connectionId, domainName, stage } = event.requestContext;
  const api = new ApiGatewayManagementApiClient({ endpoint: `https://${domainName}/${stage}` });
  const body = event.body ? JSON.parse(event.body) : {};
  const payload = body.payload || body;
  const action = payload.action || "list";
  const actionPayload = payload.payload || {};

  try {
    switch (action) {
      case "list": {
        const res = await ddb.send(new QueryCommand({
          TableName: TABLE,
          IndexName: "CreationTimeIndex",
          KeyConditionExpression: "entityType = :et",
          ExpressionAttributeValues: { ":et": "TICKET" },
          ScanIndexForward: false,
        }));
        await send(api, connectionId, { type: "ticketing_list", data: { tickets: res.Items || [] } });
        break;
      }

      case "create": {
        const ticketId = `ticket-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        const now = new Date().toISOString();
        const ticket = {
          ticketId,
          title: actionPayload.title,
          description: actionPayload.description || "",
          status: actionPayload.status || "open",
          priority: actionPayload.priority || "medium",
          category: actionPayload.category || "other",
          machineId: actionPayload.machineId || "",
          machineName: actionPayload.machineName || "",
          assignedTo: actionPayload.assignedTo,
          assignedToName: actionPayload.assignedToName,
          createdBy: actionPayload.createdBy,
          createdByName: actionPayload.createdByName,
          createdAt: now,
          updatedAt: now,
          tags: actionPayload.tags || [],
          entityType: "TICKET",
        };
        await ddb.send(new PutCommand({ TableName: TABLE, Item: ticket }));
        await send(api, connectionId, { type: "ticketing_created", data: { ticket } });
        break;
      }

      case "update": {
        const { ticketId, newNote, deleteNoteIndex, ...updates } = actionPayload;
        const now = new Date().toISOString();
        const exprs: string[] = ["#updatedAt = :updatedAt"];
        const names: Record<string, string> = { "#updatedAt": "updatedAt" };
        const vals: Record<string, any> = { ":updatedAt": now };
        const removes: string[] = [];

        if (deleteNoteIndex !== undefined) {
          removes.push(`#notes[${deleteNoteIndex}]`);
          names["#notes"] = "notes";
        } else if (newNote?.text) {
          exprs.push("#notes = list_append(if_not_exists(#notes, :empty), :note)");
          names["#notes"] = "notes";
          vals[":empty"] = [];
          vals[":note"] = [{ text: newNote.text, timestamp: now, author: newNote.author || "User" }];
        }

        if (updates.status === "resolved") {
          exprs.push("#resolvedAt = :resolvedAt");
          names["#resolvedAt"] = "resolvedAt";
          vals[":resolvedAt"] = now;
        }

        for (const [k, v] of Object.entries(updates)) {
          if (k !== "ticketId" && k !== "updatedAt" && v !== undefined) {
            exprs.push(`#${k} = :${k}`);
            names[`#${k}`] = k;
            vals[`:${k}`] = v;
          }
        }

        let expr = `SET ${exprs.join(", ")}`;
        if (removes.length) expr += ` REMOVE ${removes.join(", ")}`;

        const res = await ddb.send(new UpdateCommand({
          TableName: TABLE, Key: { ticketId },
          UpdateExpression: expr,
          ExpressionAttributeNames: names,
          ExpressionAttributeValues: Object.keys(vals).length ? vals : undefined,
          ReturnValues: "ALL_NEW",
        }));
        await send(api, connectionId, { type: "ticketing_updated", data: { ticket: res.Attributes } });
        break;
      }

      case "reset": {
        const scan = await ddb.send(new ScanCommand({
          TableName: TABLE,
          FilterExpression: "entityType = :et",
          ExpressionAttributeValues: { ":et": "TICKET" },
        }));
        const items = scan.Items || [];
        for (let i = 0; i < items.length; i += 25) {
          await ddb.send(new BatchWriteCommand({
            RequestItems: { [TABLE]: items.slice(i, i + 25).map((t: any) => ({ DeleteRequest: { Key: { ticketId: t.ticketId } } })) },
          }));
        }
        const seeds = getDummyTickets();
        await Promise.all(seeds.map((t) => ddb.send(new PutCommand({ TableName: TABLE, Item: t }))));

        const list = await ddb.send(new QueryCommand({
          TableName: TABLE, IndexName: "CreationTimeIndex",
          KeyConditionExpression: "entityType = :et",
          ExpressionAttributeValues: { ":et": "TICKET" },
          ScanIndexForward: false,
        }));
        await send(api, connectionId, { type: "ticketing_list", data: { tickets: list.Items || [] } });
        break;
      }

      default:
        await send(api, connectionId, { type: "ticketing_error", data: { message: `Unknown action: ${action}` } });
    }

    return { statusCode: 200, body: "OK" };
  } catch (e: any) {
    console.error("ticketing error:", e);
    await send(api, connectionId, { type: "ticketing_error", data: { message: e.message } });
    return { statusCode: 500, body: e.message };
  }
};
