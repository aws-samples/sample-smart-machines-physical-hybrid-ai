import { Construct } from "constructs";
import { CfnOutput, Duration, RemovalPolicy, StackProps } from "aws-cdk-lib";
import * as dynamodb from "aws-cdk-lib/aws-dynamodb";
import * as apigw from "aws-cdk-lib/aws-apigateway";
import * as iot from "aws-cdk-lib/aws-iot";
import * as iam from "aws-cdk-lib/aws-iam";
import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs";
import { Runtime } from "aws-cdk-lib/aws-lambda";
import { Stack } from "../../common/stack";
import * as path from "path";

export class DigitalTwinStack extends Stack {
  public readonly apiUrl: string;
  public readonly tableName: string;
  public readonly sensorTableName: string;

  constructor(scope: Construct, id: string, props?: StackProps) {
    super(scope, id, props);

    const table = new dynamodb.Table(this, "ExcavatorState", {
      partitionKey: { name: "id", type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: RemovalPolicy.DESTROY,
    });

    const handlersDir = path.join(__dirname, "handlers");
    const env = { TABLE_NAME: table.tableName };

    const getFn = new NodejsFunction(this, "GetExcavator", {
      entry: path.join(handlersDir, "get-excavator.ts"),
      handler: "handler",
      runtime: Runtime.NODEJS_20_X,
      timeout: Duration.seconds(10),
      environment: env,
    });

    const updateFn = new NodejsFunction(this, "UpdateExcavator", {
      entry: path.join(handlersDir, "update-excavator.ts"),
      handler: "handler",
      runtime: Runtime.NODEJS_20_X,
      timeout: Duration.seconds(10),
      environment: env,
    });

    table.grantReadWriteData(getFn);
    table.grantReadWriteData(updateFn);

    const api = new apigw.RestApi(this, "Api", {
      restApiName: `${this.projectId}-digital-twin`,
      defaultCorsPreflightOptions: {
        allowOrigins: apigw.Cors.ALL_ORIGINS,
        allowMethods: ["GET", "POST", "OPTIONS"],
        allowHeaders: ["Content-Type"],
      },
    });

    const excavator = api.root.addResource("excavator");
    const excavatorById = excavator.addResource("{id}");

    excavatorById.addMethod("GET", new apigw.LambdaIntegration(getFn));
    excavatorById.addMethod("POST", new apigw.LambdaIntegration(updateFn));

    this.apiUrl = api.url;
    this.tableName = table.tableName;

    // ── IoT Rule: sensor/* → DynamoDB ────────────────────────────────
    const sensorTable = new dynamodb.Table(this, "SensorData", {
      partitionKey: { name: "topic", type: dynamodb.AttributeType.STRING },
      sortKey: { name: "timestamp", type: dynamodb.AttributeType.NUMBER },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: RemovalPolicy.DESTROY,
    });

    const iotRole = new iam.Role(this, "IoTSensorRole", {
      assumedBy: new iam.ServicePrincipal("iot.amazonaws.com"),
    });
    sensorTable.grantWriteData(iotRole);

    new iot.CfnTopicRule(this, "SensorToDynamo", {
      ruleName: `${this.projectId.replace(/-/g, "_")}_sensor_to_dynamo`,
      topicRulePayload: {
        sql: "SELECT *, topic() AS topic, timestamp() AS timestamp FROM 'sensor/#'",
        actions: [{
          dynamoDBv2: {
            putItem: {
              tableName: sensorTable.tableName,
            },
            roleArn: iotRole.roleArn,
          },
        }],
        ruleDisabled: false,
      },
    });

    // REST endpoint for sensor data
    const sensorFn = new NodejsFunction(this, "GetSensorData", {
      entry: path.join(handlersDir, "get-sensor-data.ts"),
      handler: "handler",
      runtime: Runtime.NODEJS_20_X,
      timeout: Duration.seconds(10),
      environment: { SENSOR_TABLE: sensorTable.tableName },
    });
    sensorTable.grantReadData(sensorFn);

    const sensors = api.root.addResource("sensors");
    const sensorByTopic = sensors.addResource("{topic}");
    sensorByTopic.addMethod("GET", new apigw.LambdaIntegration(sensorFn));

    this.sensorTableName = sensorTable.tableName;

    new CfnOutput(this, "ApiUrl", { value: api.url });
    new CfnOutput(this, "GetExample", { value: `${api.url}excavator/excavator-1` });
    new CfnOutput(this, "TableName", { value: table.tableName });
    new CfnOutput(this, "SensorTableName", { value: sensorTable.tableName });
  }
}
