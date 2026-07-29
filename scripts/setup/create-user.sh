#!/bin/bash
# =============================================================================
# Smart Machines — Create First User
# =============================================================================
# Run this after deploying the CDK stacks to create your first login user.
# The user will be prompted to set their own password on first sign-in.
# 
# Usage:
#   ./scripts/setup/create-user.sh
#   ./scripts/setup/create-user.sh --email admin@example.com
#
# Prerequisites:
#   - AWS CLI configured with credentials for the deployed account
#   - CDK stacks deployed (at minimum: shared stack)
# =============================================================================

set -euo pipefail

REGION="${AWS_REGION:-us-east-1}"
PROJECT_ID="smart-mach-v3"

# Parse arguments
EMAIL=""

while [[ $# -gt 0 ]]; do
  case $1 in
    --email) EMAIL="$2"; shift 2 ;;
    --region) REGION="$2"; shift 2 ;;
    *) echo "Unknown option: $1"; exit 1 ;;
  esac
done

# Interactive prompt if not provided via args
if [ -z "$EMAIL" ]; then
  read -p "Enter the email address for the new user: " EMAIL
fi

# Validate input
if [ -z "$EMAIL" ]; then
  echo "❌ Email is required."
  exit 1
fi

# Get User Pool ID from SSM
echo "🔍 Looking up User Pool ID..."
USER_POOL_ID=$(aws ssm get-parameter \
  --name "/${PROJECT_ID}/UserPoolId" \
  --query "Parameter.Value" \
  --output text \
  --region "$REGION" 2>/dev/null || "")

if [ -z "$USER_POOL_ID" ]; then
  echo "❌ Could not find User Pool. Make sure the shared stack is deployed."
  echo "   Run: cd infra/cdk && npx cdk deploy 'dev/smart-mach-v3-shared' -c pipeline='' --method=direct"
  exit 1
fi

echo "✅ Found User Pool: $USER_POOL_ID"

# Generate a temporary password (user will change it on first sign-in)
TEMP_PASSWORD="TempPass_$(date +%s | shasum | head -c 8)#1A"

# Create the user with a temporary password
echo "👤 Creating user..."
aws cognito-idp admin-create-user \
  --user-pool-id "$USER_POOL_ID" \
  --username "$EMAIL" \
  --temporary-password "$TEMP_PASSWORD" \
  --user-attributes Name=email,Value="$EMAIL" Name=email_verified,Value=true \
  --region "$REGION" > /dev/null

echo ""
echo "✅ User created successfully!"
echo ""
echo "   Email:              $EMAIL"
echo "   Temporary password: $TEMP_PASSWORD"
echo "   Pool:               $USER_POOL_ID"
echo "   Region:             $REGION"
echo ""
echo "   On first sign-in, you will be prompted to choose your own password."
echo "   Password requirements: min 8 chars, uppercase, lowercase, number, special char."
echo ""
echo "   Sign in at your CloudFront URL or http://localhost:3000"
