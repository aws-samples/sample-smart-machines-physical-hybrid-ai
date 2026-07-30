import { Construct } from "constructs";
import * as cdk from "aws-cdk-lib";
import { CfnOutput, StackProps } from "aws-cdk-lib";
import { Dashboard, GraphWidget, Metric, TextWidget } from "aws-cdk-lib/aws-cloudwatch";
import { Stack } from "../../common/stack";
import { ExcavatorSimulator } from "./excavators";
import { RobotArmSimulator } from "./robot-arms";

const CW_NAMESPACE = "SmartMachines/V3";

export class SimulatorStack extends Stack {
  public readonly excavatorStateMachineArn: string;
  public readonly robotArmStateMachineArn: string;
  public readonly simulatorBucketName: string;
  public readonly robotArmBucketName: string;
  public readonly dashboardName: string;

  constructor(scope: Construct, id: string, props?: StackProps & { alertsTableName?: string }) {
    super(scope, id, props);

    const excavator = new ExcavatorSimulator(this, "Excavator", {
      aliasPrefix: "v3",
      alertsTableName: props?.alertsTableName,
    });

    this.excavatorStateMachineArn = excavator.stateMachineArn;
    this.simulatorBucketName = excavator.bucketName;

    const robotArm = new RobotArmSimulator(this, "RobotArm", {
      aliasPrefix: "v3",
    });

    this.robotArmStateMachineArn = robotArm.stateMachineArn;
    this.robotArmBucketName = robotArm.bucketName;

    // ── CloudWatch Dashboard ─────────────────────────────────────────
    const firstFour = ["Excavator-001", "Excavator-002", "Excavator-003", "Excavator-004"];

    const makeGraph = (title: string, metricName: string, machines: string[], width = 12, height = 6) =>
      new GraphWidget({
        title,
        width,
        height,
        left: machines.map((m) => new Metric({
          namespace: CW_NAMESPACE,
          metricName,
          dimensionsMap: { Machine: m },
          statistic: "Average",
          period: cdk.Duration.seconds(10),
          label: m.replace("Excavator-", "E"),
        })),
      });

    const dashboard = new Dashboard(this, "Dashboard", {
      dashboardName: `${this.projectId}-fleet-analytics`,
      defaultInterval: cdk.Duration.hours(1),
      widgets: [
        // Row 1: Title
        [new TextWidget({ markdown: "# 🏗️ Smart Machines Fleet Analytics\nReal-time telemetry from IoT SiteWise via CloudWatch", width: 24, height: 2 })],
        // Row 2: Engine Temperature + RPM (first 4 excavators — includes failure scenarios)
        [makeGraph("Engine Temperature (°C)", "EngineTemperature", firstFour), makeGraph("Engine RPM", "EngineRPM", firstFour)],
        // Row 3: Hydraulic Pressure + Fuel Level
        [makeGraph("Hydraulic Pressure (PSI)", "HydraulicPressure", firstFour), makeGraph("Fuel Level (%)", "FuelLevel", firstFour)],
        // Row 4: All 20 excavators — Engine Temperature overview
        [makeGraph(
          "Fleet Engine Temperature — All Excavators",
          "EngineTemperature",
          Array.from({ length: 20 }, (_, i) => `Excavator-${String(i + 1).padStart(3, "0")}`),
          24, 8,
        )],
      ],
    });

    this.dashboardName = dashboard.dashboardName;

    new CfnOutput(this, "ExcavatorStateMachineArn", { value: excavator.stateMachineArn });
    new CfnOutput(this, "RobotArmStateMachineArn", { value: robotArm.stateMachineArn });
    new CfnOutput(this, "DashboardName", { value: dashboard.dashboardName });
    new CfnOutput(this, "DashboardUrl", {
      value: `https://${this.region}.console.aws.amazon.com/cloudwatch/home?region=${this.region}#dashboards/dashboard/${dashboard.dashboardName}`,
    });
  }
}
