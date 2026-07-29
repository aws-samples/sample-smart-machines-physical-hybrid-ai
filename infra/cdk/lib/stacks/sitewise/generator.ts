import { MachineTypeSchema, InstanceDef } from "./types";

export const GENERATOR_SCHEMA: MachineTypeSchema = {
  name: "Generator",
  key: "generator",
  rootProperties: [
    { name: "Location", logicalId: "Location", dataType: "STRING", typeName: "Measurement" },
  ],
  components: [
    {
      name: "Engine", key: "engine",
      properties: [
        { name: "RPM", logicalId: "RPM", dataType: "DOUBLE", unit: "RPM", typeName: "Measurement" },
        { name: "Temperature", logicalId: "Temperature", dataType: "DOUBLE", unit: "Celsius", typeName: "Measurement" },
        { name: "OperatingHours", logicalId: "OperatingHours", dataType: "DOUBLE", typeName: "Measurement" },
      ],
    },
    {
      name: "Alternator", key: "alternator",
      properties: [
        { name: "Voltage", logicalId: "Voltage", dataType: "DOUBLE", unit: "V", typeName: "Measurement" },
        { name: "Current", logicalId: "Current", dataType: "DOUBLE", unit: "A", typeName: "Measurement" },
        { name: "Frequency", logicalId: "Frequency", dataType: "DOUBLE", unit: "Hz", typeName: "Measurement" },
        { name: "PowerOutput", logicalId: "PowerOutput", dataType: "DOUBLE", unit: "kW", typeName: "Measurement" },
      ],
    },
    {
      name: "Fuel", key: "fuel",
      properties: [
        { name: "Level", logicalId: "Level", dataType: "DOUBLE", unit: "%", typeName: "Measurement" },
        { name: "ConsumptionRate", logicalId: "ConsumptionRate", dataType: "DOUBLE", unit: "L/h", typeName: "Measurement" },
        { name: "RuntimeRemaining", logicalId: "RuntimeRemaining", dataType: "DOUBLE", unit: "hours", typeName: "Measurement" },
      ],
    },
    {
      name: "Cooling", key: "cooling",
      properties: [
        { name: "Temperature", logicalId: "Temperature", dataType: "DOUBLE", unit: "Celsius", typeName: "Measurement" },
        { name: "CoolantLevel", logicalId: "CoolantLevel", dataType: "DOUBLE", unit: "%", typeName: "Measurement" },
      ],
    },
    {
      name: "ControlPanel", key: "control-panel",
      properties: [
        { name: "LoadPercentage", logicalId: "LoadPercentage", dataType: "DOUBLE", unit: "%", typeName: "Measurement" },
        { name: "Status", logicalId: "Status", dataType: "STRING", typeName: "Measurement" },
      ],
    },
  ],
};

export const GENERATOR_ALIAS_MAP: Record<string, string[]> = {
  "engine": ["Engine"],
  "alternator": ["Alternator"],
  "fuel": ["Fuel"],
  "cooling": ["Cooling"],
  "control-panel": ["ControlPanel"],
};

export const GENERATOR_INSTANCES: InstanceDef[] = Array.from({ length: 3 }, (_, i) => ({
  name: `Generator-${String(i + 1).padStart(3, "0")}`,
  attributes: {},
}));
