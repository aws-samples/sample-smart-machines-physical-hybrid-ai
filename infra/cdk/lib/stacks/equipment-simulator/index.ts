import { Construct } from "constructs";
import { StackProps } from "aws-cdk-lib";
import { Stack } from "../../common/stack";
import {
  EquipmentSimulator,
  TRUCK_FIELDS,
  TANK_TRUCK_FIELDS,
  GENERATOR_FIELDS,
  PUMP_FIELDS,
  PRINTER_FIELDS,
} from "../simulator/equipment";
import * as path from "path";

export class EquipmentSimulatorStack extends Stack {
  public readonly truckStateMachineArn: string;
  public readonly tankTruckStateMachineArn: string;
  public readonly generatorStateMachineArn: string;
  public readonly pumpStateMachineArn: string;
  public readonly printerStateMachineArn: string;

  constructor(scope: Construct, id: string, props?: StackProps) {
    super(scope, id, props);

    const dataDir = path.join(__dirname, "..", "simulator", "equipment", "data");

    const trucks = new EquipmentSimulator(this, "Trucks", {
      aliasPrefix: "v3",
      machineType: "truck",
      dataSourcePath: path.join(dataDir, "trucks"),
      fieldMappings: TRUCK_FIELDS,
    });
    this.truckStateMachineArn = trucks.stateMachineArn;

    const tankTrucks = new EquipmentSimulator(this, "TankTrucks", {
      aliasPrefix: "v3",
      machineType: "tankTruck",
      dataSourcePath: path.join(dataDir, "tank-trucks"),
      fieldMappings: TANK_TRUCK_FIELDS,
    });
    this.tankTruckStateMachineArn = tankTrucks.stateMachineArn;

    const generators = new EquipmentSimulator(this, "Generators", {
      aliasPrefix: "v3",
      machineType: "generator",
      dataSourcePath: path.join(dataDir, "generators"),
      fieldMappings: GENERATOR_FIELDS,
    });
    this.generatorStateMachineArn = generators.stateMachineArn;

    const pumps = new EquipmentSimulator(this, "Pumps", {
      aliasPrefix: "v3",
      machineType: "pump",
      dataSourcePath: path.join(dataDir, "pumps"),
      fieldMappings: PUMP_FIELDS,
    });
    this.pumpStateMachineArn = pumps.stateMachineArn;

    const printers = new EquipmentSimulator(this, "Printers", {
      aliasPrefix: "v3",
      machineType: "printer",
      dataSourcePath: path.join(dataDir, "printers"),
      fieldMappings: PRINTER_FIELDS,
    });
    this.printerStateMachineArn = printers.stateMachineArn;
  }
}
