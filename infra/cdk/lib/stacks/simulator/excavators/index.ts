import { Construct } from "constructs";
import { Duration, RemovalPolicy } from "aws-cdk-lib";
import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs";
import { Runtime } from "aws-cdk-lib/aws-lambda";
import { Bucket, BucketEncryption, BlockPublicAccess } from "aws-cdk-lib/aws-s3";
import { BucketDeployment, Source } from "aws-cdk-lib/aws-s3-deployment";
import { StateMachine, LogLevel, Pass, Choice, Condition, Wait, WaitTime, TaskInput, JsonPath } from "aws-cdk-lib/aws-stepfunctions";
import { LambdaInvoke } from "aws-cdk-lib/aws-stepfunctions-tasks";
import { PolicyStatement, Effect } from "aws-cdk-lib/aws-iam";
import { LogGroup, RetentionDays } from "aws-cdk-lib/aws-logs";
import * as path from "path";

interface ExcavatorSimulatorProps {
  aliasPrefix: string;
  alertsTableName?: string;
}

export class ExcavatorSimulator extends Construct {
  public readonly stateMachineArn: string;
  public readonly bucketName: string;

  constructor(scope: Construct, id: string, props: ExcavatorSimulatorProps) {
    super(scope, id);

    const bucket = new Bucket(this, "Data", {
      encryption: BucketEncryption.S3_MANAGED,
      blockPublicAccess: BlockPublicAccess.BLOCK_ALL,
      enforceSSL: true,
      removalPolicy: RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
    });

    new BucketDeployment(this, "DeployData", {
      sources: [Source.asset(path.join(__dirname, "data"))],
      destinationBucket: bucket,
      destinationKeyPrefix: "simulation-data/",
    });

    const processLine = new NodejsFunction(this, "ProcessLine", {
      entry: path.join(__dirname, "handlers", "process-line.ts"),
      handler: "handler",
      runtime: Runtime.NODEJS_20_X,
      timeout: Duration.seconds(30),
      memorySize: 256,
      environment: {
        BUCKET_NAME: bucket.bucketName,
        ALIAS_PREFIX: props.aliasPrefix,
        CW_NAMESPACE: "SmartMachines/V3",
        ALERTS_TABLE_NAME: props.alertsTableName || "",
      },
    });

    bucket.grantRead(processLine);
    processLine.addToRolePolicy(new PolicyStatement({
      effect: Effect.ALLOW,
      actions: ["iotsitewise:BatchPutAssetPropertyValue"],
      resources: ["*"],
    }));
    processLine.addToRolePolicy(new PolicyStatement({
      effect: Effect.ALLOW,
      actions: ["cloudwatch:PutMetricData"],
      resources: ["*"],
    }));

    if (props.alertsTableName) {
      processLine.addToRolePolicy(new PolicyStatement({
        effect: Effect.ALLOW,
        actions: ["dynamodb:PutItem"],
        resources: [`arn:aws:dynamodb:*:*:table/${props.alertsTableName}`],
      }));
    }

    // Step Function reads machineNames + subsystems from execution input.
    // Input format: { "machineNames": ["Excavator-001",...], "subsystems": ["engine","hydraulic",...] | null }

    // Initialize: set lineIndex=0, carry forward machineNames + subsystems from input
    const start = new Pass(this, "Start", {
      parameters: {
        lineIndex: 0,
        shouldStop: false,
        "machineNames.$": "$.machineNames",
        "subsystems.$": "$.subsystems",
        "city.$": "$.city",
        bucketName: bucket.bucketName,
      },
    });

    const process = new LambdaInvoke(this, "Process", {
      lambdaFunction: processLine,
      payload: TaskInput.fromObject({
        "machineNames.$": "$.machineNames",
        "lineIndex.$": "$.lineIndex",
        bucketName: bucket.bucketName,
        "subsystems.$": "$.subsystems",
        "city.$": "$.city",
      }),
      resultPath: "$.result",
    });

    const wait = new Wait(this, "Wait5s", { time: WaitTime.duration(Duration.seconds(5)) });

    const increment = new Pass(this, "Increment", {
      parameters: {
        "lineIndex.$": "$.result.Payload.nextLineIndex",
        "shouldStop.$": "$.shouldStop",
        "machineNames.$": "$.machineNames",
        "subsystems.$": "$.subsystems",
        "city.$": "$.city",
        "bucketName.$": "$.bucketName",
      },
    });

    const checkStop = new Choice(this, "CheckStop")
      .when(Condition.booleanEquals("$.shouldStop", true), new Pass(this, "Stopped"))
      .otherwise(process);

    const definition = start.next(process).next(wait).next(increment).next(checkStop);

    const logGroup = new LogGroup(this, "Logs", { retention: RetentionDays.ONE_WEEK });

    const sm = new StateMachine(this, "StateMachine", {
      definitionBody: undefined,
      definition,
      timeout: Duration.hours(24),
      tracingEnabled: true,
      logs: { destination: logGroup, level: LogLevel.ERROR, includeExecutionData: false },
    });

    this.stateMachineArn = sm.stateMachineArn;
    this.bucketName = bucket.bucketName;
  }
}
