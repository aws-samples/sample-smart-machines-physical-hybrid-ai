import { Construct } from "constructs";
import { Stack } from "../../common/stack";
import { StackProps } from "aws-cdk-lib";

/**
 * Agent UI + Guided Workflows — Workstream 3
 *
 * Frontend app, guided resolution, parts ordering, troubleshooting workflows.
 * Source code: agent-ui/
 */
export class AgentUiStack extends Stack {
  constructor(scope: Construct, id: string, props?: StackProps) {
    super(scope, id, props);
  }
}
