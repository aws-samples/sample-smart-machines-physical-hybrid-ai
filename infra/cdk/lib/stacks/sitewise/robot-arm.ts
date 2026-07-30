import { MachineTypeSchema, InstanceDef } from "./types";

/**
 * Robot Arm schema — 6-axis industrial robot arm.
 *
 * Subsystems: Base, Shoulder Joint, Elbow Joint, Wrist, End Effector, Controller.
 * Failure scenarios: joint wear → precision loss, motor overheating, calibration drift.
 */
export const ROBOT_ARM_SCHEMA: MachineTypeSchema = {
  name: "Robot Arm",
  key: "robot-arm",
  rootProperties: [
    { name: "Machine ID", logicalId: "MachineID", dataType: "STRING", typeName: "Attribute" },
    { name: "Type", logicalId: "Type", dataType: "STRING", typeName: "Attribute", defaultValue: "Oktank RA-600" },
    { name: "Location", logicalId: "Location", dataType: "STRING", typeName: "Measurement" },
  ],
  components: [
    {
      name: "Base",
      key: "base",
      properties: [
        { name: "RotationAngle", logicalId: "RotationAngle", dataType: "DOUBLE", unit: "Degrees", typeName: "Measurement" },
        { name: "Speed", logicalId: "Speed", dataType: "DOUBLE", unit: "deg/s", typeName: "Measurement" },
        { name: "Torque", logicalId: "Torque", dataType: "DOUBLE", unit: "Nm", typeName: "Measurement" },
      ],
    },
    {
      name: "Shoulder",
      key: "shoulder",
      properties: [
        { name: "Angle", logicalId: "Angle", dataType: "DOUBLE", unit: "Degrees", typeName: "Measurement" },
        { name: "Temperature", logicalId: "Temperature", dataType: "DOUBLE", unit: "Celsius", typeName: "Measurement" },
        { name: "Vibration", logicalId: "Vibration", dataType: "DOUBLE", unit: "mm/s", typeName: "Measurement" },
        { name: "Wear", logicalId: "Wear", dataType: "DOUBLE", unit: "Percentage", typeName: "Measurement" },
      ],
    },
    {
      name: "Elbow",
      key: "elbow",
      properties: [
        { name: "Angle", logicalId: "Angle", dataType: "DOUBLE", unit: "Degrees", typeName: "Measurement" },
        { name: "Temperature", logicalId: "Temperature", dataType: "DOUBLE", unit: "Celsius", typeName: "Measurement" },
        { name: "Vibration", logicalId: "Vibration", dataType: "DOUBLE", unit: "mm/s", typeName: "Measurement" },
        { name: "Wear", logicalId: "Wear", dataType: "DOUBLE", unit: "Percentage", typeName: "Measurement" },
      ],
    },
    {
      name: "Wrist",
      key: "wrist",
      properties: [
        { name: "Angle", logicalId: "Angle", dataType: "DOUBLE", unit: "Degrees", typeName: "Measurement" },
        { name: "Temperature", logicalId: "Temperature", dataType: "DOUBLE", unit: "Celsius", typeName: "Measurement" },
        { name: "Vibration", logicalId: "Vibration", dataType: "DOUBLE", unit: "mm/s", typeName: "Measurement" },
      ],
    },
    {
      name: "EndEffector",
      key: "end-effector",
      properties: [
        { name: "GripForce", logicalId: "GripForce", dataType: "DOUBLE", unit: "N", typeName: "Measurement" },
        { name: "Temperature", logicalId: "Temperature", dataType: "DOUBLE", unit: "Celsius", typeName: "Measurement" },
        { name: "CycleCount", logicalId: "CycleCount", dataType: "DOUBLE", unit: "Cycles", typeName: "Measurement" },
      ],
    },
    {
      name: "Controller",
      key: "controller",
      properties: [
        { name: "CpuLoad", logicalId: "CpuLoad", dataType: "DOUBLE", unit: "Percentage", typeName: "Measurement" },
        { name: "ProgramStatus", logicalId: "ProgramStatus", dataType: "STRING", typeName: "Measurement" },
        { name: "CalibrationOffset", logicalId: "CalibrationOffset", dataType: "DOUBLE", unit: "mm", typeName: "Measurement" },
        { name: "ErrorCode", logicalId: "ErrorCode", dataType: "STRING", typeName: "Measurement" },
      ],
    },
  ],
};

export const ROBOT_ARM_ALIAS_MAP: Record<string, string[]> = {
  "base": ["Base"],
  "shoulder": ["Shoulder"],
  "elbow": ["Elbow"],
  "wrist": ["Wrist"],
  "end-effector": ["EndEffector"],
  "controller": ["Controller"],
};

/** 10 robot arm instances. */
export const ROBOT_ARM_INSTANCES: InstanceDef[] = [
  { name: "RobotArm-001", attributes: { MachineID: "RA-4201" } },
  { name: "RobotArm-002", attributes: { MachineID: "RA-4202" } },
  { name: "RobotArm-003", attributes: { MachineID: "RA-4203" } },
  { name: "RobotArm-004", attributes: { MachineID: "RA-4204" } },
  { name: "RobotArm-005", attributes: { MachineID: "RA-4205" } },
  { name: "RobotArm-006", attributes: { MachineID: "RA-4206" } },
  { name: "RobotArm-007", attributes: { MachineID: "RA-4207" } },
  { name: "RobotArm-008", attributes: { MachineID: "RA-4208" } },
  { name: "RobotArm-009", attributes: { MachineID: "RA-4209" } },
  { name: "RobotArm-010", attributes: { MachineID: "RA-4210" } },
];
