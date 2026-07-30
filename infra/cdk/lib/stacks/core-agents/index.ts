import { Construct } from "constructs";
import * as cdk from "aws-cdk-lib";
import { CfnOutput, StackProps } from "aws-cdk-lib";
import * as lambda from "aws-cdk-lib/aws-lambda";
import * as ecr_assets from "aws-cdk-lib/aws-ecr-assets";
import * as iam from "aws-cdk-lib/aws-iam";
import { Stack } from "../../common/stack";
import * as path from "path";

interface CoreAgentsStackProps extends StackProps {
  knowledgeBaseId: string;
  aliasPrefix: string;
  alertsTableName?: string;
  simulatorBucketName?: string;
}

/**
 * Core Agents Stack — Multi-agent orchestrator using Strands SDK.
 *
 * Deploys a Docker Lambda with:
 *   - Orchestrator Agent (routes queries to sub-agents)
 *   - Diagnostic Agent (reads SiteWise telemetry)
 *   - Knowledge Agent (queries Bedrock KB)
 *   - Fleet Agent (cross-machine analysis)
 *
 * All agents run as tools within a single Strands Agent invocation.
 */
export class CoreAgentsStack extends Stack {
  public readonly agentFunctionArn: string;

  constructor(scope: Construct, id: string, props: CoreAgentsStackProps) {
    super(scope, id, props);

    const agentFn = new lambda.DockerImageFunction(this, "Orchestrator", {
      code: lambda.DockerImageCode.fromImageAsset(path.join(__dirname, "handlers"), {
        platform: cdk.aws_ecr_assets.Platform.LINUX_AMD64,
      }),
      timeout: cdk.Duration.minutes(2),
      memorySize: 1024,
      environment: {
        KNOWLEDGE_BASE_ID: props.knowledgeBaseId,
        ALIAS_PREFIX: props.aliasPrefix,
        MODEL_ID: "anthropic.claude-3-haiku-20240307-v1:0",
        ALERTS_TABLE_NAME: props.alertsTableName || "",
        SIMULATOR_BUCKET: props.simulatorBucketName || "",
      },
    });

    // Bedrock permissions
    agentFn.addToRolePolicy(new iam.PolicyStatement({
      actions: [
        "bedrock:InvokeModel",
        "bedrock:InvokeModelWithResponseStream",
        "bedrock:Retrieve",
        "bedrock:RetrieveAndGenerate",
      ],
      resources: ["*"], // TODO: scope to specific resource ARNs for production,
    }));

    // SiteWise read permissions
    agentFn.addToRolePolicy(new iam.PolicyStatement({
      actions: [
        "iotsitewise:BatchGetAssetPropertyValue",
        "iotsitewise:GetAssetPropertyValue",
      ],
      resources: ["*"], // TODO: scope to specific resource ARNs for production,
    }));

    // API Gateway management (to send responses back via WebSocket)
    agentFn.addToRolePolicy(new iam.PolicyStatement({
      actions: ["execute-api:ManageConnections"],
      resources: ["*"], // TODO: scope to specific resource ARNs for production,
    }));

    // DynamoDB permissions for alert creation
    if (props.alertsTableName) {
      agentFn.addToRolePolicy(new iam.PolicyStatement({
        actions: ["dynamodb:PutItem"],
        resources: [`arn:aws:dynamodb:*:*:table/${props.alertsTableName}`],
      }));
    }

    // S3 permissions for alert threshold management
    if (props.simulatorBucketName) {
      agentFn.addToRolePolicy(new iam.PolicyStatement({
        actions: ["s3:GetObject", "s3:PutObject"],
        resources: [`arn:aws:s3:::${props.simulatorBucketName}/alert-thresholds.json`],
      }));
    }

    this.agentFunctionArn = agentFn.functionArn;

    new CfnOutput(this, "AgentFunctionArn", { value: agentFn.functionArn });
    new CfnOutput(this, "AgentFunctionName", { value: agentFn.functionName });
  }
}
