import { MachineTypeSchema, InstanceDef } from "./types";

export const TRUCK_SCHEMA: MachineTypeSchema = {
  name: "Truck",
  key: "truck",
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
      name: "Transmission", key: "transmission",
      properties: [
        { name: "CurrentGear", logicalId: "CurrentGear", dataType: "INTEGER", typeName: "Measurement" },
        { name: "Temperature", logicalId: "Temperature", dataType: "DOUBLE", unit: "Celsius", typeName: "Measurement" },
        { name: "Pressure", logicalId: "Pressure", dataType: "DOUBLE", unit: "PSI", typeName: "Measurement" },
      ],
    },
    {
      name: "BrakeSystem", key: "brakes",
      properties: [
        { name: "Pressure", logicalId: "Pressure", dataType: "DOUBLE", unit: "PSI", typeName: "Measurement" },
        { name: "Temperature", logicalId: "Temperature", dataType: "DOUBLE", unit: "Celsius", typeName: "Measurement" },
        { name: "WearPercentage", logicalId: "WearPercentage", dataType: "DOUBLE", unit: "%", typeName: "Measurement" },
      ],
    },
    {
      name: "Tires", key: "tires", properties: [],
      children: [
        { name: "FrontLeft", key: "fl-tire", properties: [
          { name: "Pressure", logicalId: "Pressure", dataType: "DOUBLE", unit: "PSI", typeName: "Measurement" },
          { name: "Temperature", logicalId: "Temperature", dataType: "DOUBLE", unit: "Celsius", typeName: "Measurement" },
          { name: "TreadDepth", logicalId: "TreadDepth", dataType: "DOUBLE", unit: "mm", typeName: "Measurement" },
        ]},
        { name: "FrontRight", key: "fr-tire", properties: [
          { name: "Pressure", logicalId: "Pressure", dataType: "DOUBLE", unit: "PSI", typeName: "Measurement" },
          { name: "Temperature", logicalId: "Temperature", dataType: "DOUBLE", unit: "Celsius", typeName: "Measurement" },
          { name: "TreadDepth", logicalId: "TreadDepth", dataType: "DOUBLE", unit: "mm", typeName: "Measurement" },
        ]},
        { name: "RearLeft", key: "rl-tire", properties: [
          { name: "Pressure", logicalId: "Pressure", dataType: "DOUBLE", unit: "PSI", typeName: "Measurement" },
          { name: "Temperature", logicalId: "Temperature", dataType: "DOUBLE", unit: "Celsius", typeName: "Measurement" },
          { name: "TreadDepth", logicalId: "TreadDepth", dataType: "DOUBLE", unit: "mm", typeName: "Measurement" },
        ]},
        { name: "RearRight", key: "rr-tire", properties: [
          { name: "Pressure", logicalId: "Pressure", dataType: "DOUBLE", unit: "PSI", typeName: "Measurement" },
          { name: "Temperature", logicalId: "Temperature", dataType: "DOUBLE", unit: "Celsius", typeName: "Measurement" },
          { name: "TreadDepth", logicalId: "TreadDepth", dataType: "DOUBLE", unit: "mm", typeName: "Measurement" },
        ]},
      ],
    },
    {
      name: "Cargo", key: "cargo",
      properties: [
        { name: "CurrentWeight", logicalId: "CurrentWeight", dataType: "DOUBLE", unit: "kg", typeName: "Measurement" },
        { name: "LoadStatus", logicalId: "LoadStatus", dataType: "STRING", typeName: "Measurement" },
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

export const TRUCK_ALIAS_MAP: Record<string, string[]> = {
  "engine": ["Engine"],
  "transmission": ["Transmission"],
  "brakes": ["BrakeSystem"],
  "tires": ["Tires"],
  "fl-tire": ["Tires", "FrontLeft"],
  "fr-tire": ["Tires", "FrontRight"],
  "rl-tire": ["Tires", "RearLeft"],
  "rr-tire": ["Tires", "RearRight"],
  "cargo": ["Cargo"],
  "fuel": ["Fuel"],
};

export const TRUCK_INSTANCES: InstanceDef[] = Array.from({ length: 10 }, (_, i) => ({
  name: `Truck-${String(i + 1).padStart(3, "0")}`,
  attributes: {},
}));
