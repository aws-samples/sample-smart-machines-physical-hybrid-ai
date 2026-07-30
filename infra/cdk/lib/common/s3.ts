import {
  Bucket,
  BucketProps,
  HttpMethods,
  ObjectOwnership,
  BlockPublicAccess,
} from "aws-cdk-lib/aws-s3";
import { Construct } from "constructs";

export class LoggingBucket extends Bucket {
  constructor(
    scope: Construct,
    id: string,
    props?: Omit<BucketProps, "serverAccessLogsBucket">,
  ) {
    super(scope, id, {
      serverAccessLogsPrefix: `${id}/`,
      objectOwnership: ObjectOwnership.BUCKET_OWNER_PREFERRED,
      blockPublicAccess: BlockPublicAccess.BLOCK_ALL,
      enforceSSL: true,
      ...props,
    });
  }
}

export class WebBucket extends Bucket {
  constructor(
    scope: Construct,
    id: string,
    props: Omit<BucketProps, "cors"> & { allowedOrigins: string[] },
  ) {
    super(scope, id, {
      cors: [
        {
          allowedMethods: [
            HttpMethods.GET,
            HttpMethods.HEAD,
            HttpMethods.POST,
            HttpMethods.PUT,
            HttpMethods.DELETE,
          ],
          allowedOrigins: props.allowedOrigins,
          allowedHeaders: ["*"],
          maxAge: 3000,
        },
      ],
      blockPublicAccess: BlockPublicAccess.BLOCK_ALL,
      enforceSSL: true,
      ...props,
    });
  }
}
