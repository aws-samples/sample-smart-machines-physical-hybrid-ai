import { LambdaClient, InvokeCommand } from "@aws-sdk/client-lambda";
import { APIGatewayProxyWebsocketHandlerV2 } from "aws-lambda";

const lambda = new LambdaClient({});
const AGENT_FUNCTION_ARN = process.env.AGENT_FUNCTION_ARN!;

export const handler: APIGatewayProxyWebsocketHandlerV2 = async (event) => {
  await lambda.send(new InvokeCommand({
    FunctionName: AGENT_FUNCTION_ARN,
    InvocationType: "Event",
    Payload: JSON.stringify(event),
  }));

  return { statusCode: 200, body: "OK" };
};
