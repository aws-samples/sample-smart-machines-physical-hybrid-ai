import { ApiGatewayManagementApiClient, PostToConnectionCommand } from "@aws-sdk/client-apigatewaymanagementapi";
import { SFNClient, ListExecutionsCommand, StopExecutionCommand, StartExecutionCommand } from "@aws-sdk/client-sfn";

const sfn = new SFNClient({});

const STATE_MACHINES: Record<string, string> = {
  excavator: process.env.EXCAVATOR_STATE_MACHINE_ARN!,
  "robot-arm": process.env.ROBOT_ARM_STATE_MACHINE_ARN!,
  ev: process.env.EV_STATE_MACHINE_ARN!,
  truck: process.env.TRUCK_STATE_MACHINE_ARN || "",
  tankTruck: process.env.TANK_TRUCK_STATE_MACHINE_ARN || "",
  generator: process.env.GENERATOR_STATE_MACHINE_ARN || "",
  pump: process.env.PUMP_STATE_MACHINE_ARN || "",
  printer: process.env.PRINTER_STATE_MACHINE_ARN || "",
  "predictive-maintenance": process.env.PREDICTIVE_MAINTENANCE_STATE_MACHINE_ARN || "",
};

async function send(api: ApiGatewayManagementApiClient, connectionId: string, data: any) {
  await api.send(new PostToConnectionCommand({ ConnectionId: connectionId, Data: JSON.stringify(data) }));
}

export const handler = async (event: any) => {
  const { connectionId, domainName, stage } = event.requestContext;
  const api = new ApiGatewayManagementApiClient({ endpoint: `https://${domainName}/${stage}` });
  const body = JSON.parse(event.body || "{}");
  const payload = body.payload || body;
  const operation = payload.operation || body.operation || body.action;
  const config = payload.config;
  const city = payload.city || "las-vegas";

  try {
    const running: Record<string, any[]> = {};
    for (const [type, arn] of Object.entries(STATE_MACHINES)) {
      if (!arn) continue;
      const res = await sfn.send(new ListExecutionsCommand({ stateMachineArn: arn, statusFilter: "RUNNING" }));
      running[type] = res.executions || [];
    }
    const totalRunning = Object.entries(running)
      .filter(([type]) => type !== "predictive-maintenance")
      .reduce((n, [, execs]) => n + execs.length, 0);

    // Status check — return running state machines info
    if (operation === "status") {
      const machines = Object.entries(running)
        .filter(([, execs]) => execs.length > 0)
        .map(([type, execs]) => ({
          type,
          running: execs.length > 0,
          startDate: execs[0]?.startDate?.toISOString() || null,
          executionArn: execs[0]?.executionArn || null,
        }));
      await send(api, connectionId, {
        type: "simulator_status",
        data: { running: totalRunning > 0, totalRunning, machines },
      });
      return { statusCode: 200 };
    }

    if (operation === "stop" || operation === "restart") {
      for (const execs of Object.values(running)) {
        await Promise.all(execs.map((e) => sfn.send(new StopExecutionCommand({ executionArn: e.executionArn, cause: "User request" }))));
      }
      if (operation === "restart") await new Promise((r) => setTimeout(r, 1000));
    }

    if (operation === "start" || operation === "restart") {
      if (operation === "start" && totalRunning > 0) {
        await send(api, connectionId, { type: "reset_simulator_error", error: `${totalRunning} simulation(s) already running. Stop first.` });
        return { statusCode: 409 };
      }

      const started: { type: string; arn?: string }[] = [];
      for (const [type, arn] of Object.entries(STATE_MACHINES)) {
        if (!arn) continue;

        // Predictive maintenance has no machine config — always start it
        if (type === "predictive-maintenance") {
          const res = await sfn.send(new StartExecutionCommand({
            stateMachineArn: arn,
            name: `${type}-${Date.now()}`,
            input: JSON.stringify({ shouldStop: false }),
          }));
          started.push({ type, arn: res.executionArn });
          continue;
        }

        // Build machine names and subsystem filter from config
        const typeConfig = config?.[type];
        if (config && !typeConfig?.enabled) continue; // Skip disabled machine types

        const units = typeConfig?.units ?? 20;
        const subsystems = typeConfig?.subsystems; // undefined = all subsystems

        // Generate machine names based on unit count
        let machineNames: string[];
        const nameMap: Record<string, string> = {
          excavator: "Excavator",
          "robot-arm": "RobotArm",
          ev: "EV",
          truck: "Truck",
          tankTruck: "TankTruck",
          generator: "Generator",
          pump: "Pump",
          printer: "Printer",
        };

        const prefix = nameMap[type] || type;
        machineNames = Array.from({ length: units }, (_, i) => `${prefix}-${String(i + 1).padStart(3, "0")}`);

        const sfInput = {
          machineNames,
          subsystems: subsystems || null,
          city,
        };

        const res = await sfn.send(new StartExecutionCommand({
          stateMachineArn: arn,
          name: `${type}-${Date.now()}`,
          input: JSON.stringify(sfInput),
        }));
        started.push({ type, arn: res.executionArn });
      }

      await send(api, connectionId, {
        type: "reset_simulator_response",
        action: operation,
        message: `Simulator ${operation}ed`,
        started,
        config,
      });
    } else if (operation === "stop") {
      await send(api, connectionId, { type: "reset_simulator_response", action: "stop", message: `Stopped ${totalRunning} execution(s)` });
    } else {
      await send(api, connectionId, { type: "reset_simulator_error", error: `Invalid operation: ${operation}` });
    }

    return { statusCode: 200 };
  } catch (e: any) {
    console.error("reset_simulator error:", e);
    await send(api, connectionId, { type: "reset_simulator_error", error: e.message });
    return { statusCode: 500 };
  }
};
