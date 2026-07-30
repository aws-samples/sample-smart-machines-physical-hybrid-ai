import { Construct } from "constructs";
import { StackProps } from "aws-cdk-lib";
import { Stack } from "../../common/stack";
import { MachineModels } from "./machine-models";
import { MachineFleet } from "./machine-fleet";
import { EXCAVATOR_SCHEMA, EXCAVATOR_INSTANCES, EXCAVATOR_ALIAS_MAP } from "./excavator";
import { ROBOT_ARM_SCHEMA, ROBOT_ARM_INSTANCES, ROBOT_ARM_ALIAS_MAP } from "./robot-arm";

export class SiteWiseStack extends Stack {
  constructor(scope: Construct, id: string, props?: StackProps) {
    super(scope, id, props);

    const prefix = "V3";
    const aliasPrefix = "v3";

    // ── Excavators (20 units) ────────────────────────────────────────
    const excavatorModels = new MachineModels(this, "ExcavatorModels", { schema: EXCAVATOR_SCHEMA, modelPrefix: prefix });
    new MachineFleet(this, "Excavators", { schema: EXCAVATOR_SCHEMA, models: excavatorModels, instances: EXCAVATOR_INSTANCES, aliasMap: EXCAVATOR_ALIAS_MAP, aliasPrefix, namePrefix: prefix });

    // ── Robot Arms (10 units) ────────────────────────────────────────
    const robotArmModels = new MachineModels(this, "RobotArmModels", { schema: ROBOT_ARM_SCHEMA, modelPrefix: prefix });
    new MachineFleet(this, "RobotArms", { schema: ROBOT_ARM_SCHEMA, models: robotArmModels, instances: ROBOT_ARM_INSTANCES, aliasMap: ROBOT_ARM_ALIAS_MAP, aliasPrefix, namePrefix: prefix });
  }
}
