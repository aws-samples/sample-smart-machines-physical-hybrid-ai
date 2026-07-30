import { Construct } from "constructs";
import { CfnOutput, StackProps } from "aws-cdk-lib";
import { Table } from "aws-cdk-lib/aws-dynamodb";
import { StringParameter } from "aws-cdk-lib/aws-ssm";
import { Stack } from "../../common/stack";
import { FederateUserPool, FederateUserPoolClient } from "../../common/federate";
import { AlertsTable } from "./constructs/alerts-table";
import { TicketingTable } from "./constructs/ticketing-table";
import { SparePartsTable } from "./constructs/spare-parts-table";
import { MaintenanceLogsTable } from "./constructs/maintenance-logs-table";
import { ChatHistoryTable } from "./constructs/chat-history-table";
import { UserOverridesTable } from "./constructs/user-overrides-table";

interface SharedStackProps extends StackProps {
  callbackUrls: string[];
}

export class SharedStack extends Stack {
  public readonly userPoolId: string;
  public readonly userPoolClientId: string;
  public readonly userPoolDomain: string;

  // DynamoDB tables — exposed for other stacks
  public readonly alertsTable: Table;
  public readonly ticketingTable: Table;
  public readonly sparePartsTable: Table;
  public readonly maintenanceLogsTable: Table;
  public readonly chatHistoryTable: Table;
  public readonly userOverridesTable: Table;

  constructor(scope: Construct, id: string, props: SharedStackProps) {
    super(scope, id, props);

    // ── Auth ──────────────────────────────────────────────────────────
    const userPool = new FederateUserPool(this, "UserPool", {
      userPoolName: `${this.projectId}-users`,
      signInAliases: { email: true },
      selfSignUpEnabled: false,
      autoVerify: { email: true },
    });

    const domain = userPool.addDomain("Domain");

    const client = new FederateUserPoolClient(this, "UserPoolClient", {
      userPool,
      userPoolClientName: `${this.projectId}-web`,
      oAuth: {
        callbackUrls: props.callbackUrls,
        logoutUrls: props.callbackUrls,
      },
    });

    this.userPoolId = userPool.userPoolId;
    this.userPoolClientId = client.userPoolClientId;
    this.userPoolDomain = `${domain.domainName}.auth.${this.region}.amazoncognito.com`;

    // ── DynamoDB Tables ──────────────────────────────────────────────
    const alerts = new AlertsTable(this, "Alerts");
    const ticketing = new TicketingTable(this, "Ticketing");
    const spareParts = new SparePartsTable(this, "SpareParts");
    const maintenanceLogs = new MaintenanceLogsTable(this, "MaintenanceLogs");
    const chatHistory = new ChatHistoryTable(this, "ChatHistory");
    const userOverrides = new UserOverridesTable(this, "UserOverrides");

    this.alertsTable = alerts.table;
    this.ticketingTable = ticketing.table;
    this.sparePartsTable = spareParts.table;
    this.maintenanceLogsTable = maintenanceLogs.table;
    this.chatHistoryTable = chatHistory.table;
    this.userOverridesTable = userOverrides.table;

    // ── SSM Parameters ───────────────────────────────────────────────
    const params: Record<string, string> = {
      UserPoolId: this.userPoolId,
      UserPoolClientId: this.userPoolClientId,
      UserPoolDomain: this.userPoolDomain,
      AlertsTableName: this.alertsTable.tableName,
      TicketingTableName: this.ticketingTable.tableName,
      SparePartsTableName: this.sparePartsTable.tableName,
      MaintenanceLogsTableName: this.maintenanceLogsTable.tableName,
      ChatHistoryTableName: this.chatHistoryTable.tableName,
      UserOverridesTableName: this.userOverridesTable.tableName,
    };

    for (const [key, value] of Object.entries(params)) {
      new StringParameter(this, `${key}Param`, {
        parameterName: `/${this.projectId}/${key}`,
        stringValue: value,
      });
      new CfnOutput(this, key, { value });
    }
  }
}
