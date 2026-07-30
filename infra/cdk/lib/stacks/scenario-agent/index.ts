import { Construct } from "constructs";
import * as cdk from "aws-cdk-lib";
import { CfnOutput, StackProps } from "aws-cdk-lib";
import * as lambda from "aws-cdk-lib/aws-lambda";
import * as iam from "aws-cdk-lib/aws-iam";
import { Stack } from "../../common/stack";
import * as path from "path";

interface ScenarioAgentStackProps extends StackProps {
  simulatorBucketName: string;
  evSimulatorBucketName: string;
  robotArmSimulatorBucketName: string;
  aliasPrefix: string;
  userOverridesTableName: string;
}

export class ScenarioAgentStack extends Stack {
  public readonly agentFunctionArn: string;

  constructor(scope: Construct, id: string, props: ScenarioAgentStackProps) {
    super(scope, id, props);

    const agentFn = new lambda.DockerImageFunction(this, "Agent", {
      code: lambda.DockerImageCode.fromImageAsset(path.join(__dirname, "handlers"), {
        platform: cdk.aws_ecr_assets.Platform.LINUX_AMD64,
      }),
      timeout: cdk.Duration.minutes(2),
      memorySize: 1024,
      environment: {
        SIMULATOR_BUCKET: props.simulatorBucketName,
        EV_SIMULATOR_BUCKET: props.evSimulatorBucketName,
        ROBOT_ARM_SIMULATOR_BUCKET: props.robotArmSimulatorBucketName,
        ALIAS_PREFIX: props.aliasPrefix,
        MODEL_ID: "anthropic.claude-3-haiku-20240307-v1:0",
        USER_OVERRIDES_TABLE: props.userOverridesTableName,
      },
    });

    // S3 read/write for overrides
    agentFn.addToRolePolicy(new iam.PolicyStatement({
      actions: ["s3:GetObject", "s3:PutObject", "s3:DeleteObject"],
      resources: [`arn:aws:s3:::${props.simulatorBucketName}/*`, `arn:aws:s3:::${props.evSimulatorBucketName}/*`, `arn:aws:s3:::${props.robotArmSimulatorBucketName}/*`],
    }));

    // Bedrock for the agent LLM
    agentFn.addToRolePolicy(new iam.PolicyStatement({
      actions: ["bedrock:InvokeModel", "bedrock:InvokeModelWithResponseStream"],
      resources: ["*"], // TODO: scope to specific resource ARNs for production,
    }));

    // SiteWise read for fleet awareness
    agentFn.addToRolePolicy(new iam.PolicyStatement({
      actions: ["iotsitewise:BatchGetAssetPropertyValue"],
      resources: ["*"], // TODO: scope to specific resource ARNs for production,
    }));

    // API Gateway management
    agentFn.addToRolePolicy(new iam.PolicyStatement({
      actions: ["execute-api:ManageConnections"],
      resources: ["*"], // TODO: scope to specific resource ARNs for production,
    }));

    // DynamoDB for per-user overrides
    agentFn.addToRolePolicy(new iam.PolicyStatement({
      actions: ["dynamodb:PutItem", "dynamodb:Query", "dynamodb:DeleteItem", "dynamodb:BatchWriteItem"],
      resources: [`arn:aws:dynamodb:${this.region}:${this.account}:table/${props.userOverridesTableName}`],
    }));

    this.agentFunctionArn = agentFn.functionArn;

    new CfnOutput(this, "AgentFunctionArn", { value: agentFn.functionArn });
  }
}
