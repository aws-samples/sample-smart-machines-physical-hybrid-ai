import { MachineTypeSchema, InstanceDef } from "./types";

/**
 * Excavator schema — matches V2 SiteWise property aliases exactly.
 *
 * Property alias convention: `Excavator-001/Engine/Temperature`
 * The alias path is built from component names in the tree.
 */
export const EXCAVATOR_SCHEMA: MachineTypeSchema = {
  name: "Excavator",
  key: "excavator",
  rootProperties: [
    { name: "Machine ID", logicalId: "MachineID", dataType: "STRING", typeName: "Attribute" },
    { name: "Type", logicalId: "Type", dataType: "STRING", typeName: "Attribute", defaultValue: "Oktank 3000" },
    { name: "Location", logicalId: "Location", dataType: "STRING", typeName: "Measurement" },
  ],
  components: [
    {
      name: "Engine",
      key: "engine",
      properties: [
        { name: "RPM", logicalId: "RPM", dataType: "DOUBLE", unit: "RPM", typeName: "Measurement" },
        { name: "Temperature", logicalId: "Temperature", dataType: "DOUBLE", unit: "Celsius", typeName: "Measurement" },
        { name: "OperatingHours", logicalId: "OperatingHours", dataType: "DOUBLE", unit: "Hours", typeName: "Measurement" },
        { name: "HighTemperatureAlarm", logicalId: "HighTemperatureAlarm", dataType: "BOOLEAN", typeName: "Measurement" },
        { name: "DiagnosticCode", logicalId: "DiagnosticCode", dataType: "STRING", typeName: "Measurement" },
      ],
      children: [
        {
          name: "Oil",
          key: "engine-oil",
          properties: [
            { name: "Temperature", logicalId: "Temperature", dataType: "DOUBLE", unit: "Celsius", typeName: "Measurement" },
            { name: "Pressure", logicalId: "Pressure", dataType: "DOUBLE", unit: "PSI", typeName: "Measurement" },
            { name: "Level", logicalId: "Level", dataType: "DOUBLE", unit: "Percentage", typeName: "Measurement" },
          ],
        },
        {
          name: "Coolant",
          key: "coolant",
          properties: [
            { name: "Temperature", logicalId: "Temperature", dataType: "DOUBLE", unit: "Celsius", typeName: "Measurement" },
            { name: "Level", logicalId: "Level", dataType: "DOUBLE", unit: "Percentage", typeName: "Measurement" },
            { name: "LowLevelAlarm", logicalId: "LowLevelAlarm", dataType: "BOOLEAN", typeName: "Measurement" },
            { name: "HighTemperatureAlarm", logicalId: "HighTemperatureAlarm", dataType: "BOOLEAN", typeName: "Measurement" },
          ],
        },
        {
          name: "Fuel",
          key: "fuel",
          properties: [
            { name: "Level", logicalId: "Level", dataType: "DOUBLE", unit: "Percentage", typeName: "Measurement" },
            { name: "ConsumptionRate", logicalId: "ConsumptionRate", dataType: "DOUBLE", unit: "Liters per Hour", typeName: "Measurement" },
          ],
        },
      ],
    },
    {
      name: "Hydraulic",
      key: "hydraulic",
      properties: [
        { name: "SystemPressure", logicalId: "SystemPressure", dataType: "DOUBLE", unit: "PSI", typeName: "Measurement" },
      ],
      children: [
        {
          name: "Pump",
          key: "hydraulic-pump",
          properties: [
            { name: "Pressure", logicalId: "Pressure", dataType: "DOUBLE", unit: "PSI", typeName: "Measurement" },
            { name: "RPM", logicalId: "RPM", dataType: "DOUBLE", unit: "RPM", typeName: "Measurement" },
          ],
        },
        {
          name: "Fluid",
          key: "hydraulic-fluid",
          properties: [
            { name: "Temperature", logicalId: "Temperature", dataType: "DOUBLE", unit: "Celsius", typeName: "Measurement" },
            { name: "Level", logicalId: "Level", dataType: "DOUBLE", unit: "Percentage", typeName: "Measurement" },
          ],
        },
      ],
    },
    {
      name: "Tracks",
      key: "tracks",
      properties: [],
      children: [
        {
          name: "Left",
          key: "left-track",
          properties: [
            { name: "Speed", logicalId: "Speed", dataType: "DOUBLE", unit: "km/h", typeName: "Measurement" },
            { name: "Tension", logicalId: "Tension", dataType: "DOUBLE", unit: "kN", typeName: "Measurement" },
          ],
        },
        {
          name: "Right",
          key: "right-track",
          properties: [
            { name: "Speed", logicalId: "Speed", dataType: "DOUBLE", unit: "km/h", typeName: "Measurement" },
            { name: "Tension", logicalId: "Tension", dataType: "DOUBLE", unit: "kN", typeName: "Measurement" },
          ],
        },
      ],
    },
  ],
};

/** V2-compatible alias overrides — maps component keys to alias path segments. */
export const EXCAVATOR_ALIAS_MAP: Record<string, string[]> = {
  "engine": ["Engine"],
  "engine-oil": ["Engine", "Oil"],
  "coolant": ["Engine", "Coolant"],
  "fuel": ["Engine", "Fuel"],
  "hydraulic": ["Hydraulic"],
  "hydraulic-pump": ["Hydraulic", "Pump"],
  "hydraulic-fluid": ["Hydraulic", "Fluid"],
  "tracks": ["Tracks"],
  "left-track": ["Tracks", "Left"],
  "right-track": ["Tracks", "Right"],
};

/** 20 excavator instances with V2-compatible machine IDs. */
export const EXCAVATOR_INSTANCES: InstanceDef[] = [
  { name: "Excavator-001", attributes: { MachineID: "9282" } },
  { name: "Excavator-002", attributes: { MachineID: "0234" } },
  { name: "Excavator-003", attributes: { MachineID: "8932" } },
  { name: "Excavator-004", attributes: { MachineID: "1036" } },
  { name: "Excavator-005", attributes: { MachineID: "5647" } },
  { name: "Excavator-006", attributes: { MachineID: "3128" } },
  { name: "Excavator-007", attributes: { MachineID: "7891" } },
  { name: "Excavator-008", attributes: { MachineID: "4562" } },
  { name: "Excavator-009", attributes: { MachineID: "2309" } },
  { name: "Excavator-010", attributes: { MachineID: "6754" } },
  { name: "Excavator-011", attributes: { MachineID: "1928" } },
  { name: "Excavator-012", attributes: { MachineID: "8403" } },
  { name: "Excavator-013", attributes: { MachineID: "5219" } },
  { name: "Excavator-014", attributes: { MachineID: "9876" } },
  { name: "Excavator-015", attributes: { MachineID: "3045" } },
  { name: "Excavator-016", attributes: { MachineID: "7632" } },
  { name: "Excavator-017", attributes: { MachineID: "4187" } },
  { name: "Excavator-018", attributes: { MachineID: "6520" } },
  { name: "Excavator-019", attributes: { MachineID: "2794" } },
  { name: "Excavator-020", attributes: { MachineID: "8361" } },
];
