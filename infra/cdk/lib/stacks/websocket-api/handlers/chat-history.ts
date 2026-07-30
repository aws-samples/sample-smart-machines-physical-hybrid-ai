import { ApiGatewayManagementApiClient, PostToConnectionCommand } from "@aws-sdk/client-apigatewaymanagementapi";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, PutCommand, QueryCommand, DeleteCommand, BatchWriteCommand } from "@aws-sdk/lib-dynamodb";
import { APIGatewayProxyWebsocketHandlerV2 } from "aws-lambda";

import { randomUUID } from "crypto";

const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const TABLE = process.env.CHAT_HISTORY_TABLE!;

export const handler: APIGatewayProxyWebsocketHandlerV2 = async (event) => {
  const { connectionId, domainName, stage } = event.requestContext;
  const api = new ApiGatewayManagementApiClient({ endpoint: `https://${domainName}/${stage}` });
  const body = event.body ? JSON.parse(event.body) : {};
  const payload = body.payload || {};
  const operation = payload.operation;

  // userId from authorizer context
  const userId = (event.requestContext as any).authorizer?.userId || "anonymous";

  try {
    if (operation === "list") {
      const chatType = payload.chatType || "all";
      const res = await ddb.send(new QueryCommand({
        TableName: TABLE,
        KeyConditionExpression: chatType === "all"
          ? "userId = :uid"
          : "userId = :uid AND begins_with(chatId, :prefix)",
        ExpressionAttributeValues: chatType === "all"
          ? { ":uid": userId }
          : { ":uid": userId, ":prefix": `${chatType}#` },
        ScanIndexForward: false,
      }));

      await send(api, connectionId, {
        type: "chat_history_list",
        data: { chats: res.Items || [] },
      });

    } else if (operation === "save") {
      const { chatType, title, messages, chatId: existingChatId } = payload;
      const chatId = existingChatId || `${chatType}#${randomUUID()}`;

      await ddb.send(new PutCommand({
        TableName: TABLE,
        Item: {
          userId,
          chatId,
          chatType,
          title: title || messages?.[0]?.content?.slice(0, 60) || "Untitled",
          messages,
          createdAt: new Date().toISOString(),
          messageCount: messages?.length || 0,
        },
      }));

      await send(api, connectionId, {
        type: "chat_history_saved",
        data: { chatId, chatType },
      });

    } else if (operation === "load") {
      const chatId = payload.chatId;
      const res = await ddb.send(new QueryCommand({
        TableName: TABLE,
        KeyConditionExpression: "userId = :uid AND chatId = :cid",
        ExpressionAttributeValues: { ":uid": userId, ":cid": chatId },
      }));
      const chat = res.Items?.[0];
      await send(api, connectionId, {
        type: "chat_history_loaded",
        data: chat || { chatId, messages: [], chatType: "unknown" },
      });

    } else if (operation === "delete_all") {
      const chatType = payload.chatType;
      const res = await ddb.send(new QueryCommand({
        TableName: TABLE,
        KeyConditionExpression: chatType
          ? "userId = :uid AND begins_with(chatId, :prefix)"
          : "userId = :uid",
        ExpressionAttributeValues: chatType
          ? { ":uid": userId, ":prefix": `${chatType}#` }
          : { ":uid": userId },
        ProjectionExpression: "userId, chatId",
      }));

      const items = res.Items || [];
      // BatchWrite in groups of 25
      for (let i = 0; i < items.length; i += 25) {
        await ddb.send(new BatchWriteCommand({
          RequestItems: {
            [TABLE]: items.slice(i, i + 25).map((item) => ({
              DeleteRequest: { Key: { userId: item.userId, chatId: item.chatId } },
            })),
          },
        }));
      }

      await send(api, connectionId, {
        type: "chat_history_deleted",
        data: { deleted: items.length, chatType: chatType || "all" },
      });

    } else {
      await send(api, connectionId, { type: "chat_history_error", data: { error: `Unknown operation: ${operation}` } });
    }

    return { statusCode: 200, body: "OK" };
  } catch (e: any) {
    console.error("chat_history error:", e);
    await send(api, connectionId, { type: "chat_history_error", data: { error: e.message } });
    return { statusCode: 500, body: e.message };
  }
};

async function send(api: ApiGatewayManagementApiClient, connectionId: string, data: any) {
  await api.send(new PostToConnectionCommand({ ConnectionId: connectionId, Data: JSON.stringify(data) }));
}
