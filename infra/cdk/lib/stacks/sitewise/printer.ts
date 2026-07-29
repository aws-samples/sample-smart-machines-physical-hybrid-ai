import { MachineTypeSchema, InstanceDef } from "./types";

export const PRINTER_SCHEMA: MachineTypeSchema = {
  name: "Printer",
  key: "printer",
  rootProperties: [
    { name: "PrinterStatus", logicalId: "PrinterStatus", dataType: "STRING", typeName: "Measurement" },
  ],
  components: [
    {
      name: "Extruder", key: "extruder",
      properties: [
        { name: "Temperature", logicalId: "Temperature", dataType: "DOUBLE", unit: "Celsius", typeName: "Measurement" },
        { name: "TargetTemperature", logicalId: "TargetTemperature", dataType: "DOUBLE", unit: "Celsius", typeName: "Measurement" },
        { name: "FlowRate", logicalId: "FlowRate", dataType: "DOUBLE", unit: "mm3/s", typeName: "Measurement" },
        { name: "FilamentStatus", logicalId: "FilamentStatus", dataType: "BOOLEAN", typeName: "Measurement" },
        { name: "HighTemperatureAlarm", logicalId: "HighTemperatureAlarm", dataType: "BOOLEAN", typeName: "Measurement" },
      ],
    },
    {
      name: "Bed", key: "bed",
      properties: [
        { name: "Temperature", logicalId: "Temperature", dataType: "DOUBLE", unit: "Celsius", typeName: "Measurement" },
        { name: "TargetTemperature", logicalId: "TargetTemperature", dataType: "DOUBLE", unit: "Celsius", typeName: "Measurement" },
        { name: "BedLeveled", logicalId: "BedLeveled", dataType: "BOOLEAN", typeName: "Measurement" },
      ],
    },
    {
      name: "Chamber", key: "chamber",
      properties: [
        { name: "Temperature", logicalId: "Temperature", dataType: "DOUBLE", unit: "Celsius", typeName: "Measurement" },
        { name: "LightStatus", logicalId: "LightStatus", dataType: "BOOLEAN", typeName: "Measurement" },
      ],
    },
    {
      name: "PrintJob", key: "print-job",
      properties: [
        { name: "JobStatus", logicalId: "JobStatus", dataType: "STRING", typeName: "Measurement" },
        { name: "ProgressPercentage", logicalId: "ProgressPercentage", dataType: "DOUBLE", unit: "%", typeName: "Measurement" },
        { name: "EstimatedTimeRemaining", logicalId: "EstimatedTimeRemaining", dataType: "INTEGER", unit: "Seconds", typeName: "Measurement" },
        { name: "LayerNumber", logicalId: "LayerNumber", dataType: "INTEGER", typeName: "Measurement" },
      ],
    },
    {
      name: "Filament", key: "filament", properties: [],
      children: [
        { name: "Slot1", key: "slot-1", properties: [
          { name: "FilamentPresent", logicalId: "FilamentPresent", dataType: "BOOLEAN", typeName: "Measurement" },
          { name: "MaterialType", logicalId: "MaterialType", dataType: "STRING", typeName: "Measurement" },
          { name: "RemainingPercentage", logicalId: "RemainingPercentage", dataType: "DOUBLE", unit: "%", typeName: "Measurement" },
        ]},
        { name: "Slot2", key: "slot-2", properties: [
          { name: "FilamentPresent", logicalId: "FilamentPresent", dataType: "BOOLEAN", typeName: "Measurement" },
          { name: "MaterialType", logicalId: "MaterialType", dataType: "STRING", typeName: "Measurement" },
          { name: "RemainingPercentage", logicalId: "RemainingPercentage", dataType: "DOUBLE", unit: "%", typeName: "Measurement" },
        ]},
        { name: "Slot3", key: "slot-3", properties: [
          { name: "FilamentPresent", logicalId: "FilamentPresent", dataType: "BOOLEAN", typeName: "Measurement" },
          { name: "MaterialType", logicalId: "MaterialType", dataType: "STRING", typeName: "Measurement" },
          { name: "RemainingPercentage", logicalId: "RemainingPercentage", dataType: "DOUBLE", unit: "%", typeName: "Measurement" },
        ]},
        { name: "Slot4", key: "slot-4", properties: [
          { name: "FilamentPresent", logicalId: "FilamentPresent", dataType: "BOOLEAN", typeName: "Measurement" },
          { name: "MaterialType", logicalId: "MaterialType", dataType: "STRING", typeName: "Measurement" },
          { name: "RemainingPercentage", logicalId: "RemainingPercentage", dataType: "DOUBLE", unit: "%", typeName: "Measurement" },
        ]},
      ],
    },
    {
      name: "Cooling", key: "cooling",
      properties: [
        { name: "FanSpeed", logicalId: "FanSpeed", dataType: "DOUBLE", unit: "%", typeName: "Measurement" },
      ],
    },
  ],
};

export const PRINTER_ALIAS_MAP: Record<string, string[]> = {
  "extruder": ["Extruder"],
  "bed": ["Bed"],
  "chamber": ["Chamber"],
  "print-job": ["PrintJob"],
  "filament": ["Filament"],
  "slot-1": ["Filament", "Slot1"],
  "slot-2": ["Filament", "Slot2"],
  "slot-3": ["Filament", "Slot3"],
  "slot-4": ["Filament", "Slot4"],
  "cooling": ["Cooling"],
};

export const PRINTER_INSTANCES: InstanceDef[] = Array.from({ length: 5 }, (_, i) => ({
  name: `Printer-${String(i + 1).padStart(3, "0")}`,
  attributes: {},
}));
