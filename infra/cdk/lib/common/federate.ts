import { RemovalPolicy, Stage } from "aws-cdk-lib";
import {
  OAuthScope,
  UserPool,
  UserPoolClient,
  UserPoolClientProps,
  UserPoolDomain,
  UserPoolDomainOptions,
  UserPoolProps,
} from "aws-cdk-lib/aws-cognito";
import { Construct } from "constructs";

function getProfile(scope: Construct) {
  const account =
    scope.node.tryGetContext("accounts")?.[Stage.of(scope)!.stageName]
      ?.number ?? "";
  return `${Stage.of(scope)!.stageName}-${scope.node.getContext("projectId")}-${account.slice(-6)}`;
}

export class FederateUserPool extends UserPool {
  public addDomain(
    id: string,
    options?: UserPoolDomainOptions,
  ): UserPoolDomain {
    return super.addDomain(id, {
      ...options,
      cognitoDomain: {
        domainPrefix: getProfile(this),
      },
    });
  }
  constructor(scope: Construct, id: string, props: UserPoolProps) {
    super(scope, id, {
      ...props,
      removalPolicy: RemovalPolicy.DESTROY,
    });
  }
}

export class FederateUserPoolClient extends UserPoolClient {
  constructor(scope: Construct, id: string, props: UserPoolClientProps) {
    super(scope, id, {
      ...props,
      authFlows: { userSrp: true },
      oAuth: {
        flows: { authorizationCodeGrant: true, implicitCodeGrant: false },
        scopes: [OAuthScope.OPENID, OAuthScope.PROFILE, OAuthScope.EMAIL],
        callbackUrls: props.oAuth?.callbackUrls,
        logoutUrls: props.oAuth?.logoutUrls,
      },
    });
  }
}
