import * as path from "path";
import { Construct } from "constructs";
import * as cdk from "aws-cdk-lib";
import { Aws, CfnOutput, CustomResource, Duration, RemovalPolicy, StackProps } from "aws-cdk-lib";
import * as iam from "aws-cdk-lib/aws-iam";
import * as s3 from "aws-cdk-lib/aws-s3";
import * as s3deploy from "aws-cdk-lib/aws-s3-deployment";
import * as lambda from "aws-cdk-lib/aws-lambda";
import * as opensearch from "aws-cdk-lib/aws-opensearchserverless";
import * as bedrock from "aws-cdk-lib/aws-bedrock";
import * as cr from "aws-cdk-lib/custom-resources";
import { Stack } from "../../common/stack";

/**
 * Knowledge Base Stack — S3 docs + Bedrock KB + OpenSearch Serverless.
 *
 * Uses L1 constructs for full control over OpenSearch network policy
 * (AllowFromPublic: true required for Bedrock ingestion).
 */
export class KnowledgeBaseStack extends Stack {
  public readonly knowledgeBaseId: string;
  public readonly knowledgeBaseArn: string;
  public readonly documentsBucketName: string;
  public readonly uploadApiUrl: string;

  constructor(scope: Construct, id: string, props?: StackProps) {
    super(scope, id, props);

    const collectionName = `${this.projectId}-kb`.substring(0, 32);
    const indexName = "bedrock-knowledge-base-index";

    // ── S3 Bucket for documents ──────────────────────────────────────
    const docsBucket = new s3.Bucket(this, "DocsBucket", {
      encryption: s3.BucketEncryption.S3_MANAGED,
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      enforceSSL: true,
      removalPolicy: RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
      cors: [{
        allowedOrigins: ["*"],
        allowedMethods: [s3.HttpMethods.GET, s3.HttpMethods.PUT, s3.HttpMethods.POST],
        allowedHeaders: ["*"],
        maxAge: 3000,
      }],
    });

    new s3deploy.BucketDeployment(this, "DeployDocs", {
      sources: [s3deploy.Source.asset(path.join(__dirname, "documents"))],
      destinationBucket: docsBucket,
      destinationKeyPrefix: "documents/",
    });

    this.documentsBucketName = docsBucket.bucketName;

    // ── OpenSearch Serverless ─────────────────────────────────────────

    // Encryption policy (required before collection creation)
    const encPolicy = new opensearch.CfnSecurityPolicy(this, "OSSEncPolicy", {
      name: `${collectionName}-enc`,
      type: "encryption",
      policy: JSON.stringify({
        Rules: [{ ResourceType: "collection", Resource: [`collection/${collectionName}`] }],
        AWSOwnedKey: true,
      }),
    });

    // Network policy — AllowFromPublic is REQUIRED for Bedrock KB ingestion.
    // Security is enforced by the data access policy (IAM), not the network policy.
    const netPolicy = new opensearch.CfnSecurityPolicy(this, "OSSNetPolicy", {
      name: `${collectionName}-net`,
      type: "network",
      policy: JSON.stringify([{
        Rules: [
          { ResourceType: "collection", Resource: [`collection/${collectionName}`] },
          { ResourceType: "dashboard", Resource: [`collection/${collectionName}`] },
        ],
        AllowFromPublic: true,
      }]),
    });

    const collection = new opensearch.CfnCollection(this, "OSSCollection", {
      name: collectionName,
      type: "VECTORSEARCH",
    });
    collection.addDependency(encPolicy);
    collection.addDependency(netPolicy);

    // ── KB IAM Role ──────────────────────────────────────────────────
    const kbRole = new iam.Role(this, "KBRole", {
      assumedBy: new iam.ServicePrincipal("bedrock.amazonaws.com"),
    });
    docsBucket.grantRead(kbRole);
    kbRole.addToPolicy(new iam.PolicyStatement({
      actions: ["aoss:APIAccessAll"],
      resources: [`arn:aws:aoss:${Aws.REGION}:${Aws.ACCOUNT_ID}:collection/*`],
    }));
    kbRole.addToPolicy(new iam.PolicyStatement({
      actions: ["bedrock:InvokeModel"],
      resources: [`arn:aws:bedrock:${Aws.REGION}::foundation-model/amazon.titan-embed-text-v2:0`],
    }));

    // ── Index Creator Lambda ─────────────────────────────────────────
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
      resources: ["*"], // TODO: scope to specific resource ARNs for production
    }));

    // Data access policy — grants both KB role and index creator Lambda
    const dataAccessPolicy = new opensearch.CfnAccessPolicy(this, "OSSDataAccess", {
      name: `${collectionName}-data`,
      type: "data",
      policy: JSON.stringify([{
        Rules: [
          { ResourceType: "index", Resource: [`index/${collectionName}/*`], Permission: ["aoss:*"] },
          { ResourceType: "collection", Resource: [`collection/${collectionName}`], Permission: ["aoss:*"] },
        ],
        Principal: [ossIndexRole.roleArn, kbRole.roleArn],
      }]),
    });
    dataAccessPolicy.addDependency(collection);

    const ossIndexLambda = new lambda.DockerImageFunction(this, "OSSIndexLambda", {
      functionName: `${Aws.STACK_NAME}-oss-index-creator`,
      code: lambda.DockerImageCode.fromImageAsset(path.join(__dirname, "../../../../..", "kvs/backend/src/lambdas/oss-index-lambda")),
      architecture: lambda.Architecture.X86_64,
      timeout: Duration.minutes(10),
      memorySize: 256,
      role: ossIndexRole,
      environment: {
        COLLECTION_ENDPOINT: collection.attrCollectionEndpoint,
        COLLECTION_ID: collection.attrId,
        INDEX_NAME: indexName,
      },
    });

    const ossIndexProvider = new cr.Provider(this, "OSSIndexProvider", {
      onEventHandler: ossIndexLambda,
    });

    const ossIndexResource = new CustomResource(this, "OSSIndexResource", {
      serviceToken: ossIndexProvider.serviceToken,
    });
    ossIndexResource.node.addDependency(dataAccessPolicy);

    // ── Bedrock Knowledge Base ────────────────────────────────────────
    const knowledgeBase = new bedrock.CfnKnowledgeBase(this, "KnowledgeBase", {
      name: `${this.projectId}-knowledge-base`,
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
          vectorIndexName: indexName,
          fieldMapping: {
            vectorField: "vector",
            textField: "text",
            metadataField: "metadata",
          },
        },
      },
      description: "Equipment manuals, diagnostic codes, SOPs, and maintenance procedures for the Smart Machines fleet",
    });
    knowledgeBase.addDependency(dataAccessPolicy);
    knowledgeBase.node.addDependency(ossIndexResource);

    this.knowledgeBaseId = knowledgeBase.attrKnowledgeBaseId;
    this.knowledgeBaseArn = knowledgeBase.attrKnowledgeBaseArn;

    // ── S3 Data Source ───────────────────────────────────────────────
    const dataSource = new bedrock.CfnDataSource(this, "KBDataSource", {
      knowledgeBaseId: knowledgeBase.attrKnowledgeBaseId,
      name: "fleet-documents",
      dataDeletionPolicy: "RETAIN",
      dataSourceConfiguration: {
        type: "S3",
        s3Configuration: {
          bucketArn: docsBucket.bucketArn,
          inclusionPrefixes: ["documents/"],
        },
      },
      vectorIngestionConfiguration: {
        chunkingConfiguration: {
          chunkingStrategy: "FIXED_SIZE",
          fixedSizeChunkingConfiguration: {
            maxTokens: 300,
            overlapPercentage: 20,
          },
        },
      },
    });

    // ── Auto-sync on deploy ──────────────────────────────────────────
    const syncFn = new lambda.Function(this, "SyncFn", {
      runtime: lambda.Runtime.NODEJS_20_X,
      handler: "index.handler",
      code: lambda.Code.fromInline(`
        const { BedrockAgentClient, StartIngestionJobCommand } = require("@aws-sdk/client-bedrock-agent");
        exports.handler = async (event) => {
          if (event.RequestType === "Delete") return { PhysicalResourceId: event.PhysicalResourceId || "sync" };
          const client = new BedrockAgentClient({});
          try {
            await client.send(new StartIngestionJobCommand({
              knowledgeBaseId: event.ResourceProperties.KnowledgeBaseId,
              dataSourceId: event.ResourceProperties.DataSourceId,
            }));
          } catch (err) {
            // Log but don't fail — sync can be retried manually or on next deploy.
            // Common cause: OpenSearch network policy not yet propagated or overridden
            // by account-level guardrails blocking public access.
            console.warn("Ingestion sync failed (non-fatal):", err.message);
          }
          return { PhysicalResourceId: "sync" };
        };
      `),
      timeout: Duration.minutes(2),
    });

    syncFn.addToRolePolicy(new iam.PolicyStatement({
      actions: ["bedrock:StartIngestionJob"],
      resources: [`arn:aws:bedrock:${this.region}:${this.account}:knowledge-base/${knowledgeBase.attrKnowledgeBaseId}`],
    }));

    const syncProvider = new cr.Provider(this, "SyncProvider", {
      onEventHandler: syncFn,
    });

    const syncResource = new CustomResource(this, "SyncTrigger", {
      serviceToken: syncProvider.serviceToken,
      properties: {
        KnowledgeBaseId: knowledgeBase.attrKnowledgeBaseId,
        DataSourceId: dataSource.attrDataSourceId,
        Timestamp: Date.now().toString(),
      },
    });
    syncResource.node.addDependency(dataSource);

    // ── Upload Lambda (presigned URLs + sync trigger) ────────────────
    const uploadFn = new lambda.Function(this, "UploadFn", {
      functionName: `${Aws.STACK_NAME}-kb-upload`,
      runtime: lambda.Runtime.PYTHON_3_12,
      handler: "index.lambda_handler",
      code: lambda.Code.fromAsset(path.join(__dirname, "lambda")),
      timeout: Duration.seconds(30),
      environment: {
        DOCUMENTS_BUCKET: docsBucket.bucketName,
        KNOWLEDGE_BASE_ID: knowledgeBase.attrKnowledgeBaseId,
        DATA_SOURCE_ID: dataSource.attrDataSourceId,
      },
    });

    docsBucket.grantReadWrite(uploadFn);
    uploadFn.addToRolePolicy(new iam.PolicyStatement({
      actions: ["bedrock:StartIngestionJob"],
      resources: [`arn:aws:bedrock:${this.region}:${this.account}:knowledge-base/${knowledgeBase.attrKnowledgeBaseId}`],
    }));

    const uploadFnUrl = uploadFn.addFunctionUrl({
      authType: lambda.FunctionUrlAuthType.AWS_IAM,
      cors: {
        allowedOrigins: ["*"],
        allowedMethods: [lambda.HttpMethod.GET, lambda.HttpMethod.POST, lambda.HttpMethod.DELETE],
        allowedHeaders: ["Content-Type", "Authorization", "X-Amz-Date", "X-Amz-Security-Token", "X-Amz-Content-Sha256"],
        allowCredentials: true,
      },
    });

    // ── Outputs ──────────────────────────────────────────────────────
    new CfnOutput(this, "KnowledgeBaseId", { value: knowledgeBase.attrKnowledgeBaseId });
    new CfnOutput(this, "KnowledgeBaseArn", { value: knowledgeBase.attrKnowledgeBaseArn });
    new CfnOutput(this, "DocumentsBucket", { value: docsBucket.bucketName });
    new CfnOutput(this, "VectorStoreEndpoint", { value: collection.attrCollectionEndpoint });
    new CfnOutput(this, "KBUploadApiUrl", { value: uploadFnUrl.url });
    this.uploadApiUrl = uploadFnUrl.url;

    new cdk.aws_ssm.StringParameter(this, "KBIdParam", {
      parameterName: `/${this.projectId}/KnowledgeBaseId`,
      stringValue: knowledgeBase.attrKnowledgeBaseId,
    });
  }
}
