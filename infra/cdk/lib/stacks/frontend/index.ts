import { CfnOutput, RemovalPolicy, StackProps } from "aws-cdk-lib";
import * as cloudfront from "aws-cdk-lib/aws-cloudfront";
import * as origins from "aws-cdk-lib/aws-cloudfront-origins";
import * as s3 from "aws-cdk-lib/aws-s3";
import * as wafv2 from "aws-cdk-lib/aws-wafv2";
import { Construct } from "constructs";
import { NodejsBuild } from "deploy-time-build";
import * as path from "path";
import { Stack } from "../../common/stack";

export class FrontendStack extends Stack {
  public readonly siteBucket: s3.Bucket;
  public readonly distribution: cloudfront.Distribution;
  public readonly urls: string[];
  public readonly videosBucketName: string;

  constructor(scope: Construct, id: string, props?: StackProps) {
    super(scope, id, props);

    const siteBucket = new s3.Bucket(this, "SiteBucket", {
      removalPolicy: RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      enforceSSL: true,
    });

    const webAcl = new wafv2.CfnWebACL(this, "WebAcl", {
      scope: "CLOUDFRONT",
      defaultAction: { allow: {} },
      visibilityConfig: {
        cloudWatchMetricsEnabled: true,
        metricName: `${this.projectId}-frontend`,
        sampledRequestsEnabled: true,
      },
      rules: [
        {
          name: "AWSManagedRulesCommonRuleSet",
          priority: 1,
          overrideAction: { none: {} },
          statement: { managedRuleGroupStatement: { vendorName: "AWS", name: "AWSManagedRulesCommonRuleSet" } },
          visibilityConfig: { cloudWatchMetricsEnabled: true, metricName: "CommonRuleSet", sampledRequestsEnabled: true },
        },
        {
          name: "AWSManagedRulesAmazonIpReputationList",
          priority: 2,
          overrideAction: { none: {} },
          statement: { managedRuleGroupStatement: { vendorName: "AWS", name: "AWSManagedRulesAmazonIpReputationList" } },
          visibilityConfig: { cloudWatchMetricsEnabled: true, metricName: "IpReputationList", sampledRequestsEnabled: true },
        },
      ],
    });

    const videosBucket = new s3.Bucket(this, "VideosBucket", {
      removalPolicy: RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      enforceSSL: true,
    });

    const distribution = new cloudfront.Distribution(this, "Distribution", {
      comment: `${this.projectId} (v3)`,
      defaultBehavior: {
        origin: origins.S3BucketOrigin.withOriginAccessControl(siteBucket),
        viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
      },
      additionalBehaviors: {
        "/media/*": {
          origin: origins.S3BucketOrigin.withOriginAccessControl(videosBucket),
          viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
        },
      },
      defaultRootObject: "index.html",
      errorResponses: [
        { httpStatus: 403, responseHttpStatus: 200, responsePagePath: "/index.html" },
        { httpStatus: 404, responseHttpStatus: 200, responsePagePath: "/index.html" },
      ],
      webAclId: webAcl.attrArn,
    });

    this.siteBucket = siteBucket;
    this.distribution = distribution;
    this.urls = [
      `https://${distribution.distributionDomainName}`,
      "http://localhost:3000",
    ];

    new CfnOutput(this, "Url", {
      value: `https://${distribution.distributionDomainName}`,
    });

    this.videosBucketName = videosBucket.bucketName;

    new CfnOutput(this, "VideosBucketName", {
      value: videosBucket.bucketName,
    });
  }
}

interface FrontendDeploymentProps extends StackProps {
  siteBucket: s3.Bucket;
  distribution: cloudfront.Distribution;
  environmentVariables: Record<string, string>;
}

export class FrontendDeploymentStack extends Stack {
  constructor(scope: Construct, id: string, props: FrontendDeploymentProps) {
    super(scope, id, props);

    const { siteBucket, distribution, environmentVariables } = props;

    new NodejsBuild(this, "Build", {
      assets: [
        {
          path: path.join(__dirname, "app"),
          exclude: ["dist", "node_modules", ".env"],
        },
      ],
      destinationBucket: siteBucket,
      outputSourceDirectory: "dist",
      buildCommands: ["npm install", "npm run build"],
      buildEnvironment: environmentVariables,
      distribution,
      nodejsVersion: 22,
    });
  }
}
