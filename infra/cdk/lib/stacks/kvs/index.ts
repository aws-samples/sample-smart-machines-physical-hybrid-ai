import { Construct } from "constructs";
import { Stack } from "../../common/stack";
import {
  StackProps,
  CfnOutput,
  Duration,
  Aws,
  RemovalPolicy,
  Size,
  CustomResource,
} from "aws-cdk-lib";
import * as kvs from "aws-cdk-lib/aws-kinesisvideo";
import * as iam from "aws-cdk-lib/aws-iam";
import * as sns from "aws-cdk-lib/aws-sns";
import * as s3 from "aws-cdk-lib/aws-s3";
import * as s3deploy from "aws-cdk-lib/aws-s3-deployment";
import * as kms from "aws-cdk-lib/aws-kms";
import * as lambda from "aws-cdk-lib/aws-lambda";
import * as cr from "aws-cdk-lib/custom-resources";
import * as bedrock from "aws-cdk-lib/aws-bedrock";
import * as opensearch from "aws-cdk-lib/aws-opensearchserverless";
import * as path from "path";

const KVS_BACKEND = path.join(__dirname, "../../../../..", "kvs/backend");

// eslint-disable-next-line @typescript-eslint/no-require-imports
const agentConfig = require(path.join(KVS_BACKEND, "agent_config.json"));

/**
 * KVS Video Streaming — Workstream 6
 *
 * Full backend using L1 constructs only (no extra dependencies).
 * KVS stream, Bedrock agent + knowledge base, lambdas, S3, SNS.
 */
export class KvsStack extends Stack {
  public readonly streamName: string;
  public readonly rulesApiUrl: string;
  public readonly signalingChannelArn: string;

  constructor(scope: Construct, id: string, props?: StackProps) {
    super(scope, id, props);

    const modelId: string = agentConfig.models.bedrock_agent_foundation_model;
    const baseModelId = modelId.startsWith("us.") || modelId.startsWith("global.")
      ? modelId.split(".").slice(1).join(".")
      : modelId;

    // ── KVS Stream ──────────────────────────────────────────────
    const videoStream = new kvs.CfnStream(this, "VideoStream", {
      name: `${this.projectId}-kvs-video-stream`,
      dataRetentionInHours: 24,
      mediaType: "video/h264",
    });
    this.streamName = videoStream.name!;

    // ── KVS Signaling Channel ───────────────────────────────────
    const signalingChannel = new kvs.CfnSignalingChannel(this, "SignalingChannel", {
      name: `${this.projectId}-kvs-signaling`,
      type: "SINGLE_MASTER",
      messageTtlSeconds: 60,
    });

    // ── KMS Key ─────────────────────────────────────────────────
    const kmsKey = new kms.Key(this, "KmsKey", {
      alias: `alias/${Aws.STACK_NAME}/kvs-key`,
      enableKeyRotation: true,
      pendingWindow: Duration.days(7),
      removalPolicy: RemovalPolicy.DESTROY,
    });
    kmsKey.grantEncryptDecrypt(
      new iam.ServicePrincipal(`logs.${Aws.REGION}.amazonaws.com`),
    );

    // ── S3 Bucket ───────────────────────────────────────────────
    const assetsBucket = new s3.Bucket(this, "AssetsBucket", {
      bucketName: `${Aws.STACK_NAME}-agent-assets-${Aws.ACCOUNT_ID}`,
      versioned: true,
      autoDeleteObjects: true,
      removalPolicy: RemovalPolicy.DESTROY,
      encryption: s3.BucketEncryption.KMS,
      encryptionKey: kmsKey,
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      enforceSSL: true,
    });

    new s3deploy.BucketDeployment(this, "KBDocsDeploy", {
      sources: [s3deploy.Source.asset(path.join(KVS_BACKEND, "assets/knowledgebase_data_source"))],
      destinationBucket: assetsBucket,
      destinationKeyPrefix: "knowledgebase_data_source",
      retainOnDelete: false,
    });

    new s3deploy.BucketDeployment(this, "AgentSchemaDeploy", {
      sources: [s3deploy.Source.asset(path.join(KVS_BACKEND, "assets/agent_api_schema"))],
      destinationBucket: assetsBucket,
      destinationKeyPrefix: "agent_api_schema",
      retainOnDelete: false,
    });

    // ── SNS Topics ──────────────────────────────────────────────
    const highAlertTopic = new sns.Topic(this, "HighAlertTopic", { displayName: "high_alert_topic" });
    highAlertTopic.addToResourcePolicy(new iam.PolicyStatement({
      effect: iam.Effect.DENY,
      actions: ["sns:Publish"],
      principals: [new iam.AnyPrincipal()],
      resources: [highAlertTopic.topicArn],
      conditions: { Bool: { "aws:SecureTransport": "false" } },
    }));

    const softAlertTopic = new sns.Topic(this, "SoftAlertTopic", { displayName: "soft_alert_topic" });
    softAlertTopic.addToResourcePolicy(new iam.PolicyStatement({
      effect: iam.Effect.DENY,
      actions: ["sns:Publish"],
      principals: [new iam.AnyPrincipal()],
      resources: [softAlertTopic.topicArn],
      conditions: { Bool: { "aws:SecureTransport": "false" } },
    }));

    // ── KVS IAM Policies ────────────────────────────────────────
    new iam.ManagedPolicy(this, "KvsProducerPolicy", {
      statements: [new iam.PolicyStatement({
        actions: ["kinesisvideo:PutMedia", "kinesisvideo:GetDataEndpoint", "kinesisvideo:DescribeStream"],
        resources: [videoStream.attrArn],
      })],
    });

    new iam.ManagedPolicy(this, "KvsConsumerPolicy", {
      statements: [new iam.PolicyStatement({
        actions: [
          "kinesisvideo:GetDataEndpoint", "kinesisvideo:GetHLSStreamingSessionURL",
          "kinesisvideo:GetMedia", "kinesisvideo:ListFragments", "kinesisvideo:GetMediaForFragmentList",
        ],
        resources: [videoStream.attrArn],
      })],
    });

    new iam.ManagedPolicy(this, "KvsSignalingPolicy", {
      statements: [new iam.PolicyStatement({
        actions: [
          "kinesisvideo:ConnectAsMaster",
          "kinesisvideo:ConnectAsViewer",
          "kinesisvideo:GetSignalingChannelEndpoint",
          "kinesisvideo:GetIceServerConfig",
          "kinesisvideo:DescribeSignalingChannel",
        ],
        resources: [signalingChannel.attrArn],
      })],
    });

    // ── Action Lambda (Docker) ──────────────────────────────────
    const actionLambdaRole = new iam.Role(this, "ActionLambdaRole", {
      assumedBy: new iam.ServicePrincipal("lambda.amazonaws.com"),
      managedPolicies: [
        iam.ManagedPolicy.fromAwsManagedPolicyName("service-role/AWSLambdaBasicExecutionRole"),
      ],
    });
    // Scoped Bedrock permissions — global cross-region inference profile
    actionLambdaRole.addToPrincipalPolicy(new iam.PolicyStatement({
      actions: ["bedrock:InvokeModel"],
      resources: [
        `arn:aws:bedrock:${Aws.REGION}:${Aws.ACCOUNT_ID}:inference-profile/${modelId}`,
      ],
    }));
    actionLambdaRole.addToPrincipalPolicy(new iam.PolicyStatement({
      actions: ["bedrock:InvokeModel"],
      resources: [
        `arn:aws:bedrock:*::foundation-model/${baseModelId}`,
      ],
      conditions: {
        StringEquals: {
          "bedrock:InferenceProfileArn": `arn:aws:bedrock:${Aws.REGION}:${Aws.ACCOUNT_ID}:inference-profile/${modelId}`,
        },
      },
    }));
    highAlertTopic.grantPublish(actionLambdaRole);
    softAlertTopic.grantPublish(actionLambdaRole);
    assetsBucket.grantReadWrite(actionLambdaRole);

    const actionLambda = new lambda.DockerImageFunction(this, "ActionLambda", {
      functionName: `${Aws.STACK_NAME}-action-lambda`,
      code: lambda.DockerImageCode.fromImageAsset(path.join(KVS_BACKEND, "src/lambdas/action-lambda")),
      architecture: lambda.Architecture.X86_64,
      timeout: Duration.minutes(15),
      memorySize: 4096,
      ephemeralStorageSize: Size.mebibytes(4096),
      role: actionLambdaRole,
      environment: {
        AGENT_BUCKET_NAME: assetsBucket.bucketName,
        LOG_LEVEL: agentConfig.logging.lambda_log_level,
        SOFT_ALERT_TOPIC_ARN: softAlertTopic.topicArn,
        HIGH_ALERT_TOPIC_ARN: highAlertTopic.topicArn,
        KNOWLEDGEBASE_DESTINATION_PREFIX: "knowledgebase_data_source",
      },
      environmentEncryption: kmsKey,
      tracing: lambda.Tracing.ACTIVE,
    });

    actionLambda.addPermission("BedrockInvoke", {
      principal: new iam.ServicePrincipal("bedrock.amazonaws.com"),
      action: "lambda:InvokeFunction",
      sourceAccount: Aws.ACCOUNT_ID,
    });

    // ── Bedrock Agent Role ──────────────────────────────────────
    const agentRole = new iam.Role(this, "BedrockAgentRole", {
      assumedBy: new iam.ServicePrincipal("bedrock.amazonaws.com"),
    });
    assetsBucket.grantRead(agentRole);

    // Cross-region inference profile: matches console-generated agent role policy
    agentRole.addToPolicy(new iam.PolicyStatement({
      sid: "AmazonBedrockAgentInferenceProfilesCrossRegionPolicy",
      actions: [
        "bedrock:InvokeModel",
        "bedrock:InvokeModelWithResponseStream",
        "bedrock:GetInferenceProfile",
        "bedrock:GetFoundationModel",
      ],
      resources: [
        `arn:aws:bedrock:${Aws.REGION}:${Aws.ACCOUNT_ID}:inference-profile/${modelId}`,
        `arn:aws:bedrock:*::foundation-model/${baseModelId}`,
      ],
    }));
    agentRole.addToPolicy(new iam.PolicyStatement({
      actions: ["bedrock:Retrieve", "bedrock:RetrieveAndGenerate"],
      resources: [`arn:aws:bedrock:${Aws.REGION}:${Aws.ACCOUNT_ID}:knowledge-base/*`],
    }));
    // Guardrail permission — required for agents using guardrails with inference profiles
    agentRole.addToPolicy(new iam.PolicyStatement({
      actions: ["bedrock:ApplyGuardrail"],
      resources: [`arn:aws:bedrock:${Aws.REGION}:${Aws.ACCOUNT_ID}:guardrail/*`],
    }));

    // ── Knowledge Base (OpenSearch Serverless + Bedrock) ─────────
    const kbRole = new iam.Role(this, "KBRole", {
      assumedBy: new iam.ServicePrincipal("bedrock.amazonaws.com"),
    });
    assetsBucket.grantRead(kbRole);
    kbRole.addToPolicy(new iam.PolicyStatement({
      actions: ["aoss:APIAccessAll"],
      resources: [`arn:aws:aoss:${Aws.REGION}:${Aws.ACCOUNT_ID}:collection/*`],
    }));
    kbRole.addToPolicy(new iam.PolicyStatement({
      actions: ["bedrock:InvokeModel"],
      resources: [`arn:aws:bedrock:${Aws.REGION}::foundation-model/amazon.titan-embed-text-v2:0`],
    }));

    // OpenSearch Serverless collection for vector storage
    const encPolicy = new opensearch.CfnSecurityPolicy(this, "OSSEncPolicy", {
      name: `${this.projectId}-kvs-enc`,
      type: "encryption",
      policy: JSON.stringify({
        Rules: [{ ResourceType: "collection", Resource: [`collection/${this.projectId}-kvs-kb`] }],
        AWSOwnedKey: true,
      }),
    });

    // Network policy: AllowFromPublic is required for Bedrock Knowledge Base
    // to access the collection. The data access policy (below) restricts
    // actual read/write to only the KB IAM role. For production, restrict
    // to VPC endpoints instead.
    const netPolicy = new opensearch.CfnSecurityPolicy(this, "OSSNetPolicy", {
      name: `${this.projectId}-kvs-net`,
      type: "network",
      policy: JSON.stringify([{
        Rules: [
          { ResourceType: "collection", Resource: [`collection/${this.projectId}-kvs-kb`] },
          { ResourceType: "dashboard", Resource: [`collection/${this.projectId}-kvs-kb`] },
        ],
        AllowFromPublic: true,
      }]),
    });

    const collection = new opensearch.CfnCollection(this, "OSSCollection", {
      name: `${this.projectId}-kvs-kb`,
      type: "VECTORSEARCH",
    });
    collection.addDependency(encPolicy);
    collection.addDependency(netPolicy);

    // Data access policy is created below (OSSIndexDataAccess) to include both KB role and index creator role

    // ── OpenSearch Index Creator (Custom Resource) ──────────────
    const ossIndexRole = new iam.Role(this, "OSSIndexRole", {
      assumedBy: new iam.ServicePrincipal("lambda.amazonaws.com"),
      managedPolicies: [
        iam.ManagedPolicy.fromAwsManagedPolicyName("service-role/AWSLambdaBasicExecutionRole"),
      ],
    });
    ossIndexRole.addToPrincipalPolicy(new iam.PolicyStatement({
      actions: ["aoss:APIAccessAll"],
      resources: [collection.attrArn],
    }));
    ossIndexRole.addToPrincipalPolicy(new iam.PolicyStatement({
      actions: ["aoss:BatchGetCollection"],
      resources: ["*"],
    }));

    // Grant the index creator Lambda data access to the collection
    const indexDataAccessPolicy = new opensearch.CfnAccessPolicy(this, "OSSIndexDataAccess", {
      name: `${this.projectId}-kvs-idx`,
      type: "data",
      policy: JSON.stringify([{
        Rules: [
          { ResourceType: "index", Resource: [`index/${this.projectId}-kvs-kb/*`], Permission: ["aoss:*"] },
          { ResourceType: "collection", Resource: [`collection/${this.projectId}-kvs-kb`], Permission: ["aoss:*"] },
        ],
        Principal: [ossIndexRole.roleArn, kbRole.roleArn],
      }]),
    });
    indexDataAccessPolicy.addDependency(collection);

    const ossIndexLambda = new lambda.DockerImageFunction(this, "OSSIndexLambda", {
      functionName: `${Aws.STACK_NAME}-oss-index-creator`,
      code: lambda.DockerImageCode.fromImageAsset(path.join(KVS_BACKEND, "src/lambdas/oss-index-lambda")),
      architecture: lambda.Architecture.X86_64,
      timeout: Duration.minutes(10),
      memorySize: 256,
      role: ossIndexRole,
      environment: {
        COLLECTION_ENDPOINT: collection.attrCollectionEndpoint,
        COLLECTION_ID: collection.attrId,
        INDEX_NAME: "bedrock-kb-index",
      },
    });

    const ossIndexProvider = new cr.Provider(this, "OSSIndexProvider", {
      onEventHandler: ossIndexLambda,
    });

    const ossIndexResource = new CustomResource(this, "OSSIndexResource", {
      serviceToken: ossIndexProvider.serviceToken,
    });
    ossIndexResource.node.addDependency(indexDataAccessPolicy);

    const knowledgeBase = new bedrock.CfnKnowledgeBase(this, "KnowledgeBase", {
      name: `${this.projectId}-kvs-kb`,
      roleArn: kbRole.roleArn,
      knowledgeBaseConfiguration: {
        type: "VECTOR",
        vectorKnowledgeBaseConfiguration: {
          embeddingModelArn: `arn:aws:bedrock:${Aws.REGION}::foundation-model/amazon.titan-embed-text-v2:0`,
        },
      },
      storageConfiguration: {
        type: "OPENSEARCH_SERVERLESS",
        opensearchServerlessConfiguration: {
          collectionArn: collection.attrArn,
          vectorIndexName: "bedrock-kb-index",
          fieldMapping: {
            vectorField: "vector",
            textField: "text",
            metadataField: "metadata",
          },
        },
      },
    });
    knowledgeBase.addDependency(indexDataAccessPolicy);
    knowledgeBase.node.addDependency(ossIndexResource);

    const dataSource = new bedrock.CfnDataSource(this, "KBDataSource", {
      knowledgeBaseId: knowledgeBase.attrKnowledgeBaseId,
      name: "equipment-events",
      dataDeletionPolicy: "RETAIN",
      dataSourceConfiguration: {
        type: "S3",
        s3Configuration: {
          bucketArn: assetsBucket.bucketArn,
          inclusionPrefixes: ["knowledgebase_data_source/"],
        },
      },
    });

    // ── Bedrock Guardrail ──────────────────────────────────────
    const guardrail = new bedrock.CfnGuardrail(this, "Guardrail", {
      name: `${this.projectId}-kvs-guardrail`,
      blockedInputMessaging: "Your input was blocked by content filters.",
      blockedOutputsMessaging: "The response was blocked by content filters.",
      contentPolicyConfig: {
        filtersConfig: [
          { type: "SEXUAL", inputStrength: "LOW", outputStrength: "LOW" },
          { type: "VIOLENCE", inputStrength: "LOW", outputStrength: "LOW" },
          { type: "HATE", inputStrength: "LOW", outputStrength: "LOW" },
          { type: "INSULTS", inputStrength: "LOW", outputStrength: "LOW" },
          { type: "MISCONDUCT", inputStrength: "LOW", outputStrength: "LOW" },
          { type: "PROMPT_ATTACK", inputStrength: "NONE", outputStrength: "NONE" },
        ],
      },
      sensitiveInformationPolicyConfig: {
        piiEntitiesConfig: [
          { type: "US_SOCIAL_SECURITY_NUMBER", action: "BLOCK" },
          { type: "CREDIT_DEBIT_CARD_NUMBER", action: "BLOCK" },
        ],
      },
    });

    // ── Bedrock Agent (L1) ──────────────────────────────────────
    const agent = new bedrock.CfnAgent(this, "Agent", {
      agentName: agentConfig.names.bedrock_agent_name,
      agentResourceRoleArn: agentRole.roleArn,
      foundationModel: modelId,
      instruction: agentConfig.bedrock_instructions.agent_instruction,
      // guardrailConfiguration removed for demo — PROMPT_ATTACK filter blocks legitimate monitoring queries
      knowledgeBases: [{
        knowledgeBaseId: knowledgeBase.attrKnowledgeBaseId,
        description: agentConfig.bedrock_instructions.knowledgebase_instruction,
      }],
      actionGroups: [{
        actionGroupName: "action-group",
        description: agentConfig.bedrock_instructions.action_group_description,
        actionGroupExecutor: { lambda: actionLambda.functionArn },
        apiSchema: {
          payload: JSON.stringify({
            openapi: "3.0.0",
            info: { title: "KVS Equipment Monitor API", version: "1.0.0" },
            paths: {
              "/analyze_grid": {
                get: {
                  operationId: "analyzeGrid",
                  description: "Analyze an image grid when motion is detected. Only use when provided an image file name.",
                  parameters: [
                    { name: "image_file_name", in: "query", required: true, schema: { type: "string" }, description: "The image file name to analyze." },
                    { name: "monitoring_instructions", in: "query", required: true, schema: { type: "string" }, description: "Additional monitoring instructions. If none, provide None." },
                  ],
                  responses: { "200": { description: "Analysis result" } },
                },
              },
              "/log": {
                get: {
                  operationId: "logEvent",
                  description: "Log a detected event by passing the relevant JSON string.",
                  parameters: [
                    { name: "detected_event_data", in: "query", required: true, schema: { type: "string" }, description: "JSON string containing event data to log." },
                  ],
                  responses: { "200": { description: "Log result" } },
                },
              },
              "/alert": {
                get: {
                  operationId: "sendAlert",
                  description: "Send an alert based on a detected event.",
                  parameters: [
                    { name: "detected_event_data", in: "query", required: true, schema: { type: "string" }, description: "JSON string containing event data for the alert." },
                  ],
                  responses: { "200": { description: "Alert result" } },
                },
              },
              "/search_dates": {
                get: {
                  operationId: "searchDates",
                  description: "Search events in a date range. Format: YYYYMMDD-HHMMSS.",
                  parameters: [
                    { name: "user_question", in: "query", required: true, schema: { type: "string" }, description: "The question about historical events." },
                    { name: "date_range", in: "query", required: true, schema: { type: "string" }, description: "JSON with start and end timestamps." },
                  ],
                  responses: { "200": { description: "Search result" } },
                },
              },
            },
          }),
        },
      }],
    });

    // ── Powertools Layer ────────────────────────────────────────
    const powertoolsLayer = lambda.LayerVersion.fromLayerVersionArn(
      this, "PowertoolsLayer",
      `arn:aws:lambda:${Aws.REGION}:017000801446:layer:AWSLambdaPowertoolsPythonV2:67`,
    );

    // ── Invoke Lambda ───────────────────────────────────────────
    const invokeLambdaRole = new iam.Role(this, "InvokeLambdaRole", {
      assumedBy: new iam.ServicePrincipal("lambda.amazonaws.com"),
      managedPolicies: [iam.ManagedPolicy.fromAwsManagedPolicyName("service-role/AWSLambdaBasicExecutionRole")],
    });
    invokeLambdaRole.addToPrincipalPolicy(new iam.PolicyStatement({
      actions: ["bedrock:ListAgents", "bedrock:ListAgentAliases", "bedrock:InvokeAgent"],
      resources: [
        `arn:aws:bedrock:${Aws.REGION}:${Aws.ACCOUNT_ID}:agent/${agent.attrAgentId}`,
        `arn:aws:bedrock:${Aws.REGION}:${Aws.ACCOUNT_ID}:agent-alias/${agent.attrAgentId}/*`,
      ],
    }));
    assetsBucket.grantReadWrite(invokeLambdaRole);

    const invokeLambda = new lambda.Function(this, "InvokeLambda", {
      functionName: `${Aws.STACK_NAME}-invoke-lambda`,
      runtime: lambda.Runtime.PYTHON_3_12,
      handler: "index.lambda_handler",
      code: lambda.Code.fromAsset(path.join(KVS_BACKEND, "src/lambdas/invoke-lambda")),
      tracing: lambda.Tracing.ACTIVE,
      environment: {
        AGENT_ID: agent.attrAgentId,
        REGION_NAME: Aws.REGION,
        ASSET_BUCKET_NAME: assetsBucket.bucketName,
      },
      layers: [powertoolsLayer],
      role: invokeLambdaRole,
      timeout: Duration.minutes(15),
    });

    invokeLambda.addPermission("AllowS3Invocation", {
      principal: new iam.ServicePrincipal("s3.amazonaws.com"),
      action: "lambda:InvokeFunction",
      sourceArn: assetsBucket.bucketArn,
    });

    // ── Update Lambda (KB sync + agent alias) ───────────────────
    const updateLambdaRole = new iam.Role(this, "UpdateLambdaRole", {
      assumedBy: new iam.ServicePrincipal("lambda.amazonaws.com"),
      managedPolicies: [iam.ManagedPolicy.fromAwsManagedPolicyName("service-role/AWSLambdaBasicExecutionRole")],
    });
    updateLambdaRole.addToPrincipalPolicy(new iam.PolicyStatement({
      actions: [
        "bedrock:StartIngestionJob", "bedrock:UpdateAgentKnowledgeBase",
        "bedrock:GetAgentAlias", "bedrock:UpdateKnowledgeBase", "bedrock:UpdateAgent",
        "bedrock:GetIngestionJob", "bedrock:CreateAgentAlias", "bedrock:UpdateAgentAlias",
        "bedrock:GetAgent", "bedrock:PrepareAgent", "bedrock:DeleteAgentAlias",
        "bedrock:DeleteAgent", "bedrock:ListAgentAliases",
      ],
      resources: [
        `arn:aws:bedrock:${Aws.REGION}:${Aws.ACCOUNT_ID}:agent/*`,
        `arn:aws:bedrock:${Aws.REGION}:${Aws.ACCOUNT_ID}:agent-alias/*`,
        `arn:aws:bedrock:${Aws.REGION}:${Aws.ACCOUNT_ID}:knowledge-base/*`,
      ],
    }));

    const updateLambda = new lambda.Function(this, "UpdateLambda", {
      functionName: `${Aws.STACK_NAME}-update-lambda`,
      runtime: lambda.Runtime.PYTHON_3_12,
      handler: "lambda_handler.lambda_handler",
      architecture: lambda.Architecture.ARM_64,
      code: lambda.Code.fromAsset(path.join(KVS_BACKEND, "src/lambdas/update-lambda")),
      tracing: lambda.Tracing.ACTIVE,
      environment: {
        KNOWLEDGEBASE_ID: knowledgeBase.attrKnowledgeBaseId,
        KNOWLEDGEBASE_DATASOURCE_ID: dataSource.attrDataSourceId,
        BEDROCK_AGENT_ID: agent.attrAgentId,
        BEDROCK_AGENT_NAME: agentConfig.names.bedrock_agent_name,
        BEDROCK_AGENT_ALIAS: agentConfig.names.bedrock_agent_alias,
        BEDROCK_AGENT_RESOURCE_ROLE_ARN: agentRole.roleArn,
        LOG_LEVEL: "info",
      },
      layers: [powertoolsLayer],
      role: updateLambdaRole,
      timeout: Duration.minutes(15),
      memorySize: 1024,
    });

    const provider = new cr.Provider(this, "UpdateProvider", { onEventHandler: updateLambda });
    new CustomResource(this, "UpdateCustomResource", { serviceToken: provider.serviceToken });

    // ── Rules Lambda ────────────────────────────────────────────
    const rulesLambdaRole = new iam.Role(this, "RulesLambdaRole", {
      assumedBy: new iam.ServicePrincipal("lambda.amazonaws.com"),
      managedPolicies: [
        iam.ManagedPolicy.fromAwsManagedPolicyName("service-role/AWSLambdaBasicExecutionRole"),
      ],
    });
    rulesLambdaRole.addToPrincipalPolicy(new iam.PolicyStatement({
      actions: ["s3:GetObject", "s3:PutObject"],
      resources: [`${assetsBucket.bucketArn}/alert-rules/*`, `${assetsBucket.bucketArn}/grids/*`],
    }));
    rulesLambdaRole.addToPrincipalPolicy(new iam.PolicyStatement({
      actions: ["s3:GetObject"],
      resources: [`${assetsBucket.bucketArn}/knowledgebase_data_source/*`],
    }));
    rulesLambdaRole.addToPrincipalPolicy(new iam.PolicyStatement({
      actions: ["s3:ListBucket"],
      resources: [assetsBucket.bucketArn],
      conditions: { StringLike: { "s3:prefix": ["alert-rules/*", "knowledgebase_data_source/*"] } },
    }));
    rulesLambdaRole.addToPrincipalPolicy(new iam.PolicyStatement({
      actions: ["sns:Subscribe"],
      resources: [highAlertTopic.topicArn, softAlertTopic.topicArn],
    }));
    // SMS sandbox: allow rules lambda to register & verify phone numbers
    // The SNS SMS sandbox APIs delegate to sms-voice (Pinpoint SMS Voice V2)
    // under the hood, requiring a broad set of sms-voice permissions.
    rulesLambdaRole.addToPrincipalPolicy(new iam.PolicyStatement({
      actions: [
        "sns:CreateSMSSandboxPhoneNumber",
        "sns:VerifySMSSandboxPhoneNumber",
        "sns:ListSMSSandboxPhoneNumbers",
        "sms-voice:CreateVerifiedDestinationNumber",
        "sms-voice:DescribeVerifiedDestinationNumbers",
        "sms-voice:VerifyDestinationNumber",
        "sms-voice:SendDestinationNumberVerificationCode",
        "sms-voice:SendTextMessage",
      ],
      resources: ["*"],
    }));
    kmsKey.grantEncryptDecrypt(rulesLambdaRole);

    const rulesLambda = new lambda.Function(this, "RulesLambda", {
      functionName: `${Aws.STACK_NAME}-rules-lambda`,
      runtime: lambda.Runtime.PYTHON_3_12,
      handler: "index.lambda_handler",
      code: lambda.Code.fromAsset(path.join(KVS_BACKEND, "src/lambdas/rules-lambda")),
      layers: [powertoolsLayer],
      role: rulesLambdaRole,
      timeout: Duration.minutes(5),
      environment: {
        ASSET_BUCKET_NAME: assetsBucket.bucketName,
        RULES_KEY: "alert-rules/rules.json",
        HIGH_ALERT_TOPIC_ARN: highAlertTopic.topicArn,
        SOFT_ALERT_TOPIC_ARN: softAlertTopic.topicArn,
        INVOKE_LAMBDA_NAME: invokeLambda.functionName,
      },
    });

    // Allow rules lambda to invoke the invoke-lambda (for /analyze endpoint)
    invokeLambda.grantInvoke(rulesLambdaRole);

    const rulesLambdaUrl = rulesLambda.addFunctionUrl({
      authType: lambda.FunctionUrlAuthType.AWS_IAM,
      cors: {
        allowedOrigins: ["*"],
        allowedMethods: [lambda.HttpMethod.GET, lambda.HttpMethod.POST, lambda.HttpMethod.DELETE],
        allowedHeaders: [
          "Content-Type",
          "Authorization",
          "X-Amz-Date",
          "X-Amz-Security-Token",
          "X-Amz-Content-Sha256",
        ],
        allowCredentials: true,
      },
    });

    // ── Outputs ─────────────────────────────────────────────────
    new CfnOutput(this, "KvsStreamName", { value: this.streamName });
    new CfnOutput(this, "KvsStreamArn", { value: videoStream.attrArn });
    new CfnOutput(this, "AssetsBucketName", { value: assetsBucket.bucketName });
    new CfnOutput(this, "HighAlertTopicArn", { value: highAlertTopic.topicArn });
    new CfnOutput(this, "SoftAlertTopicArn", { value: softAlertTopic.topicArn });
    new CfnOutput(this, "InvokeLambdaName", { value: invokeLambda.functionName });
    new CfnOutput(this, "ActionLambdaName", { value: actionLambda.functionName });
    new CfnOutput(this, "RulesApiUrl", { value: rulesLambdaUrl.url });
    new CfnOutput(this, "SignalingChannelArn", { value: signalingChannel.attrArn });
    this.rulesApiUrl = rulesLambdaUrl.url;
    this.signalingChannelArn = signalingChannel.attrArn;
    new CfnOutput(this, "SignalingChannelName", { value: signalingChannel.name! });
  }
}
