import { Construct } from "constructs";
import { StackProps } from "aws-cdk-lib";
import { Stack } from "../../common/stack";
import { MachineModels } from "../sitewise/machine-models";
import { MachineFleet } from "../sitewise/machine-fleet";
import { TRUCK_SCHEMA, TRUCK_INSTANCES, TRUCK_ALIAS_MAP } from "../sitewise/truck";
import { TANK_TRUCK_SCHEMA, TANK_TRUCK_INSTANCES, TANK_TRUCK_ALIAS_MAP } from "../sitewise/tank-truck";
import { PRINTER_SCHEMA, PRINTER_INSTANCES, PRINTER_ALIAS_MAP } from "../sitewise/printer";
import { GENERATOR_SCHEMA, GENERATOR_INSTANCES, GENERATOR_ALIAS_MAP } from "../sitewise/generator";
import { PUMP_SCHEMA, PUMP_INSTANCES, PUMP_ALIAS_MAP } from "../sitewise/pump";

export class EquipmentStack extends Stack {
  constructor(scope: Construct, id: string, props?: StackProps) {
    super(scope, id, props);

    const prefix = "V3";
    const aliasPrefix = "v3";

    const truckModels = new MachineModels(this, "TruckModels", { schema: TRUCK_SCHEMA, modelPrefix: prefix });
    new MachineFleet(this, "Trucks", { schema: TRUCK_SCHEMA, models: truckModels, instances: TRUCK_INSTANCES, aliasMap: TRUCK_ALIAS_MAP, aliasPrefix, namePrefix: prefix });

    const tankTruckModels = new MachineModels(this, "TankTruckModels", { schema: TANK_TRUCK_SCHEMA, modelPrefix: prefix });
    new MachineFleet(this, "TankTrucks", { schema: TANK_TRUCK_SCHEMA, models: tankTruckModels, instances: TANK_TRUCK_INSTANCES, aliasMap: TANK_TRUCK_ALIAS_MAP, aliasPrefix, namePrefix: prefix });

    const printerModels = new MachineModels(this, "PrinterModels", { schema: PRINTER_SCHEMA, modelPrefix: prefix });
    new MachineFleet(this, "Printers", { schema: PRINTER_SCHEMA, models: printerModels, instances: PRINTER_INSTANCES, aliasMap: PRINTER_ALIAS_MAP, aliasPrefix, namePrefix: prefix });

    const generatorModels = new MachineModels(this, "GeneratorModels", { schema: GENERATOR_SCHEMA, modelPrefix: prefix });
    new MachineFleet(this, "Generators", { schema: GENERATOR_SCHEMA, models: generatorModels, instances: GENERATOR_INSTANCES, aliasMap: GENERATOR_ALIAS_MAP, aliasPrefix, namePrefix: prefix });

    const pumpModels = new MachineModels(this, "PumpModels", { schema: PUMP_SCHEMA, modelPrefix: prefix });
    new MachineFleet(this, "Pumps", { schema: PUMP_SCHEMA, models: pumpModels, instances: PUMP_INSTANCES, aliasMap: PUMP_ALIAS_MAP, aliasPrefix, namePrefix: prefix });
  }
}
