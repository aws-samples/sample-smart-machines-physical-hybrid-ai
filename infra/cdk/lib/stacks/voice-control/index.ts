import { Construct } from "constructs";
import * as cdk from "aws-cdk-lib";
import { CfnOutput, StackProps } from "aws-cdk-lib";
import * as lambda from "aws-cdk-lib/aws-lambda";
import * as iam from "aws-cdk-lib/aws-iam";
import { Stack } from "../../common/stack";
import * as path from "path";

interface VoiceControlStackProps extends StackProps {
  twinTableName: string;
}

export class VoiceControlStack extends Stack {
  public readonly agentFunctionArn: string;

  constructor(scope: Construct, id: string, props: VoiceControlStackProps) {
    super(scope, id, props);

    const agentFn = new lambda.DockerImageFunction(this, "Agent", {
      code: lambda.DockerImageCode.fromImageAsset(path.join(__dirname, "handlers"), {
        platform: cdk.aws_ecr_assets.Platform.LINUX_AMD64,
      }),
      timeout: cdk.Duration.minutes(2),
      memorySize: 1024,
      environment: {
        IOT_ENDPOINT: "a2tqj03hti0y8k-ats.iot.us-east-1.amazonaws.com",
        TWIN_TABLE: props.twinTableName,
      },
    });

    agentFn.addToRolePolicy(new iam.PolicyStatement({
      actions: ["bedrock:InvokeModel", "bedrock:InvokeModelWithResponseStream"],
      resources: ["*"], // TODO: scope to specific resource ARNs for production,
    }));

    agentFn.addToRolePolicy(new iam.PolicyStatement({
      actions: ["iot:Publish"],
      resources: [`arn:aws:iot:${this.region}:${this.account}:topic/motor/*`],
    }));

    agentFn.addToRolePolicy(new iam.PolicyStatement({
      actions: ["dynamodb:GetItem", "dynamodb:PutItem"],
      resources: [`arn:aws:dynamodb:${this.region}:${this.account}:table/${props.twinTableName}`],
    }));

    agentFn.addToRolePolicy(new iam.PolicyStatement({
      actions: ["execute-api:ManageConnections"],
      resources: ["*"], // TODO: scope to specific resource ARNs for production,
    }));

    this.agentFunctionArn = agentFn.functionArn;

    new CfnOutput(this, "AgentFunctionArn", { value: agentFn.functionArn });
  }
}
