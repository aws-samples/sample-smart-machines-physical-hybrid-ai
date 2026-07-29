import { Construct } from "constructs";
import { Duration, StackProps, CfnOutput } from "aws-cdk-lib";
import { Effect, PolicyStatement } from "aws-cdk-lib/aws-iam";
import { StateMachine, Wait, WaitTime, Choice, Condition, Pass, LogLevel } from "aws-cdk-lib/aws-stepfunctions";
import { LambdaInvoke } from "aws-cdk-lib/aws-stepfunctions-tasks";
import { LogGroup, RetentionDays } from "aws-cdk-lib/aws-logs";
import * as lambda from "aws-cdk-lib/aws-lambda";
import * as cdk from "aws-cdk-lib";
import { Stack } from "../../common/stack";
import * as path from "path";

interface PredictiveMaintenanceStackProps extends StackProps {
  agentFunctionArn: string;
  aliasPrefix: string;
  userOverridesTableName: string;
  knowledgeBaseId: string;
}

export class PredictiveMaintenanceStack extends Stack {
  public readonly stateMachineArn: string;

  constructor(scope: Construct, id: string, props: PredictiveMaintenanceStackProps) {
    super(scope, id, props);

    const agentFn = new lambda.DockerImageFunction(this, "PredictiveAgent", {
      code: lambda.DockerImageCode.fromImageAsset(path.join(__dirname, "handlers"), {
        platform: cdk.aws_ecr_assets.Platform.LINUX_AMD64,
      }),
      timeout: Duration.minutes(5),
      memorySize: 1024,
      environment: {
        ALIAS_PREFIX: props.aliasPrefix,
        USER_OVERRIDES_TABLE: props.userOverridesTableName,
        KNOWLEDGE_BASE_ID: props.knowledgeBaseId,
        MODEL_ID: "anthropic.claude-3-haiku-20240307-v1:0",
      },
    });

    // SiteWise read
    agentFn.addToRolePolicy(new PolicyStatement({
      effect: Effect.ALLOW,
      actions: ["iotsitewise:BatchGetAssetPropertyValue"],
      resources: ["*"],
    }));

    // DynamoDB for per-user alerts and preferences
    agentFn.addToRolePolicy(new PolicyStatement({
      effect: Effect.ALLOW,
      actions: ["dynamodb:Scan", "dynamodb:GetItem", "dynamodb:PutItem", "dynamodb:Query"],
      resources: [`arn:aws:dynamodb:${this.region}:${this.account}:table/${props.userOverridesTableName}`],
    }));

    // Bedrock for agent LLM + KB
    agentFn.addToRolePolicy(new PolicyStatement({
      effect: Effect.ALLOW,
      actions: ["bedrock:InvokeModel", "bedrock:InvokeModelWithResponseStream", "bedrock:Retrieve"],
      resources: ["*"],
    }));

    // Step Function: loop invoke → wait → check → invoke...
    const invoke = new LambdaInvoke(this, "Invoke", {
      lambdaFunction: agentFn,
      resultPath: "$.result",
      outputPath: "$",
    });

    const wait = new Wait(this, "Wait60s", {
      time: WaitTime.duration(Duration.seconds(60)),
    });

    const checkStop = new Choice(this, "CheckStop")
      .when(Condition.booleanEquals("$.shouldStop", true), new Pass(this, "Stopped"))
      .otherwise(invoke);

    const start = new Pass(this, "Start", { parameters: { shouldStop: false } });
    const definition = start.next(invoke).next(wait).next(checkStop);

    const logGroup = new LogGroup(this, "Logs", { retention: RetentionDays.ONE_WEEK });

    const sm = new StateMachine(this, "StateMachine", {
      definition,
      timeout: Duration.hours(24),
      logs: { destination: logGroup, level: LogLevel.ERROR, includeExecutionData: false },
    });

    this.stateMachineArn = sm.stateMachineArn;

    new CfnOutput(this, "StateMachineArn", { value: sm.stateMachineArn });
    new CfnOutput(this, "AgentFunctionArn", { value: agentFn.functionArn });
  }
}
