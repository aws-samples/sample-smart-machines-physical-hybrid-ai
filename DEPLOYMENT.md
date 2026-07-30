# Deployment Guide

Deploy the full Smart Machines demo to your own AWS account.

## Prerequisites

- **Node.js 22+** and npm
- **AWS CLI v2** configured with credentials
- **AWS CDK CLI** (`npm install -g aws-cdk`)
- **Docker** or **Finch** (for building Lambda container images)
- **Python 3.12+** (only needed if running the edge video producer locally)
- An **AWS account** with permissions to create all required resources

## 1. Clone and Install

```bash
git clone https://github.com/aws-samples/sample-smart-machines-physical-hybrid-ai.git
cd sample-smart-machines-physical-hybrid-ai/infra/cdk
npm install
```

## 2. Configure Your Account

Edit `infra/cdk/cdk.json` and replace the account number with yours:

```json
"accounts": {
  "dev": {
    "number": "YOUR_AWS_ACCOUNT_ID",
    "region": "us-east-1"
  }
}
```

## 3. Bootstrap CDK (first time only)

```bash
npx cdk bootstrap aws://YOUR_ACCOUNT_ID/us-east-1
```

## 4. Deploy All Stacks

```bash
npx cdk deploy "dev/*" -c pipeline="" --method=direct
```

If you're using Finch instead of Docker:

```bash
CDK_DOCKER=finch npx cdk deploy "dev/*" -c pipeline="" --method=direct
```

Deployment takes ~60 minutes on first run. CDK creates all resources including Cognito, DynamoDB, Lambda functions, SiteWise assets, CloudFront distribution, and more.

> **Note:** The EV stack creates 100 SiteWise assets sequentially to avoid rate limiting. This is the slowest part of the deployment.

## 5. Create Your First User

After deployment, create a login account:

```bash
./scripts/setup/create-user.sh --email your@email.com
```

The script outputs a temporary password. On first sign-in, you'll be prompted to set your own password.

## 6. Access the Demo

Your CloudFront URL is printed in the deployment output:

```
Outputs:
dev-smart-mach-v3-frontend.DistributionDomainName = d1xxxxx.cloudfront.net
```

Open `https://d1xxxxx.cloudfront.net` and sign in with the credentials you created.

## 7. Local Frontend Development (optional)

For faster frontend iteration:

```bash
cd infra/cdk/lib/stacks/frontend/app
npm install
cp .env.example .env
```

Edit `.env` with the values from your deployed stack outputs:

```bash
# Get values from deployed stacks
aws cloudformation describe-stacks --stack-name dev-smart-mach-v3-shared --region us-east-1 --query "Stacks[0].Outputs" --output table
aws cloudformation describe-stacks --stack-name dev-smart-mach-v3-websocket-api --region us-east-1 --query "Stacks[0].Outputs" --output table
aws cloudformation describe-stacks --stack-name dev-smart-mach-v3-location --region us-east-1 --query "Stacks[0].Outputs" --output table
```

Fill in `.env`:

```
VITE_AUTH_DISABLED=false
VITE_USER_POOL_ID=<UserPoolId>
VITE_USER_POOL_CLIENT_ID=<UserPoolClientId>
VITE_USER_POOL_DOMAIN=<UserPoolDomain>
VITE_WEBSOCKET_URL=<WebSocketUrl>
VITE_MAP_NAME=<MapName>
VITE_SATELLITE_MAP_NAME=<SatelliteMapName>
VITE_IDENTITY_POOL_ID=<IdentityPoolId>
VITE_REGION=us-east-1
```

Then:

```bash
npm run dev
# Open http://localhost:3000
```

## 8. Deploy a Single Stack

To iterate on a specific workstream without redeploying everything:

```bash
npx cdk deploy "dev/smart-mach-v3-kvs" -c pipeline="" --method=direct
```

## 9. Clean Up

To destroy all resources and avoid ongoing charges:

```bash
npx cdk destroy "dev/*" -c pipeline=""
```

## Troubleshooting

### "Instance alias already used" (Connect stack)

The Connect instance alias must be globally unique. Edit `infra/cdk/lib/stacks/connect/index.ts` and change the alias suffix.

### SiteWise rate limiting (EV stack)

The EV stack creates assets sequentially to avoid 429 errors. If deployment fails mid-way, delete the failed stack and retry:

```bash
aws cloudformation delete-stack --stack-name dev-smart-mach-v3-ev --region us-east-1
aws cloudformation wait stack-delete-complete --stack-name dev-smart-mach-v3-ev --region us-east-1
npx cdk deploy "dev/smart-mach-v3-ev" -c pipeline="" --method=direct
```

### Knowledge Base sync fails with 401 (OpenSearch network policy)

If the knowledge base stack fails with `[http_exception] server returned 401`, the OpenSearch Serverless network policy is blocking Bedrock from accessing the collection.

The CDK code deploys the network policy with `AllowFromPublic: true` (required for Bedrock KB ingestion), but some AWS accounts have Config rules, SCPs, or guardrails that automatically override this to enforce VPC-only access.

To fix, update the network policy manually:

```bash
# Get the current policy version
aws opensearchserverless get-security-policy --name "smart-mach-v3-kb-net" --type network --region us-east-1

# Update to allow public access (required for Bedrock ingestion)
aws opensearchserverless update-security-policy \
  --name "smart-mach-v3-kb-net" \
  --type network \
  --policy-version "<CURRENT_VERSION>" \
  --policy '[{"Rules":[{"Resource":["collection/smart-mach-v3-kb"],"ResourceType":"collection"},{"Resource":["collection/smart-mach-v3-kb"],"ResourceType":"dashboard"}],"AllowFromPublic":true}]' \
  --region us-east-1
```

Then redeploy the stack. If it's stuck in `UPDATE_ROLLBACK_FAILED`:

```bash
aws cloudformation continue-update-rollback --stack-name dev-smart-mach-v3-knowledge-base --region us-east-1 --resources-to-skip SyncTrigger
aws cloudformation wait stack-update-rollback-complete --stack-name dev-smart-mach-v3-knowledge-base --region us-east-1
npx cdk deploy "dev/smart-mach-v3-knowledge-base" -c pipeline="" --method=direct
```

> **Note:** The sync Lambda is fault-tolerant — if the ingestion job fails, the stack deployment still succeeds. You can trigger sync manually from the Bedrock console or on the next deploy.

### Docker build fails

Ensure Docker (or Finch) is running. For macOS:

```bash
# Docker
open -a Docker

# Finch
finch vm start
```

## AWS Services Used

| Service | Purpose |
|---------|---------|
| Amazon Cognito | Authentication |
| Amazon CloudFront + S3 | Frontend hosting |
| AWS Lambda | Backend compute |
| Amazon API Gateway (WebSocket) | Real-time communication |
| Amazon DynamoDB | Alerts, tickets, chat history |
| AWS IoT SiteWise | Machine telemetry |
| Amazon Bedrock | AI agents (Claude) |
| Amazon OpenSearch Serverless | Knowledge base vector store |
| AWS Step Functions | Telemetry simulators |
| Amazon Kinesis Video Streams | Live video + AI analysis |
| Amazon Connect | Human escalation (voice/chat) |
| Amazon Location Service | Fleet map |
| Amazon SNS | Alert notifications |

## Cost Estimate

Most resources are serverless and pay-per-use. When idle (no simulator running, no users), costs are minimal (~$5-10/month for OpenSearch Serverless and KVS retention). Active demo usage may cost $20-50/day depending on Bedrock model invocations and video streaming duration.

To minimize costs when not in use, stop the simulators from the Demo Setup page.
