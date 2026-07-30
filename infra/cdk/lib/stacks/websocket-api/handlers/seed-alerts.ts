import { randomUUID } from "crypto";

export interface AlertItem {
  machineId: string;
  "timestamp#id": string;
  id: string;
  machineName: string;
  severity: "critical" | "high" | "genai" | "anomaly";
  title: string;
  message: string;
  timestamp: string;
  acknowledged: boolean;
}

function makeAlert(
  machineId: string, machineName: string,
  severity: AlertItem["severity"], title: string, message: string,
  hoursAgo: number, acknowledged = false,
): AlertItem {
  const id = randomUUID();
  const timestamp = new Date(Date.now() - hoursAgo * 3600000).toISOString();
  return { machineId, "timestamp#id": `${timestamp}#${id}`, id, machineName, severity, title, message, timestamp, acknowledged };
}

export const seedAlerts: AlertItem[] = [
  makeAlert("excavator-001", "Excavator-001", "critical", "Engine Temperature Critical", "Engine temperature exceeded 105°C. Immediate cooldown required. Possible coolant system failure.", 1, false),
  makeAlert("excavator-001", "Excavator-001", "genai", "Predictive: Coolant Pump Wear", "AI model predicts coolant pump degradation within 40 operating hours based on temperature trend analysis.", 2, false),
  makeAlert("excavator-003", "Excavator-003", "high", "Hydraulic Pressure Fluctuation", "Hydraulic system pressure fluctuating between 1800-3200 PSI. Possible seal degradation.", 3, false),
  makeAlert("excavator-003", "Excavator-003", "anomaly", "Abnormal Vibration Pattern", "Machine learning detected unusual vibration signature during idle. Possible bearing wear.", 4, true),
  makeAlert("excavator-007", "Excavator-007", "genai", "Predictive: Hydraulic Filter", "AI analysis suggests hydraulic filter replacement within 50 operating hours based on pressure trends.", 5, true),
  makeAlert("excavator-007", "Excavator-007", "anomaly", "RPM Fluctuation Anomaly", "Engine RPM showing irregular patterns during idle. Possible fuel injection issue.", 3, false),
  makeAlert("excavator-009", "Excavator-009", "high", "Hydraulic Fluid Level Low", "Hydraulic fluid level dropped below minimum threshold. Possible leak in return line.", 1, false),
  makeAlert("excavator-009", "Excavator-009", "anomaly", "Track Tension Anomaly", "Left track tension sensor showing irregular readings. May indicate sensor fault or actual tension issue.", 6, false),
  makeAlert("excavator-012", "Excavator-012", "high", "Fuel Consumption Abnormal", "Fuel consumption rate 35% above baseline for the past 24 hours. No change in workload.", 8, true),
  makeAlert("excavator-015", "Excavator-015", "critical", "Engine High Temperature Alarm", "Engine temperature exceeded 100°C during heavy load. Emergency shutdown recommended.", 0.5, false),
  makeAlert("excavator-015", "Excavator-015", "genai", "Predictive: Engine Oil Degradation", "AI model predicts engine oil degradation. Recommend oil analysis and potential change within 20 hours.", 7, true),
  makeAlert("excavator-005", "Excavator-005", "high", "Oil Pressure Warning", "Oil pressure sensor reporting intermittent low readings. Engine oil level normal.", 2, false),
  makeAlert("system", "Fleet-wide", "genai", "Fleet Fuel Consumption Analysis", "AI detected fleet-wide fuel consumption increase of 12% over the past week. Recommend fleet-wide injector inspection.", 10, false),
  makeAlert("system", "Fleet-wide", "high", "Multiple Units Approaching Service Interval", "Excavator-002, 005, 011 are within 50 hours of scheduled maintenance interval.", 12, true),
];
