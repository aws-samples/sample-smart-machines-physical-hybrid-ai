import { Construct } from "constructs";
import { Stack } from "../../common/stack";
import { StackProps } from "aws-cdk-lib";

/**
 * Edge / NVIDIA — Workstream 5
 *
 * NVIDIA Jetson Orin Nano, Greengrass, edge inference models.
 * Source code: edge/
 */
export class EdgeStack extends Stack {
  constructor(scope: Construct, id: string, props?: StackProps) {
    super(scope, id, props);
  }
}
