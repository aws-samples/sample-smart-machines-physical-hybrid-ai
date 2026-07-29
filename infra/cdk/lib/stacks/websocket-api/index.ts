import * as cdk from "aws-cdk-lib";
import { CfnOutput, Duration, Fn, StackProps } from "aws-cdk-lib";
import { WebSocketApi, WebSocketStage } from "aws-cdk-lib/aws-apigatewayv2";
import { WebSocketLambdaIntegration } from "aws-cdk-lib/aws-apigatewayv2-integrations";
import { CfnAuthorizer } from "aws-cdk-lib/aws-apigatewayv2";
import { Effect, PolicyStatement, ServicePrincipal } from "aws-cdk-lib/aws-iam";
import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs";
import { Runtime } from "aws-cdk-lib/aws-lambda";
import { Construct } from "constructs";
import { Stack } from "../../common/stack";
import * as path from "path";

interface WebSocketApiStackProps extends StackProps {
  userPoolId: string;
  userPoolClientId: string;
  excavatorStateMachineArn: string;
  robotArmStateMachineArn: string;
  evStateMachineArn: string;
  aliasPrefix: string;
  knowledgeBaseId: string;
  agentFunctionArn: string;
  scenarioAgentFunctionArn: string;
  chatHistoryTableName: string;
  ticketingTableName: string;
  alertsTableName: string;
  voiceAgentFunctionArn: string;
  twinTableName: string;
  truckStateMachineArn: string;
  tankTruckStateMachineArn: string;
  generatorStateMachineArn: string;
  pumpStateMachineArn: string;
  printerStateMachineArn: string;
  predictiveMaintenanceStateMachineArn: string;
  simulatorBucketName: string;
  userOverridesTableName: string;
}

export class WebSocketApiStack extends Stack {
  public readonly url: string;

  constructor(scope: Construct, id: string, props: WebSocketApiStackProps) {
    super(scope, id, props);

    const handlersDir = path.join(__dirname, "handlers");
    const authEnv = { USER_POOL_ID: props.userPoolId, USER_POOL_CLIENT_ID: props.userPoolClientId };

    const mkFn = (name: string, file: string, env?: Record<string, string>, timeout?: Duration, memorySize?: number) =>
      new NodejsFunction(this, name, {
        entry: path.join(handlersDir, file),
        handler: "handler",
        runtime: Runtime.NODEJS_20_X,
        timeout: timeout ?? Duration.seconds(10),
        memorySize: memorySize ?? 128,
        environment: env,
      });

    const authorizerFn = mkFn("Authorizer", "authorizer.ts", authEnv);
    const connectFn = mkFn("Connect", "connect.ts");
    const disconnectFn = mkFn("Disconnect", "disconnect.ts");
    const defaultFn = mkFn("Default", "default.ts");
    const machineDataFn = mkFn("MachineData", "machine-data.ts", { ALIAS_PREFIX: props.aliasPrefix, THRESHOLDS_BUCKET: props.simulatorBucketName, USER_OVERRIDES_TABLE: props.userOverridesTableName }, Duration.minutes(2), 1024);
    const resetSimFn = mkFn("ResetSim", "reset-simulator.ts", { EXCAVATOR_STATE_MACHINE_ARN: props.excavatorStateMachineArn, ROBOT_ARM_STATE_MACHINE_ARN: props.robotArmStateMachineArn, EV_STATE_MACHINE_ARN: props.evStateMachineArn, TRUCK_STATE_MACHINE_ARN: props.truckStateMachineArn, TANK_TRUCK_STATE_MACHINE_ARN: props.tankTruckStateMachineArn, GENERATOR_STATE_MACHINE_ARN: props.generatorStateMachineArn, PUMP_STATE_MACHINE_ARN: props.pumpStateMachineArn, PRINTER_STATE_MACHINE_ARN: props.printerStateMachineArn, PREDICTIVE_MAINTENANCE_STATE_MACHINE_ARN: props.predictiveMaintenanceStateMachineArn }, Duration.seconds(30));
    const kbFn = mkFn("KnowledgeBase", "knowledge-base.ts", { KNOWLEDGE_BASE_ID: props.knowledgeBaseId }, Duration.seconds(30), 256);
    const assistantFn = mkFn("Assistant", "assistant.ts", { AGENT_FUNCTION_ARN: props.agentFunctionArn }, Duration.seconds(10));
    const scenarioFn = mkFn("Scenario", "scenario.ts", { SCENARIO_AGENT_ARN: props.scenarioAgentFunctionArn }, Duration.seconds(10));
    const chatHistoryFn = mkFn("ChatHistory", "chat-history.ts", { CHAT_HISTORY_TABLE: props.chatHistoryTableName }, Duration.seconds(10));
    const ticketingFn = mkFn("Ticketing", "ticketing.ts", { TICKETING_TABLE_NAME: props.ticketingTableName }, Duration.seconds(10));
    const alertsFn = mkFn("Alerts", "alerts.ts", { ALERTS_TABLE_NAME: props.alertsTableName }, Duration.seconds(10));
    const digitalTwinFn = mkFn("DigitalTwin", "digital-twin.ts", { IOT_ENDPOINT: "a2tqj03hti0y8k-ats.iot.us-east-1.amazonaws.com", TWIN_TABLE: props.twinTableName }, Duration.seconds(10));
    const voiceControlFn = mkFn("VoiceControl", "voice-control.ts", { VOICE_AGENT_ARN: props.voiceAgentFunctionArn }, Duration.seconds(10));
    const sendEmailFn = mkFn("SendEmail", "send-email.ts", { FROM_EMAIL: "no-reply@smartmachines.aws.dev" }, Duration.seconds(10));

    // SiteWise read permissions
    machineDataFn.addToRolePolicy(new PolicyStatement({
      effect: Effect.ALLOW,
      actions: ["iotsitewise:BatchGetAssetPropertyValue", "iotsitewise:GetAssetPropertyValue"],
      resources: ["*"], // TODO: scope to specific resource ARNs for production,
    }));

    // S3 read/write for thresholds
    machineDataFn.addToRolePolicy(new PolicyStatement({
      effect: Effect.ALLOW,
      actions: ["s3:GetObject", "s3:PutObject"],
      resources: [`arn:aws:s3:::${props.simulatorBucketName}/thresholds.json`],
    }));

    // DynamoDB for per-user overrides and preferences
    machineDataFn.addToRolePolicy(new PolicyStatement({
      effect: Effect.ALLOW,
      actions: ["dynamodb:Query", "dynamodb:GetItem", "dynamodb:PutItem", "dynamodb:BatchWriteItem"],
      resources: [`arn:aws:dynamodb:${this.region}:${this.account}:table/${props.userOverridesTableName}`],
    }));
    // KVS frame analysis: S3 put + Lambda invoke + KMS
    machineDataFn.addToRolePolicy(new PolicyStatement({
      effect: Effect.ALLOW,
      actions: ["s3:PutObject"],
      resources: [`arn:aws:s3:::${this.projectId}-kvs-agent-assets-${this.account}/*`],
    }));
    machineDataFn.addToRolePolicy(new PolicyStatement({
      effect: Effect.ALLOW,
      actions: ["kms:GenerateDataKey", "kms:Decrypt"],
      resources: [`arn:aws:kms:${this.region}:${this.account}:key/*`],
    }));
    machineDataFn.addToRolePolicy(new PolicyStatement({
      effect: Effect.ALLOW,
      actions: ["lambda:InvokeFunction"],
      resources: [`arn:aws:lambda:${this.region}:${this.account}:function:dev-smart-mach-v3-kvs-invoke-lambda`],
    }));

    // Lambda invoke permission for assistant → agent
    assistantFn.addToRolePolicy(new PolicyStatement({
      effect: Effect.ALLOW,
      actions: ["lambda:InvokeFunction"],
      resources: [props.agentFunctionArn],
    }));

    // Lambda invoke permission for scenario → scenario agent
    scenarioFn.addToRolePolicy(new PolicyStatement({
      effect: Effect.ALLOW,
      actions: ["lambda:InvokeFunction"],
      resources: [props.scenarioAgentFunctionArn],
    }));

    // DynamoDB permissions for chat history
    chatHistoryFn.addToRolePolicy(new PolicyStatement({
      effect: Effect.ALLOW,
      actions: ["dynamodb:PutItem", "dynamodb:Query", "dynamodb:DeleteItem", "dynamodb:BatchWriteItem"],
      resources: [`arn:aws:dynamodb:${this.region}:${this.account}:table/${props.chatHistoryTableName}`],
    }));

    // DynamoDB permissions for alerts
    alertsFn.addToRolePolicy(new PolicyStatement({
      effect: Effect.ALLOW,
      actions: ["dynamodb:PutItem", "dynamodb:Query", "dynamodb:UpdateItem", "dynamodb:Scan", "dynamodb:BatchWriteItem"],
      resources: [
        `arn:aws:dynamodb:${this.region}:${this.account}:table/${props.alertsTableName}`,
        `arn:aws:dynamodb:${this.region}:${this.account}:table/${props.alertsTableName}/index/*`,
      ],
    }));

    // DynamoDB permissions for ticketing
    ticketingFn.addToRolePolicy(new PolicyStatement({
      effect: Effect.ALLOW,
      actions: ["dynamodb:PutItem", "dynamodb:Query", "dynamodb:GetItem", "dynamodb:UpdateItem", "dynamodb:DeleteItem", "dynamodb:Scan", "dynamodb:BatchWriteItem"],
      resources: [
        `arn:aws:dynamodb:${this.region}:${this.account}:table/${props.ticketingTableName}`,
        `arn:aws:dynamodb:${this.region}:${this.account}:table/${props.ticketingTableName}/index/*`,
      ],
    }));

    // SES send for email handler
    sendEmailFn.addToRolePolicy(new PolicyStatement({
      effect: Effect.ALLOW,
      actions: ["ses:SendEmail", "ses:SendRawEmail"],
      resources: ["*"], // TODO: scope to specific resource ARNs for production,
    }));

    // IoT publish + DynamoDB for digital twin
    digitalTwinFn.addToRolePolicy(new PolicyStatement({
      effect: Effect.ALLOW,
      actions: ["iot:Publish"],
      resources: [`arn:aws:iot:${this.region}:${this.account}:topic/motor/*`],
    }));
    digitalTwinFn.addToRolePolicy(new PolicyStatement({
      effect: Effect.ALLOW,
      actions: ["dynamodb:GetItem", "dynamodb:PutItem"],
      resources: [`arn:aws:dynamodb:${this.region}:${this.account}:table/${props.twinTableName}`],
    }));

    // Voice control agent invoke
    voiceControlFn.addToRolePolicy(new PolicyStatement({
      effect: Effect.ALLOW,
      actions: ["lambda:InvokeFunction"],
      resources: [props.voiceAgentFunctionArn],
    }));

    // Bedrock KB permissions
    kbFn.addToRolePolicy(new PolicyStatement({
      effect: Effect.ALLOW,
      actions: ["bedrock:Retrieve", "bedrock:RetrieveAndGenerate", "bedrock:InvokeModel"],
      resources: ["*"], // TODO: scope to specific resource ARNs for production,
    }));
    resetSimFn.addToRolePolicy(new PolicyStatement({
      actions: ["states:ListExecutions", "states:DescribeExecution", "states:StopExecution", "states:StartExecution"],
      resources: ["*"], // TODO: scope to specific resource ARNs for production,
    }));

    // WebSocket API
    const api = new WebSocketApi(this, "Api", {
      routeSelectionExpression: "$request.body.action",
      connectRouteOptions: { integration: new WebSocketLambdaIntegration("ConnectInt", connectFn) },
      disconnectRouteOptions: { integration: new WebSocketLambdaIntegration("DisconnectInt", disconnectFn) },
      defaultRouteOptions: { integration: new WebSocketLambdaIntegration("DefaultInt", defaultFn) },
    });

    api.addRoute("machine_data", { integration: new WebSocketLambdaIntegration("MachineDataInt", machineDataFn) });
    api.addRoute("reset_simulator", { integration: new WebSocketLambdaIntegration("ResetSimInt", resetSimFn) });
    api.addRoute("knowledge_base", { integration: new WebSocketLambdaIntegration("KBInt", kbFn) });
    api.addRoute("assistant", { integration: new WebSocketLambdaIntegration("AssistantInt", assistantFn) });
    api.addRoute("scenario", { integration: new WebSocketLambdaIntegration("ScenarioInt", scenarioFn) });
    api.addRoute("chat_history", { integration: new WebSocketLambdaIntegration("ChatHistoryInt", chatHistoryFn) });
    api.addRoute("ticketing", { integration: new WebSocketLambdaIntegration("TicketingInt", ticketingFn) });
    api.addRoute("alerts", { integration: new WebSocketLambdaIntegration("AlertsInt", alertsFn) });
    api.addRoute("digital_twin", { integration: new WebSocketLambdaIntegration("DigitalTwinInt", digitalTwinFn) });
    api.addRoute("voice_control", { integration: new WebSocketLambdaIntegration("VoiceControlInt", voiceControlFn) });
    api.addRoute("send_email", { integration: new WebSocketLambdaIntegration("SendEmailInt", sendEmailFn) });

    // Cognito authorizer on $connect
    const cfnAuth = new CfnAuthorizer(this, "Auth", {
      apiId: api.apiId,
      authorizerType: "REQUEST",
      authorizerUri: `arn:aws:apigateway:${this.region}:lambda:path/2015-03-31/functions/${authorizerFn.functionArn}/invocations`,
      identitySource: ["route.request.querystring.token"],
      name: "CognitoAuthorizer",
    });
    authorizerFn.addPermission("ApiGwInvoke", {
      principal: new ServicePrincipal("apigateway.amazonaws.com"),
      sourceArn: `arn:aws:execute-api:${this.region}:${this.account}:${api.apiId}/*`,
    });
    const connectRoute = api.node.findChild("$connect-Route").node.defaultChild as cdk.aws_apigatewayv2.CfnRoute;
    connectRoute.authorizationType = "CUSTOM";
    connectRoute.authorizerId = cfnAuth.ref;

    // Stage
    const stage = new WebSocketStage(this, "Stage", {
      webSocketApi: api,
      stageName: "prod",
      autoDeploy: true,
      throttle: {
        rateLimit: 10,    // 10 requests per second per connection
        burstLimit: 20,   // burst up to 20
      },
    });

    // Grant all handlers permission to post back to connections
    const mgmtPolicy = new PolicyStatement({
      effect: Effect.ALLOW,
      actions: ["execute-api:ManageConnections"],
      resources: [`arn:aws:execute-api:${this.region}:${this.account}:${api.apiId}/${stage.stageName}/POST/@connections/*`],
    });
    [connectFn, disconnectFn, defaultFn, machineDataFn, resetSimFn, kbFn, assistantFn, scenarioFn, chatHistoryFn, ticketingFn, alertsFn, digitalTwinFn, voiceControlFn, sendEmailFn].forEach((fn) => fn.addToRolePolicy(mgmtPolicy));

    this.url = stage.url;

    new CfnOutput(this, "WebSocketUrl", { value: stage.url });
  }
}
