import { Construct } from "constructs";
import { Duration, RemovalPolicy } from "aws-cdk-lib";
import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs";
import { Runtime } from "aws-cdk-lib/aws-lambda";
import { Bucket, BucketEncryption, BlockPublicAccess } from "aws-cdk-lib/aws-s3";
import { BucketDeployment, Source } from "aws-cdk-lib/aws-s3-deployment";
import { StateMachine, LogLevel, Pass, Choice, Condition, Wait, WaitTime, TaskInput } from "aws-cdk-lib/aws-stepfunctions";
import { LambdaInvoke } from "aws-cdk-lib/aws-stepfunctions-tasks";
import { PolicyStatement, Effect } from "aws-cdk-lib/aws-iam";
import { LogGroup, RetentionDays } from "aws-cdk-lib/aws-logs";
import * as path from "path";

interface FieldMapping {
  jsonPath: string;
  aliasPath: string;
  type: "double" | "integer" | "string" | "boolean";
}

interface EquipmentSimulatorProps {
  aliasPrefix: string;
  machineType: string;
  dataSourcePath: string;
  fieldMappings: FieldMapping[];
}

export class EquipmentSimulator extends Construct {
  public readonly stateMachineArn: string;
  public readonly bucketName: string;

  constructor(scope: Construct, id: string, props: EquipmentSimulatorProps) {
    super(scope, id);

    const bucket = new Bucket(this, "Data", {
      encryption: BucketEncryption.S3_MANAGED,
      blockPublicAccess: BlockPublicAccess.BLOCK_ALL,
      enforceSSL: true,
      removalPolicy: RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
    });

    new BucketDeployment(this, "DeployData", {
      sources: [Source.asset(props.dataSourcePath)],
      destinationBucket: bucket,
      destinationKeyPrefix: "simulation-data/",
    });

    const fieldMapJson = JSON.stringify(
      props.fieldMappings.map((f) => [f.jsonPath, f.aliasPath, f.type])
    );

    const processLine = new NodejsFunction(this, "ProcessLine", {
      entry: path.join(__dirname, "handlers", "process-line.ts"),
      handler: "handler",
      runtime: Runtime.NODEJS_20_X,
      timeout: Duration.seconds(30),
      memorySize: 256,
      environment: {
        BUCKET_NAME: bucket.bucketName,
        ALIAS_PREFIX: props.aliasPrefix,
        FIELD_MAP: fieldMapJson,
      },
    });

    bucket.grantRead(processLine);
    processLine.addToRolePolicy(new PolicyStatement({
      effect: Effect.ALLOW,
      actions: ["iotsitewise:BatchPutAssetPropertyValue"],
      resources: ["*"],
    }));

    const start = new Pass(this, "Start", {
      parameters: {
        lineIndex: 0,
        shouldStop: false,
        "machineNames.$": "$.machineNames",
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

// ── Field mappings per machine type ──────────────────────────────────

export const TRUCK_FIELDS: FieldMapping[] = [
  { jsonPath: "engine.rpm", aliasPath: "Engine/RPM", type: "double" },
  { jsonPath: "engine.temperature", aliasPath: "Engine/Temperature", type: "double" },
  { jsonPath: "engine.operatingHours", aliasPath: "Engine/OperatingHours", type: "double" },
  { jsonPath: "transmission.currentGear", aliasPath: "Transmission/CurrentGear", type: "integer" },
  { jsonPath: "transmission.temperature", aliasPath: "Transmission/Temperature", type: "double" },
  { jsonPath: "transmission.pressure", aliasPath: "Transmission/Pressure", type: "double" },
  { jsonPath: "brakeSystem.pressure", aliasPath: "BrakeSystem/Pressure", type: "double" },
  { jsonPath: "brakeSystem.temperature", aliasPath: "BrakeSystem/Temperature", type: "double" },
  { jsonPath: "brakeSystem.wearPercentage", aliasPath: "BrakeSystem/WearPercentage", type: "double" },
  { jsonPath: "tires.frontLeft.pressure", aliasPath: "Tires/FrontLeft/Pressure", type: "double" },
  { jsonPath: "tires.frontLeft.temperature", aliasPath: "Tires/FrontLeft/Temperature", type: "double" },
  { jsonPath: "tires.frontLeft.treadDepth", aliasPath: "Tires/FrontLeft/TreadDepth", type: "double" },
  { jsonPath: "tires.frontRight.pressure", aliasPath: "Tires/FrontRight/Pressure", type: "double" },
  { jsonPath: "tires.frontRight.temperature", aliasPath: "Tires/FrontRight/Temperature", type: "double" },
  { jsonPath: "tires.frontRight.treadDepth", aliasPath: "Tires/FrontRight/TreadDepth", type: "double" },
  { jsonPath: "tires.rearLeft.pressure", aliasPath: "Tires/RearLeft/Pressure", type: "double" },
  { jsonPath: "tires.rearLeft.temperature", aliasPath: "Tires/RearLeft/Temperature", type: "double" },
  { jsonPath: "tires.rearLeft.treadDepth", aliasPath: "Tires/RearLeft/TreadDepth", type: "double" },
  { jsonPath: "tires.rearRight.pressure", aliasPath: "Tires/RearRight/Pressure", type: "double" },
  { jsonPath: "tires.rearRight.temperature", aliasPath: "Tires/RearRight/Temperature", type: "double" },
  { jsonPath: "tires.rearRight.treadDepth", aliasPath: "Tires/RearRight/TreadDepth", type: "double" },
  { jsonPath: "cargo.currentWeight", aliasPath: "Cargo/CurrentWeight", type: "double" },
  { jsonPath: "cargo.loadStatus", aliasPath: "Cargo/LoadStatus", type: "string" },
  { jsonPath: "fuel.level", aliasPath: "Fuel/Level", type: "double" },
  { jsonPath: "fuel.consumptionRate", aliasPath: "Fuel/ConsumptionRate", type: "double" },
];

export const TANK_TRUCK_FIELDS: FieldMapping[] = [
  { jsonPath: "tank.currentLevel", aliasPath: "Tank/CurrentLevel", type: "double" },
  { jsonPath: "tank.temperature", aliasPath: "Tank/Temperature", type: "double" },
  { jsonPath: "tank.pressure", aliasPath: "Tank/Pressure", type: "double" },
  { jsonPath: "pump.flowRate", aliasPath: "Pump/FlowRate", type: "double" },
  { jsonPath: "pump.pressure", aliasPath: "Pump/Pressure", type: "double" },
  { jsonPath: "pump.status", aliasPath: "Pump/Status", type: "string" },
  { jsonPath: "hose.pressure", aliasPath: "Hose/Pressure", type: "double" },
  { jsonPath: "hose.temperature", aliasPath: "Hose/Temperature", type: "double" },
  { jsonPath: "hose.connectionStatus", aliasPath: "Hose/ConnectionStatus", type: "string" },
  { jsonPath: "engine.rpm", aliasPath: "Engine/RPM", type: "double" },
  { jsonPath: "engine.temperature", aliasPath: "Engine/Temperature", type: "double" },
  { jsonPath: "engine.operatingHours", aliasPath: "Engine/OperatingHours", type: "double" },
  { jsonPath: "fuel.level", aliasPath: "Fuel/Level", type: "double" },
  { jsonPath: "fuel.consumptionRate", aliasPath: "Fuel/ConsumptionRate", type: "double" },
];

export const GENERATOR_FIELDS: FieldMapping[] = [
  { jsonPath: "engine.rpm", aliasPath: "Engine/RPM", type: "double" },
  { jsonPath: "engine.temperature", aliasPath: "Engine/Temperature", type: "double" },
  { jsonPath: "engine.operatingHours", aliasPath: "Engine/OperatingHours", type: "double" },
  { jsonPath: "alternator.voltage", aliasPath: "Alternator/Voltage", type: "double" },
  { jsonPath: "alternator.current", aliasPath: "Alternator/Current", type: "double" },
  { jsonPath: "alternator.frequency", aliasPath: "Alternator/Frequency", type: "double" },
  { jsonPath: "alternator.powerOutput", aliasPath: "Alternator/PowerOutput", type: "double" },
  { jsonPath: "fuel.level", aliasPath: "Fuel/Level", type: "double" },
  { jsonPath: "fuel.consumptionRate", aliasPath: "Fuel/ConsumptionRate", type: "double" },
  { jsonPath: "fuel.runtimeRemaining", aliasPath: "Fuel/RuntimeRemaining", type: "double" },
  { jsonPath: "cooling.temperature", aliasPath: "Cooling/Temperature", type: "double" },
  { jsonPath: "cooling.coolantLevel", aliasPath: "Cooling/CoolantLevel", type: "double" },
  { jsonPath: "controlPanel.loadPercentage", aliasPath: "ControlPanel/LoadPercentage", type: "double" },
  { jsonPath: "controlPanel.status", aliasPath: "ControlPanel/Status", type: "string" },
];

export const PUMP_FIELDS: FieldMapping[] = [
  { jsonPath: "motor.rpm", aliasPath: "Motor/RPM", type: "double" },
  { jsonPath: "motor.temperature", aliasPath: "Motor/Temperature", type: "double" },
  { jsonPath: "motor.current", aliasPath: "Motor/Current", type: "double" },
  { jsonPath: "motor.power", aliasPath: "Motor/Power", type: "double" },
  { jsonPath: "impeller.speed", aliasPath: "Impeller/Speed", type: "double" },
  { jsonPath: "impeller.vibration", aliasPath: "Impeller/Vibration", type: "double" },
  { jsonPath: "impeller.wearPercentage", aliasPath: "Impeller/WearPercentage", type: "double" },
  { jsonPath: "inlet.pressure", aliasPath: "Inlet/Pressure", type: "double" },
  { jsonPath: "inlet.temperature", aliasPath: "Inlet/Temperature", type: "double" },
  { jsonPath: "inlet.flowRate", aliasPath: "Inlet/FlowRate", type: "double" },
  { jsonPath: "outlet.pressure", aliasPath: "Outlet/Pressure", type: "double" },
  { jsonPath: "outlet.temperature", aliasPath: "Outlet/Temperature", type: "double" },
  { jsonPath: "outlet.flowRate", aliasPath: "Outlet/FlowRate", type: "double" },
  { jsonPath: "seal.temperature", aliasPath: "Seal/Temperature", type: "double" },
  { jsonPath: "seal.pressure", aliasPath: "Seal/Pressure", type: "double" },
  { jsonPath: "seal.leakDetection", aliasPath: "Seal/LeakDetection", type: "string" },
];

export const PRINTER_FIELDS: FieldMapping[] = [
  { jsonPath: "extruderSystem.temperature", aliasPath: "Extruder/Temperature", type: "double" },
  { jsonPath: "extruderSystem.targetTemperature", aliasPath: "Extruder/TargetTemperature", type: "double" },
  { jsonPath: "extruderSystem.flowRate", aliasPath: "Extruder/FlowRate", type: "double" },
  { jsonPath: "extruderSystem.filamentStatus", aliasPath: "Extruder/FilamentStatus", type: "boolean" },
  { jsonPath: "extruderSystem.highTemperatureAlarm", aliasPath: "Extruder/HighTemperatureAlarm", type: "boolean" },
  { jsonPath: "bedSystem.temperature", aliasPath: "Bed/Temperature", type: "double" },
  { jsonPath: "bedSystem.targetTemperature", aliasPath: "Bed/TargetTemperature", type: "double" },
  { jsonPath: "bedSystem.bedLeveled", aliasPath: "Bed/BedLeveled", type: "boolean" },
  { jsonPath: "chamberSystem.temperature", aliasPath: "Chamber/Temperature", type: "double" },
  { jsonPath: "chamberSystem.lightStatus", aliasPath: "Chamber/LightStatus", type: "boolean" },
  { jsonPath: "printJobSystem.jobStatus", aliasPath: "PrintJob/JobStatus", type: "string" },
  { jsonPath: "printJobSystem.progressPercentage", aliasPath: "PrintJob/ProgressPercentage", type: "double" },
  { jsonPath: "printJobSystem.estimatedTimeRemaining", aliasPath: "PrintJob/EstimatedTimeRemaining", type: "integer" },
  { jsonPath: "printJobSystem.layerNumber", aliasPath: "PrintJob/LayerNumber", type: "integer" },
  { jsonPath: "coolingSystem.partCoolingFanSpeed", aliasPath: "Cooling/FanSpeed", type: "double" },
];
