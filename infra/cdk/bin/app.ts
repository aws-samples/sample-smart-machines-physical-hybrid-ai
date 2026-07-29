import { App, Tags } from "aws-cdk-lib";
import { ApplicationStage } from "../lib/stage";

const app = new App();

const projectId = app.node.tryGetContext("projectId");
if (projectId) Tags.of(app).add("projectId", projectId);
Tags.of(app).add("auto-delete", "never");

const stage = app.node.tryGetContext("stage") || "dev";
const account = app.node.tryGetContext("accounts")?.[stage];

new ApplicationStage(app, stage, {
  env: {
    account: account?.number,
    region: account?.region,
  },
});

app.synth();
