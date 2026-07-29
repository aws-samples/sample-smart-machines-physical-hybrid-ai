import { MachineTypeSchema, InstanceDef } from "./types";

export const PUMP_SCHEMA: MachineTypeSchema = {
  name: "IndustrialPump",
  key: "pump",
  rootProperties: [
    { name: "Location", logicalId: "Location", dataType: "STRING", typeName: "Measurement" },
  ],
  components: [
    {
      name: "Motor", key: "motor",
      properties: [
        { name: "RPM", logicalId: "RPM", dataType: "DOUBLE", unit: "RPM", typeName: "Measurement" },
        { name: "Temperature", logicalId: "Temperature", dataType: "DOUBLE", unit: "Celsius", typeName: "Measurement" },
        { name: "Current", logicalId: "Current", dataType: "DOUBLE", unit: "A", typeName: "Measurement" },
        { name: "Power", logicalId: "Power", dataType: "DOUBLE", unit: "kW", typeName: "Measurement" },
      ],
    },
    {
      name: "Impeller", key: "impeller",
      properties: [
        { name: "Speed", logicalId: "Speed", dataType: "DOUBLE", unit: "RPM", typeName: "Measurement" },
        { name: "Vibration", logicalId: "Vibration", dataType: "DOUBLE", unit: "mm/s", typeName: "Measurement" },
        { name: "WearPercentage", logicalId: "WearPercentage", dataType: "DOUBLE", unit: "%", typeName: "Measurement" },
      ],
    },
    {
      name: "Inlet", key: "inlet",
      properties: [
        { name: "Pressure", logicalId: "Pressure", dataType: "DOUBLE", unit: "PSI", typeName: "Measurement" },
        { name: "Temperature", logicalId: "Temperature", dataType: "DOUBLE", unit: "Celsius", typeName: "Measurement" },
        { name: "FlowRate", logicalId: "FlowRate", dataType: "DOUBLE", unit: "L/min", typeName: "Measurement" },
      ],
    },
    {
      name: "Outlet", key: "outlet",
      properties: [
        { name: "Pressure", logicalId: "Pressure", dataType: "DOUBLE", unit: "PSI", typeName: "Measurement" },
        { name: "Temperature", logicalId: "Temperature", dataType: "DOUBLE", unit: "Celsius", typeName: "Measurement" },
        { name: "FlowRate", logicalId: "FlowRate", dataType: "DOUBLE", unit: "L/min", typeName: "Measurement" },
      ],
    },
    {
      name: "Seal", key: "seal",
      properties: [
        { name: "Temperature", logicalId: "Temperature", dataType: "DOUBLE", unit: "Celsius", typeName: "Measurement" },
        { name: "Pressure", logicalId: "Pressure", dataType: "DOUBLE", unit: "PSI", typeName: "Measurement" },
        { name: "LeakDetection", logicalId: "LeakDetection", dataType: "STRING", typeName: "Measurement" },
      ],
    },
  ],
};

export const PUMP_ALIAS_MAP: Record<string, string[]> = {
  "motor": ["Motor"],
  "impeller": ["Impeller"],
  "inlet": ["Inlet"],
  "outlet": ["Outlet"],
  "seal": ["Seal"],
};

export const PUMP_INSTANCES: InstanceDef[] = Array.from({ length: 3 }, (_, i) => ({
  name: `Pump-${String(i + 1).padStart(3, "0")}`,
  attributes: {},
}));
