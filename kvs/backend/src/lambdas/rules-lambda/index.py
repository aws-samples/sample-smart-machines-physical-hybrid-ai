"""Rules Lambda — CRUD for alert rules stored in S3 with SNS subscription + frame analysis."""

import base64
import json
import logging
import os
import re
import uuid
from datetime import datetime, timezone

import boto3

logger = logging.getLogger()
logger.setLevel(logging.INFO)

BUCKET = os.environ.get("ASSET_BUCKET_NAME", "")
RULES_KEY = os.environ.get("RULES_KEY", "alert-rules/rules.json")
HIGH_ALERT_TOPIC_ARN = os.environ.get("HIGH_ALERT_TOPIC_ARN", "")
SOFT_ALERT_TOPIC_ARN = os.environ.get("SOFT_ALERT_TOPIC_ARN", "")
INVOKE_LAMBDA_NAME = os.environ.get("INVOKE_LAMBDA_NAME", "")

s3 = boto3.client("s3")
sns = boto3.client("sns")
lambda_client = boto3.client("lambda")

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
E164_RE = re.compile(r"^\+[1-9]\d{1,14}$")


# ── Validation ───────────────────────────────────────────────────
def validate_condition(value):
    """Return error string or None."""
    if not isinstance(value, str) or not value.strip():
        return "condition must be a non-empty string"
    if len(value.strip()) > 500:
        return "condition must be 500 characters or fewer"
    return None


def validate_priority(value):
    if value not in ("high", "soft"):
        return 'priority must be "high" or "soft"'
    return None


def validate_notification_method(value):
    if value not in ("email", "sms"):
        return 'notificationMethod must be "email" or "sms"'
    return None


def validate_endpoint(method, endpoint):
    if method == "email":
        if not EMAIL_RE.match(endpoint):
            return "endpoint must be a valid email address"
    elif method == "sms":
        if not E164_RE.match(endpoint):
            return "endpoint must be a valid E.164 phone number (e.g. +1234567890)"
    return None


# ── S3 helpers ───────────────────────────────────────────────────
def read_rules():
    """Return the current rules list from S3. Empty list if file missing."""
    try:
        obj = s3.get_object(Bucket=BUCKET, Key=RULES_KEY)
        data = json.loads(obj["Body"].read().decode("utf-8"))
        return data.get("rules", [])
    except s3.exceptions.NoSuchKey:
        return []
    except Exception:
        logger.exception("Failed to read rules from S3")
        raise


def write_rules(rules_list):
    """Persist the rules list to S3."""
    s3.put_object(
        Bucket=BUCKET,
        Key=RULES_KEY,
        Body=json.dumps({"rules": rules_list}),
        ContentType="application/json",
    )


# ── Route handlers ───────────────────────────────────────────────
def create_rule(event):
    # Parse body
    body_str = event.get("body", "")
    if event.get("isBase64Encoded"):
        import base64
        body_str = base64.b64decode(body_str).decode("utf-8")

    try:
        body = json.loads(body_str) if body_str else {}
    except (json.JSONDecodeError, TypeError):
        return _response(400, {"error": "Invalid JSON body"})

    # Validate fields
    for field, validator in [
        ("condition", lambda v: validate_condition(v)),
        ("priority", lambda v: validate_priority(v)),
        ("notificationMethod", lambda v: validate_notification_method(v)),
    ]:
        value = body.get(field)
        err = validator(value)
        if err:
            return _response(400, {"error": err, "field": field})

    endpoint_err = validate_endpoint(body["notificationMethod"], body.get("endpoint", ""))
    if endpoint_err:
        return _response(400, {"error": endpoint_err, "field": "endpoint"})

    # Build rule
    rule = {
        "id": str(uuid.uuid4()),
        "condition": body["condition"].strip(),
        "priority": body["priority"],
        "notificationMethod": body["notificationMethod"],
        "endpoint": body["endpoint"],
        "createdAt": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
    }

    # Persist
    try:
        rules = read_rules()
        rules.append(rule)
        write_rules(rules)
    except Exception:
        return _response(500, {"error": "Internal server error"})

    # SNS Subscribe
    subscription = _subscribe_sns(rule)

    return _response(201, {"rule": rule, "subscription": subscription})


def _subscribe_sns(rule):
    """Call SNS Subscribe; return subscription status dict."""
    topic_arn = HIGH_ALERT_TOPIC_ARN if rule["priority"] == "high" else SOFT_ALERT_TOPIC_ARN
    protocol = rule["notificationMethod"]  # "email" or "sms"
    try:
        resp = sns.subscribe(
            TopicArn=topic_arn,
            Protocol=protocol,
            Endpoint=rule["endpoint"],
            ReturnSubscriptionArn=True,
        )
        return {
            "status": "pending confirmation",
            "subscriptionArn": resp.get("SubscriptionArn", "pending confirmation"),
        }
    except Exception as exc:
        logger.exception("SNS Subscribe failed")
        return {"status": "error", "reason": str(exc)}


# ── SMS Sandbox verification ─────────────────────────────────────
def send_sandbox_code(event):
    """Send an OTP to a phone number for SMS sandbox verification."""
    body_str = event.get("body", "")
    if event.get("isBase64Encoded"):
        import base64
        body_str = base64.b64decode(body_str).decode("utf-8")

    try:
        body = json.loads(body_str) if body_str else {}
    except (json.JSONDecodeError, TypeError):
        return _response(400, {"error": "Invalid JSON body"})

    phone = body.get("phoneNumber", "")
    if not E164_RE.match(phone):
        return _response(400, {"error": "Invalid E.164 phone number", "field": "phoneNumber"})

    # Check if already verified
    try:
        resp = sns.list_sms_sandbox_phone_numbers()
        for entry in resp.get("PhoneNumbers", []):
            if entry["PhoneNumber"] == phone and entry["Status"] == "Verified":
                return _response(200, {"status": "already_verified"})
    except Exception:
        logger.exception("Failed to list sandbox phone numbers")

    try:
        sns.create_sms_sandbox_phone_number(PhoneNumber=phone)
        return _response(200, {"status": "code_sent"})
    except sns.exceptions.UserErrorException as exc:
        # Phone number may already be pending — treat as success
        if "already exists" in str(exc).lower():
            return _response(200, {"status": "code_sent"})
        logger.exception("Failed to create sandbox phone number")
        return _response(400, {"error": str(exc)})
    except Exception as exc:
        logger.exception("Failed to send sandbox verification code")
        return _response(500, {"error": "Failed to send verification code"})


def verify_sandbox_code(event):
    """Verify an OTP for SMS sandbox phone number."""
    body_str = event.get("body", "")
    if event.get("isBase64Encoded"):
        import base64
        body_str = base64.b64decode(body_str).decode("utf-8")

    try:
        body = json.loads(body_str) if body_str else {}
    except (json.JSONDecodeError, TypeError):
        return _response(400, {"error": "Invalid JSON body"})

    phone = body.get("phoneNumber", "")
    otp = body.get("otp", "")

    if not E164_RE.match(phone):
        return _response(400, {"error": "Invalid E.164 phone number", "field": "phoneNumber"})
    if not otp or not isinstance(otp, str) or not otp.strip():
        return _response(400, {"error": "OTP is required", "field": "otp"})

    try:
        sns.verify_sms_sandbox_phone_number(PhoneNumber=phone, OneTimePassword=otp.strip())
        return _response(200, {"status": "verified"})
    except sns.exceptions.VerificationException:
        return _response(400, {"error": "Invalid or expired verification code"})
    except Exception as exc:
        logger.exception("Failed to verify sandbox phone number")
        return _response(500, {"error": "Verification failed"})


def list_rules(event):
    try:
        rules = read_rules()
    except Exception:
        return _response(500, {"error": "Internal server error"})
    return _response(200, {"rules": rules})


def delete_rule(event, rule_id):
    try:
        rules = read_rules()
    except Exception:
        return _response(500, {"error": "Internal server error"})

    new_rules = [r for r in rules if r.get("id") != rule_id]
    if len(new_rules) == len(rules):
        return _response(404, {"error": "Rule not found", "id": rule_id})

    try:
        write_rules(new_rules)
    except Exception:
        return _response(500, {"error": "Internal server error"})

    return _response(200, {"message": "Rule deleted", "id": rule_id})


def analyze_grid(event):
    """Receive a base64-encoded JPEG grid from the frontend, upload to S3, invoke Bedrock agent."""
    if not INVOKE_LAMBDA_NAME:
        return _response(500, {"error": "INVOKE_LAMBDA_NAME not configured"})

    body_str = event.get("body", "")
    if event.get("isBase64Encoded"):
        body_str = base64.b64decode(body_str).decode("utf-8")

    try:
        body = json.loads(body_str) if body_str else {}
    except (json.JSONDecodeError, TypeError):
        return _response(400, {"error": "Invalid JSON body"})

    image_b64 = body.get("imageBase64", "")
    if not image_b64:
        return _response(400, {"error": "imageBase64 is required"})

    # Validate size — max ~5MB base64 (~3.75MB decoded)
    if len(image_b64) > 5 * 1024 * 1024:
        return _response(400, {"error": "Image too large (max 5MB base64)"})

    try:
        image_bytes = base64.b64decode(image_b64)
    except Exception:
        return _response(400, {"error": "Invalid base64 encoding"})

    # Upload grid to S3
    ts = datetime.now(timezone.utc).strftime("%Y%m%d-%H%M%S")
    s3_key = f"grids/{ts}_grid.jpg"
    try:
        s3.put_object(
            Bucket=BUCKET,
            Key=s3_key,
            Body=image_bytes,
            ContentType="image/jpeg",
        )
        logger.info("Uploaded grid to s3://%s/%s", BUCKET, s3_key)
    except Exception:
        logger.exception("Failed to upload grid to S3")
        return _response(500, {"error": "Failed to upload grid"})

    # Load monitoring rules
    monitoring_instructions = None
    try:
        rules = read_rules()
        if rules:
            lines = ["CUSTOM MONITORING RULES:"]
            for rule in rules:
                priority_tag = rule.get("priority", "unknown").upper()
                condition = rule.get("condition", "")
                lines.append(f"- [{priority_tag}] {condition}")
            monitoring_instructions = "\n".join(lines)
    except Exception:
        logger.warning("Failed to load rules, proceeding without monitoring instructions")

    # Build query for the Bedrock agent
    query = (
        f"Analyze the image grid at {s3_key}. "
        "Report any equipment anomalies, safety hazards, "
        "or concerning conditions."
    )
    if monitoring_instructions:
        query += f" {monitoring_instructions}"

    # Invoke the existing invoke-lambda
    payload = {
        "body": {
            "query": query,
            "session_id": f"kvs-browser-{uuid.uuid4()}",
        }
    }

    try:
        resp = lambda_client.invoke(
            FunctionName=INVOKE_LAMBDA_NAME,
            InvocationType="RequestResponse",
            Payload=json.dumps(payload),
        )
        result = json.loads(resp["Payload"].read())
        logger.info("Analysis result: %s", result.get("answer", "")[:200])
        return _response(200, {
            "answer": result.get("answer", ""),
            "source": result.get("source", ""),
            "s3Key": s3_key,
        })
    except Exception as exc:
        logger.exception("Failed to invoke analysis Lambda")
        return _response(500, {"error": f"Analysis invocation failed: {str(exc)}"})


def list_events(event):
    """List recent analysis events from the knowledgebase_data_source prefix."""
    try:
        s3_resource = boto3.resource("s3")
        bucket = s3_resource.Bucket(BUCKET)
        prefix = "knowledgebase_data_source/"
        events = []

        for obj in bucket.objects.filter(Prefix=prefix):
            if obj.key == prefix:
                continue
            try:
                data = json.loads(obj.get()["Body"].read().decode("utf-8"))
                key_name = obj.key.split("/", 1)[1] if "/" in obj.key else obj.key
                timestamp = key_name.split("_")[0] if "_" in key_name else ""
                events.append({
                    "timestamp": timestamp,
                    "alertLevel": data.get("alert_level", 0),
                    "reason": data.get("reason", ""),
                    "briefDescription": data.get("brief_description", ""),
                    "fullDescription": data.get("full_description", ""),
                })
            except Exception as exc:
                logger.warning("Skipping malformed event %s: %s", obj.key, exc)
                continue

        events.sort(key=lambda x: x["timestamp"], reverse=True)
        return _response(200, {"events": events[:50]})
    except Exception:
        logger.exception("Failed to list events from S3")
        return _response(500, {"error": "Internal server error"})


# ── Helpers ──────────────────────────────────────────────────────
def _response(status_code, body):
    return {
        "statusCode": status_code,
        "headers": {"Content-Type": "application/json"},
        "body": json.dumps(body),
    }


# ── Entry point ──────────────────────────────────────────────────
def lambda_handler(event, context):
    logger.info("Rules Lambda event: %s", json.dumps(event))

    method = event.get("requestContext", {}).get("http", {}).get("method", "")
    path = event.get("rawPath", "")

    if path == "/rules":
        if method == "POST":
            return create_rule(event)
        if method == "GET":
            return list_rules(event)
        return _response(405, {"error": f"Method {method} not allowed"})

    if path == "/events":
        if method == "GET":
            return list_events(event)
        return _response(405, {"error": f"Method {method} not allowed"})

    if path == "/analyze":
        if method == "POST":
            return analyze_grid(event)
        return _response(405, {"error": f"Method {method} not allowed"})

    # SMS sandbox verification
    if path == "/sms-sandbox/send-code" and method == "POST":
        return send_sandbox_code(event)
    if path == "/sms-sandbox/verify" and method == "POST":
        return verify_sandbox_code(event)

    # DELETE /rules/{id}
    if path.startswith("/rules/") and method == "DELETE":
        rule_id = path.split("/rules/", 1)[1]
        if not rule_id:
            return _response(400, {"error": "Missing rule ID"})
        return delete_rule(event, rule_id)

    return _response(404, {"error": "Not found"})
