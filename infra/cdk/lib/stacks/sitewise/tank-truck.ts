import { MachineTypeSchema, InstanceDef } from "./types";

export const TANK_TRUCK_SCHEMA: MachineTypeSchema = {
  name: "TankTruck",
  key: "tankTruck",
  rootProperties: [
    { name: "Location", logicalId: "Location", dataType: "STRING", typeName: "Measurement" },
  ],
  components: [
    {
      name: "Tank", key: "tank",
      properties: [
        { name: "CurrentLevel", logicalId: "CurrentLevel", dataType: "DOUBLE", unit: "L", typeName: "Measurement" },
        { name: "Temperature", logicalId: "Temperature", dataType: "DOUBLE", unit: "Celsius", typeName: "Measurement" },
        { name: "Pressure", logicalId: "Pressure", dataType: "DOUBLE", unit: "PSI", typeName: "Measurement" },
      ],
    },
    {
      name: "Pump", key: "pump",
      properties: [
        { name: "FlowRate", logicalId: "FlowRate", dataType: "DOUBLE", unit: "L/min", typeName: "Measurement" },
        { name: "Pressure", logicalId: "Pressure", dataType: "DOUBLE", unit: "PSI", typeName: "Measurement" },
        { name: "Status", logicalId: "Status", dataType: "STRING", typeName: "Measurement" },
      ],
    },
    {
      name: "Hose", key: "hose",
      properties: [
        { name: "Pressure", logicalId: "Pressure", dataType: "DOUBLE", unit: "PSI", typeName: "Measurement" },
        { name: "Temperature", logicalId: "Temperature", dataType: "DOUBLE", unit: "Celsius", typeName: "Measurement" },
        { name: "ConnectionStatus", logicalId: "ConnectionStatus", dataType: "STRING", typeName: "Measurement" },
      ],
    },
    {
      name: "Engine", key: "engine",
      properties: [
        { name: "RPM", logicalId: "RPM", dataType: "DOUBLE", unit: "RPM", typeName: "Measurement" },
        { name: "Temperature", logicalId: "Temperature", dataType: "DOUBLE", unit: "Celsius", typeName: "Measurement" },
        { name: "OperatingHours", logicalId: "OperatingHours", dataType: "DOUBLE", typeName: "Measurement" },
      ],
    },
    {
      name: "Fuel", key: "fuel",
      properties: [
        { name: "Level", logicalId: "Level", dataType: "DOUBLE", unit: "%", typeName: "Measurement" },
        { name: "ConsumptionRate", logicalId: "ConsumptionRate", dataType: "DOUBLE", unit: "L/h", typeName: "Measurement" },
      ],
    },
  ],
};

export const TANK_TRUCK_ALIAS_MAP: Record<string, string[]> = {
  "tank": ["Tank"],
  "pump": ["Pump"],
  "hose": ["Hose"],
  "engine": ["Engine"],
  "fuel": ["Fuel"],
};

export const TANK_TRUCK_INSTANCES: InstanceDef[] = Array.from({ length: 2 }, (_, i) => ({
  name: `TankTruck-${String(i + 1).padStart(3, "0")}`,
  attributes: {},
}));
