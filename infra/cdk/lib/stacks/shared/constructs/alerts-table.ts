import { RemovalPolicy } from "aws-cdk-lib";
import {
  AttributeType,
  BillingMode,
  StreamViewType,
  Table,
  TableEncryption,
} from "aws-cdk-lib/aws-dynamodb";
import { Construct } from "constructs";

export class AlertsTable extends Construct {
  public readonly table: Table;

  constructor(scope: Construct, id: string) {
    super(scope, id);

    this.table = new Table(this, "Table", {
      partitionKey: { name: "machineId", type: AttributeType.STRING },
      sortKey: { name: "timestamp#id", type: AttributeType.STRING },
      billingMode: BillingMode.PAY_PER_REQUEST,
      pointInTimeRecovery: true,
      encryption: TableEncryption.AWS_MANAGED,
      removalPolicy: RemovalPolicy.DESTROY,
      stream: StreamViewType.NEW_AND_OLD_IMAGES,
    });

    this.table.addGlobalSecondaryIndex({
      indexName: "SeverityTimestampIndex",
      partitionKey: { name: "severity", type: AttributeType.STRING },
      sortKey: { name: "timestamp", type: AttributeType.STRING },
    });

    this.table.addGlobalSecondaryIndex({
      indexName: "SessionIndex",
      partitionKey: { name: "sessionId", type: AttributeType.STRING },
      sortKey: { name: "timestamp", type: AttributeType.STRING },
    });
  }
}
