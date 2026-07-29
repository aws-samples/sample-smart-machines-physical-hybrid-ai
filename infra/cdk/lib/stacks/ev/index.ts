import { Construct } from "constructs";
import * as cdk from "aws-cdk-lib";
import { CfnOutput, NestedStack, NestedStackProps, StackProps } from "aws-cdk-lib";
import { CfnAssetModel, CfnAsset } from "aws-cdk-lib/aws-iotsitewise";
import { Stack } from "../../common/stack";
import { EvSimulator } from "../simulator/ev";

const MODEL_PREFIX = "V3";
const ALIAS_PREFIX = "v3";
const TOTAL_EVS = 100;
const BATCH_SIZE = 45;

// ── SiteWise Models ──────────────────────────────────────────────────

function createEvModels(scope: Construct): Record<string, CfnAssetModel> {
  const dbl = (name: string, unit?: string) => ({
    name, dataType: "DOUBLE", logicalId: name.replace(/\s/g, ""), type: { typeName: "Measurement" as const },
    ...(unit ? { unit } : {}),
  });
  const str = (name: string) => ({
    name, dataType: "STRING", logicalId: name.replace(/\s/g, ""), type: { typeName: "Measurement" as const },
  });
  const bool = (name: string) => ({
    name, dataType: "BOOLEAN", logicalId: name.replace(/\s/g, ""), type: { typeName: "Measurement" as const },
  });

  const battery = new CfnAssetModel(scope, "BatteryModel", {
    assetModelName: `${MODEL_PREFIX} EV Battery`,
    assetModelProperties: [dbl("SOC", "%"), dbl("Voltage", "V"), dbl("Temperature", "°C"), dbl("Health", "%")],
  });

  const charging = new CfnAssetModel(scope, "ChargingModel", {
    assetModelName: `${MODEL_PREFIX} EV Charging`,
    assetModelProperties: [str("Status"), dbl("ChargeRate", "kW"), dbl("TimeToFull", "min"), dbl("Cycles")],
  });

  const thermalMgmt = new CfnAssetModel(scope, "ThermalModel", {
    assetModelName: `${MODEL_PREFIX} EV Thermal`,
    assetModelProperties: [dbl("CoolantTemp", "°C"), dbl("FlowRate", "L/min"), bool("CoolingActive")],
  });

  const frontMotor = new CfnAssetModel(scope, "FrontMotorModel", {
    assetModelName: `${MODEL_PREFIX} EV Front Motor`,
    assetModelProperties: [dbl("RPM"), dbl("Torque", "Nm"), dbl("Temperature", "°C"), dbl("Power", "kW")],
  });

  const rearMotors = new CfnAssetModel(scope, "RearMotorsModel", {
    assetModelName: `${MODEL_PREFIX} EV Rear Motors`,
    assetModelProperties: [dbl("RPM"), dbl("Torque", "Nm"), dbl("Temperature", "°C"), dbl("Power", "kW")],
  });

  const inverterModel = new CfnAssetModel(scope, "InverterModel", {
    assetModelName: `${MODEL_PREFIX} EV Inverter`,
    assetModelProperties: [dbl("Temperature", "°C"), dbl("Efficiency", "%"), dbl("InputVoltage", "V")],
  });

  const brakesModel = new CfnAssetModel(scope, "BrakesModel", {
    assetModelName: `${MODEL_PREFIX} EV Brakes`,
    assetModelProperties: [dbl("Pressure", "PSI"), dbl("PadWear", "%"), bool("RegenActive")],
  });

  const frontTires = new CfnAssetModel(scope, "FrontTiresModel", {
    assetModelName: `${MODEL_PREFIX} EV Front Tires`,
    assetModelProperties: [dbl("Pressure", "PSI"), dbl("Temperature", "°C")],
  });

  const rearTires = new CfnAssetModel(scope, "RearTiresModel", {
    assetModelName: `${MODEL_PREFIX} EV Rear Tires`,
    assetModelProperties: [dbl("Pressure", "PSI"), dbl("Temperature", "°C")],
  });

  const evModel = new CfnAssetModel(scope, "EvModel", {
    assetModelName: `${MODEL_PREFIX} Electric Vehicle`,
    assetModelProperties: [str("Location"), str("Machine ID"), str("Type")],
    assetModelHierarchies: [
      { name: "Battery", logicalId: "Battery", childAssetModelId: battery.attrAssetModelId },
      { name: "Charging", logicalId: "Charging", childAssetModelId: charging.attrAssetModelId },
      { name: "Thermal", logicalId: "Thermal", childAssetModelId: thermalMgmt.attrAssetModelId },
      { name: "FrontMotor", logicalId: "FrontMotor", childAssetModelId: frontMotor.attrAssetModelId },
      { name: "RearMotors", logicalId: "RearMotors", childAssetModelId: rearMotors.attrAssetModelId },
      { name: "Inverter", logicalId: "Inverter", childAssetModelId: inverterModel.attrAssetModelId },
      { name: "Brakes", logicalId: "Brakes", childAssetModelId: brakesModel.attrAssetModelId },
      { name: "FrontTires", logicalId: "FrontTires", childAssetModelId: frontTires.attrAssetModelId },
      { name: "RearTires", logicalId: "RearTires", childAssetModelId: rearTires.attrAssetModelId },
    ],
  });

  return { evModel, battery, charging, thermalMgmt, frontMotor, rearMotors, inverterModel, brakesModel, frontTires, rearTires };
}

// ── Nested Stack for a batch of EV instances ─────────────────────────

interface EvBatchProps extends NestedStackProps {
  models: Record<string, CfnAssetModel>;
  startIndex: number;
  count: number;
}

class EvBatchStack extends NestedStack {
  constructor(scope: Construct, id: string, props: EvBatchProps) {
    super(scope, id, props);

    const { models, startIndex, count } = props;
    const evModelId = models.evModel.attrAssetModelId;

    const subsystemMap: Record<string, { model: CfnAssetModel; hierarchy: string; aliasSegments: Record<string, string> }> = {
      battery:     { model: models.battery,       hierarchy: "Battery",     aliasSegments: { SOC: "Battery/SOC", Voltage: "Battery/Voltage", Temperature: "Battery/Temperature", Health: "Battery/Health" } },
      charging:    { model: models.charging,       hierarchy: "Charging",    aliasSegments: { Status: "Charging/Status", ChargeRate: "Charging/ChargeRate", TimeToFull: "Charging/TimeToFull", Cycles: "Charging/Cycles" } },
      thermal:     { model: models.thermalMgmt,    hierarchy: "Thermal",     aliasSegments: { CoolantTemp: "Thermal/CoolantTemp", FlowRate: "Thermal/FlowRate", CoolingActive: "Thermal/CoolingActive" } },
      frontMotor:  { model: models.frontMotor,     hierarchy: "FrontMotor",  aliasSegments: { RPM: "FrontMotor/RPM", Torque: "FrontMotor/Torque", Temperature: "FrontMotor/Temperature", Power: "FrontMotor/Power" } },
      rearMotors:  { model: models.rearMotors,     hierarchy: "RearMotors",  aliasSegments: { RPM: "RearMotors/RPM", Torque: "RearMotors/Torque", Temperature: "RearMotors/Temperature", Power: "RearMotors/Power" } },
      inverter:    { model: models.inverterModel,  hierarchy: "Inverter",    aliasSegments: { Temperature: "Inverter/Temperature", Efficiency: "Inverter/Efficiency", InputVoltage: "Inverter/InputVoltage" } },
      brakes:      { model: models.brakesModel,    hierarchy: "Brakes",      aliasSegments: { Pressure: "Brakes/Pressure", PadWear: "Brakes/PadWear", RegenActive: "Brakes/RegenActive" } },
      frontTires:  { model: models.frontTires,     hierarchy: "FrontTires",  aliasSegments: { Pressure: "FrontTires/Pressure", Temperature: "FrontTires/Temperature" } },
      rearTires:   { model: models.rearTires,      hierarchy: "RearTires",   aliasSegments: { Pressure: "RearTires/Pressure", Temperature: "RearTires/Temperature" } },
    };

    for (let i = 0; i < count; i++) {
      const idx = startIndex + i;
      const name = `EV-${String(idx).padStart(3, "0")}`;
      const extId = `${ALIAS_PREFIX}-${name}`.toLowerCase();

      // Top-level EV asset
      const evAsset = new CfnAsset(this, `EV${idx}`, {
        assetName: `${MODEL_PREFIX} ${name}`,
        assetModelId: evModelId,
        assetExternalId: extId,
        assetProperties: [
          { logicalId: "Location", alias: `${ALIAS_PREFIX}/${name}/Location`, notificationState: "DISABLED" },
          { logicalId: "MachineID", alias: `${ALIAS_PREFIX}/${name}/Machine ID`, notificationState: "DISABLED" },
          { logicalId: "Type", alias: `${ALIAS_PREFIX}/${name}/Type`, notificationState: "DISABLED" },
        ],
      });

      // Chain dependency to previous EV to avoid SiteWise rate limiting
      if (i > 0) {
        const prevIdx = startIndex + i - 1;
        const prevEvAsset = this.node.tryFindChild(`EV${prevIdx}`) as CfnAsset;
        if (prevEvAsset) evAsset.addDependency(prevEvAsset);
      }

      // Subsystem assets
      for (const [key, def] of Object.entries(subsystemMap)) {
        const subAsset = new CfnAsset(this, `EV${idx}${key}`, {
          assetName: `${MODEL_PREFIX} ${name}-${def.hierarchy}`,
          assetModelId: def.model.attrAssetModelId,
          assetExternalId: `${extId}-${key}`,
          assetProperties: Object.entries(def.aliasSegments).map(([propName, aliasPath]) => ({
            logicalId: propName,
            alias: `${ALIAS_PREFIX}/${name}/${aliasPath}`,
            notificationState: "DISABLED" as const,
          })),
        });
        subAsset.addDependency(evAsset);
      }
    }
  }
}

// ── Main EV Stack ────────────────────────────────────────────────────

export class EvStack extends Stack {
  public readonly evStateMachineArn: string;
  public readonly evBucketName: string;

  constructor(scope: Construct, id: string, props?: StackProps) {
    super(scope, id, props);

    // SiteWise models (shared across all batches)
    const models = createEvModels(this);

    // Create EV instances in nested stacks (batches of 50)
    const batches = Math.ceil(TOTAL_EVS / BATCH_SIZE);
    for (let b = 0; b < batches; b++) {
      const start = b * BATCH_SIZE + 1;
      const count = Math.min(BATCH_SIZE, TOTAL_EVS - b * BATCH_SIZE);
      new EvBatchStack(this, `Batch${b}`, { models, startIndex: start, count });
    }

    // Simulator
    const simulator = new EvSimulator(this, "Simulator", {
      aliasPrefix: ALIAS_PREFIX,
    });

    this.evStateMachineArn = simulator.stateMachineArn;
    this.evBucketName = simulator.bucketName;

    new CfnOutput(this, "EvStateMachineArn", { value: simulator.stateMachineArn });
  }
}
