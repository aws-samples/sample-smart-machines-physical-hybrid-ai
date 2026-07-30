import { Stage, StageProps } from "aws-cdk-lib";
import { Construct } from "constructs";
import { SharedStack } from "./stacks/shared";
import { SiteWiseStack } from "./stacks/sitewise";
import { EquipmentStack } from "./stacks/equipment";
import { EquipmentSimulatorStack } from "./stacks/equipment-simulator";
import { SimulatorStack } from "./stacks/simulator";
import { WebSocketApiStack } from "./stacks/websocket-api";
import { KnowledgeBaseStack } from "./stacks/knowledge-base";
import { LocationStack } from "./stacks/location";
import { CoreAgentsStack } from "./stacks/core-agents";
import { ScenarioAgentStack } from "./stacks/scenario-agent";
import { EvStack } from "./stacks/ev";
import { DigitalTwinStack } from "./stacks/digital-twin";
import { VoiceControlStack } from "./stacks/voice-control";
// Uncomment workstream stacks as they become ready:
// import { AgentUiStack } from "./stacks/agent-ui";
// import { EdgeStack } from "./stacks/edge";
import { KvsStack } from "./stacks/kvs";
import { PredictiveMaintenanceStack } from "./stacks/predictive-maintenance";
import { FrontendStack, FrontendDeploymentStack } from "./stacks/frontend";

export class ApplicationStage extends Stage {
  constructor(scope: Construct, id: string, props?: StageProps) {
    super(scope, id, props);

    // Frontend infra (S3 + CloudFront) — no dependencies
    const frontend = new FrontendStack(this, "frontend");

    // Shared — Cognito, DynamoDB tables
    const shared = new SharedStack(this, "shared", {
      callbackUrls: [
        "http://localhost:3000",
        "http://localhost:3001",
        `https://${frontend.distribution.distributionDomainName}`,
      ],
    });

    // SiteWise — asset models + instances
    const sitewise = new SiteWiseStack(this, "sitewise");

    // Equipment — trucks, tank trucks, printers, generators, pumps
    const equipment = new EquipmentStack(this, "equipment");

    // Equipment Simulator — Step Functions writing telemetry for equipment types
    const equipmentSimulator = new EquipmentSimulatorStack(this, "equipment-simulator");
    equipmentSimulator.addDependency(equipment);

    // Simulator — Step Functions that write telemetry to SiteWise
    const simulator = new SimulatorStack(this, "simulator", { alertsTableName: shared.alertsTable.tableName });
    simulator.addDependency(sitewise);

    // Knowledge Base — S3 docs + Bedrock KB + OpenSearch Serverless
    const knowledgeBase = new KnowledgeBaseStack(this, "knowledge-base");

    // Location — Amazon Location Service fleet map + Identity Pool
    const locationStack = new LocationStack(this, "location", {
      userPoolId: shared.userPoolId,
      userPoolClientId: shared.userPoolClientId,
    });
    locationStack.addDependency(shared);

    // Core Agents — multi-agent orchestrator (Strands SDK + Bedrock)
    const coreAgents = new CoreAgentsStack(this, "core-agents", {
      knowledgeBaseId: knowledgeBase.knowledgeBaseId,
      aliasPrefix: "v3",
      alertsTableName: shared.alertsTable.tableName,
      simulatorBucketName: simulator.simulatorBucketName,
    });
    coreAgents.addDependency(knowledgeBase);

    // EV — Electric Vehicle fleet (SiteWise + simulator)
    const evStack = new EvStack(this, "ev");

    // Scenario Agent — dynamic telemetry override agent
    const scenarioAgent = new ScenarioAgentStack(this, "scenario-agent", {
      simulatorBucketName: simulator.simulatorBucketName,
      evSimulatorBucketName: evStack.evBucketName,
      robotArmSimulatorBucketName: simulator.robotArmBucketName,
      aliasPrefix: "v3",
      userOverridesTableName: shared.userOverridesTable.tableName,
    });
    scenarioAgent.addDependency(simulator);
    scenarioAgent.addDependency(evStack);
    scenarioAgent.addDependency(shared);

    // Digital Twin — REST API for Unreal Engine
    const digitalTwin = new DigitalTwinStack(this, "digital-twin");

    // Voice Control — Strands agent for voice-controlled excavator
    const voiceControl = new VoiceControlStack(this, "voice-control", {
      twinTableName: digitalTwin.tableName,
    });


    // Predictive Maintenance — background agent that monitors telemetry and creates alerts
    const predictiveMaintenance = new PredictiveMaintenanceStack(this, "predictive-maintenance", {
      agentFunctionArn: coreAgents.agentFunctionArn,
      aliasPrefix: "v3",
      userOverridesTableName: shared.userOverridesTable.tableName,
      knowledgeBaseId: knowledgeBase.knowledgeBaseId,
    });
    predictiveMaintenance.addDependency(coreAgents);
    predictiveMaintenance.addDependency(shared);
    predictiveMaintenance.addDependency(knowledgeBase);

    // WebSocket API — depends on shared (Cognito) + simulator (state machine ARN) + knowledge base + agents
    const websocket = new WebSocketApiStack(this, "websocket-api", {
      userPoolId: shared.userPoolId,
      userPoolClientId: shared.userPoolClientId,
      excavatorStateMachineArn: simulator.excavatorStateMachineArn,
      robotArmStateMachineArn: simulator.robotArmStateMachineArn,
      evStateMachineArn: evStack.evStateMachineArn,
      aliasPrefix: "v3",
      knowledgeBaseId: knowledgeBase.knowledgeBaseId,
      agentFunctionArn: coreAgents.agentFunctionArn,
      scenarioAgentFunctionArn: scenarioAgent.agentFunctionArn,
      chatHistoryTableName: shared.chatHistoryTable.tableName,
      ticketingTableName: shared.ticketingTable.tableName,
      alertsTableName: shared.alertsTable.tableName,
      voiceAgentFunctionArn: voiceControl.agentFunctionArn,
      twinTableName: digitalTwin.tableName,
      truckStateMachineArn: equipmentSimulator.truckStateMachineArn,
      tankTruckStateMachineArn: equipmentSimulator.tankTruckStateMachineArn,
      generatorStateMachineArn: equipmentSimulator.generatorStateMachineArn,
      pumpStateMachineArn: equipmentSimulator.pumpStateMachineArn,
      printerStateMachineArn: equipmentSimulator.printerStateMachineArn,
      predictiveMaintenanceStateMachineArn: predictiveMaintenance.stateMachineArn,
      simulatorBucketName: simulator.simulatorBucketName,
      userOverridesTableName: shared.userOverridesTable.tableName,
    });
    websocket.addDependency(shared);
    websocket.addDependency(simulator);
    websocket.addDependency(knowledgeBase);
    websocket.addDependency(coreAgents);
    websocket.addDependency(scenarioAgent);
    websocket.addDependency(evStack);
    websocket.addDependency(voiceControl);
    websocket.addDependency(equipmentSimulator);
    websocket.addDependency(predictiveMaintenance);

    // Workstream stacks

    // const agentUi = new AgentUiStack(this, "agent-ui");
    // agentUi.addDependency(shared);
    //
    // const edge = new EdgeStack(this, "edge");
    //
    const kvs = new KvsStack(this, "kvs");

    // Frontend deployment — depends on frontend (bucket) + shared (Cognito) + websocket (URL)
    const frontendDeployment = new FrontendDeploymentStack(this, "frontend-deployment", {
      siteBucket: frontend.siteBucket,
      distribution: frontend.distribution,
      environmentVariables: {
        VITE_USER_POOL_ID: shared.userPoolId,
        VITE_USER_POOL_CLIENT_ID: shared.userPoolClientId,
        VITE_USER_POOL_DOMAIN: shared.userPoolDomain,
        VITE_WEBSOCKET_URL: websocket.url,
        VITE_MAP_NAME: locationStack.mapName,
        VITE_SATELLITE_MAP_NAME: locationStack.satelliteMapName,
        VITE_IDENTITY_POOL_ID: locationStack.identityPoolId,
        VITE_REGION: "us-east-1",
        VITE_IOT_ENDPOINT: "a2tqj03hti0y8k-ats.iot.us-east-1.amazonaws.com",
        VITE_DIGITAL_TWIN_API: digitalTwin.apiUrl,
        VITE_KB_UPLOAD_API_URL: knowledgeBase.uploadApiUrl,
        VITE_KVS_RULES_API_URL: kvs.rulesApiUrl,
        VITE_KVS_SIGNALING_CHANNEL_ARN: kvs.signalingChannelArn,
      },
    });
    frontendDeployment.addDependency(frontend);
    frontendDeployment.addDependency(shared);
    frontendDeployment.addDependency(websocket);
    frontendDeployment.addDependency(locationStack);
  }
}
