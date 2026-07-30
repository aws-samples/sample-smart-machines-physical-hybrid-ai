import { LambdaClient, InvokeCommand } from "@aws-sdk/client-lambda";
import { APIGatewayProxyWebsocketHandlerV2 } from "aws-lambda";

const lambda = new LambdaClient({});
const SCENARIO_AGENT_ARN = process.env.SCENARIO_AGENT_ARN!;

export const handler: APIGatewayProxyWebsocketHandlerV2 = async (event) => {
  const { connectionId, domainName, stage } = event.requestContext;

  await lambda.send(new InvokeCommand({
    FunctionName: SCENARIO_AGENT_ARN,
    InvocationType: "Event",
    Payload: JSON.stringify(event),
  }));

  return { statusCode: 200, body: "OK" };
};
