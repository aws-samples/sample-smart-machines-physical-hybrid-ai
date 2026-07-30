import { LambdaClient, InvokeCommand } from "@aws-sdk/client-lambda";
import { APIGatewayProxyWebsocketHandlerV2 } from "aws-lambda";

const lambda = new LambdaClient({});
const VOICE_AGENT_ARN = process.env.VOICE_AGENT_ARN!;

export const handler: APIGatewayProxyWebsocketHandlerV2 = async (event) => {
  await lambda.send(new InvokeCommand({
    FunctionName: VOICE_AGENT_ARN,
    InvocationType: "Event",
    Payload: JSON.stringify(event),
  }));

  return { statusCode: 200, body: "OK" };
};
