import { Construct } from "constructs";
import { CfnOutput, StackProps } from "aws-cdk-lib";
import { StringParameter } from "aws-cdk-lib/aws-ssm";
import * as location from "aws-cdk-lib/aws-location";
import * as cognito from "aws-cdk-lib/aws-cognito";
import * as iam from "aws-cdk-lib/aws-iam";
import { Stack } from "../../common/stack";

interface LocationStackProps extends StackProps {
  userPoolId: string;
  userPoolClientId: string;
}

export class LocationStack extends Stack {
  public readonly mapName: string;
  public readonly satelliteMapName: string;
  public readonly identityPoolId: string;

  constructor(scope: Construct, id: string, props: LocationStackProps) {
    super(scope, id, props);

    // ── Maps ──────────────────────────────────────────────────────────
    const streetMap = new location.CfnMap(this, "FleetMap", {
      configuration: { style: "VectorHereExplore" },
      mapName: `${this.projectId}-fleet-map`,
      pricingPlan: "RequestBasedUsage",
    });
    this.mapName = streetMap.mapName;

    const satelliteMap = new location.CfnMap(this, "SatelliteMap", {
      configuration: { style: "HybridHereExploreSatellite" },
      mapName: `${this.projectId}-fleet-map-satellite`,
      pricingPlan: "RequestBasedUsage",
    });
    this.satelliteMapName = satelliteMap.mapName;

    // ── Identity Pool ────────────────────────────────────────────────
    const identityPool = new cognito.CfnIdentityPool(this, "IdentityPool", {
      identityPoolName: `${this.projectId}-identity`,
      allowUnauthenticatedIdentities: false,
      cognitoIdentityProviders: [{
        clientId: props.userPoolClientId,
        providerName: `cognito-idp.${this.region}.amazonaws.com/${props.userPoolId}`,
      }],
    });
    this.identityPoolId = identityPool.ref;

    const authRole = new iam.Role(this, "AuthRole", {
      assumedBy: new iam.FederatedPrincipal(
        "cognito-identity.amazonaws.com",
        {
          StringEquals: { "cognito-identity.amazonaws.com:aud": identityPool.ref },
          "ForAnyValue:StringLike": { "cognito-identity.amazonaws.com:amr": "authenticated" },
        },
        "sts:AssumeRoleWithWebIdentity",
      ),
    });

    authRole.addToPolicy(new iam.PolicyStatement({
      actions: [
        "geo:GetMapTile",
        "geo:GetMapSprites",
        "geo:GetMapGlyphs",
        "geo:GetMapStyleDescriptor",
      ],
      resources: [streetMap.attrArn, satelliteMap.attrArn],
    }));

    authRole.addToPolicy(new iam.PolicyStatement({
      actions: [
        "kinesisvideo:GetSignalingChannelEndpoint",
        "kinesisvideo:ConnectAsMaster",
        "kinesisvideo:ConnectAsViewer",
        "kinesisvideo:GetIceServerConfig",
        "kinesisvideo:DescribeSignalingChannel",
      ],
      resources: ["*"], // TODO: scope to specific resource ARNs for production,
    }));

    authRole.addToPolicy(new iam.PolicyStatement({
      actions: [
        "lambda:InvokeFunctionUrl",
        "lambda:InvokeFunction",
      ],
      resources: ["*"], // TODO: scope to specific resource ARNs for production,
    }));

    authRole.addToPolicy(new iam.PolicyStatement({
      actions: ["iot:Publish", "iot:Connect"],
      resources: ["*"], // TODO: scope to specific resource ARNs for production,
    }));

    authRole.addToPolicy(new iam.PolicyStatement({
      actions: ["bedrock:InvokeModelWithBidirectionalStream"],
      resources: ["*"], // TODO: scope to specific resource ARNs for production,
    }));

    new cognito.CfnIdentityPoolRoleAttachment(this, "RoleAttachment", {
      identityPoolId: identityPool.ref,
      roles: { authenticated: authRole.roleArn },
    });

    // ── Outputs ──────────────────────────────────────────────────────
    new StringParameter(this, "MapNameParam", { parameterName: `/${this.projectId}/MapName`, stringValue: streetMap.mapName });
    new StringParameter(this, "SatelliteMapNameParam", { parameterName: `/${this.projectId}/SatelliteMapName`, stringValue: satelliteMap.mapName });
    new StringParameter(this, "IdentityPoolIdParam", { parameterName: `/${this.projectId}/IdentityPoolId`, stringValue: identityPool.ref });

    new CfnOutput(this, "MapName", { value: streetMap.mapName });
    new CfnOutput(this, "SatelliteMapName", { value: satelliteMap.mapName });
    new CfnOutput(this, "IdentityPoolId", { value: identityPool.ref });
  }
}
