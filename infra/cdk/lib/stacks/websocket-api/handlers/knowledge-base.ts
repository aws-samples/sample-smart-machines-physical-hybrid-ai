import { ApiGatewayManagementApiClient, PostToConnectionCommand } from "@aws-sdk/client-apigatewaymanagementapi";
import { BedrockAgentRuntimeClient, RetrieveAndGenerateCommand, RetrieveCommand } from "@aws-sdk/client-bedrock-agent-runtime";
import { APIGatewayProxyWebsocketHandlerV2 } from "aws-lambda";

const bedrockAgent = new BedrockAgentRuntimeClient({});
const KB_ID = process.env.KNOWLEDGE_BASE_ID!;
const MODEL_ARN = process.env.MODEL_ARN || "arn:aws:bedrock:us-east-1::foundation-model/anthropic.claude-3-haiku-20240307-v1:0";

async function send(api: ApiGatewayManagementApiClient, connectionId: string, data: any) {
  await api.send(new PostToConnectionCommand({ ConnectionId: connectionId, Data: JSON.stringify(data) }));
}

export const handler: APIGatewayProxyWebsocketHandlerV2 = async (event) => {
  const { connectionId, domainName, stage } = event.requestContext;
  const api = new ApiGatewayManagementApiClient({ endpoint: `https://${domainName}/${stage}` });
  const body = event.body ? JSON.parse(event.body) : {};
  const payload = body.payload || {};
  const query = payload.query || payload.message;
  const sessionId = payload.sessionId;

  if (!query) {
    await send(api, connectionId, { type: "kb_error", error: "query is required" });
    return { statusCode: 400, body: "query required" };
  }

  try {
    // First, retrieve relevant sources
    const retrieveRes = await bedrockAgent.send(new RetrieveCommand({
      knowledgeBaseId: KB_ID,
      retrievalQuery: { text: query },
      retrievalConfiguration: {
        vectorSearchConfiguration: { numberOfResults: 5 },
      },
    }));

    const sources = (retrieveRes.retrievalResults || [])
      .filter((r) => r.content?.text && (r.score || 0) > 0.3)
      .map((r) => ({
        text: r.content!.text!.substring(0, 500),
        score: r.score || 0,
        uri: r.location?.s3Location?.uri || "",
        source: (r.location?.s3Location?.uri || "").split("/").pop() || "Unknown",
      }));

    // Send sources immediately so frontend can show them
    await send(api, connectionId, {
      type: "kb_sources",
      data: { sources, query },
    });

    // Then, generate answer using RetrieveAndGenerate
    const ragRes = await bedrockAgent.send(new RetrieveAndGenerateCommand({
      input: { text: query },
      retrieveAndGenerateConfiguration: {
        type: "KNOWLEDGE_BASE",
        knowledgeBaseConfiguration: {
          knowledgeBaseId: KB_ID,
          modelArn: MODEL_ARN,
          retrievalConfiguration: {
            vectorSearchConfiguration: { numberOfResults: 5 },
          },
        },
      },
      ...(sessionId ? { sessionId } : {}),
    }));

    const answer = ragRes.output?.text || "No answer generated.";
    const ragSessionId = ragRes.sessionId;

    // Extract citations
    const citations = (ragRes.citations || []).flatMap((c) =>
      (c.retrievedReferences || []).map((ref) => ({
        text: ref.content?.text?.substring(0, 300) || "",
        uri: ref.location?.s3Location?.uri || "",
        source: (ref.location?.s3Location?.uri || "").split("/").pop() || "Unknown",
      })),
    );

    await send(api, connectionId, {
      type: "kb_answer",
      data: {
        answer,
        citations,
        sessionId: ragSessionId,
        query,
      },
    });

    return { statusCode: 200, body: "OK" };
  } catch (e: any) {
    console.error("knowledge_base error:", e);
    await send(api, connectionId, { type: "kb_error", error: e.message });
    return { statusCode: 500, body: e.message };
  }
};
