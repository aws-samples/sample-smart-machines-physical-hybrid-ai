"""Unit tests for the Rules Lambda handler."""

import json
import os
import sys
import uuid
from unittest.mock import MagicMock, patch

import boto3
import pytest
from moto import mock_aws

# Add the rules-lambda source to the path
sys.path.insert(
    0,
    os.path.join(os.path.dirname(__file__), "../../src/lambdas/rules-lambda"),
)

BUCKET = "test-bucket"
RULES_KEY = "alert-rules/rules.json"
HIGH_TOPIC = "arn:aws:sns:us-east-1:123456789012:high-alert"
SOFT_TOPIC = "arn:aws:sns:us-east-1:123456789012:soft-alert"


@pytest.fixture(autouse=True)
def _env(monkeypatch):
    monkeypatch.setenv("ASSET_BUCKET_NAME", BUCKET)
    monkeypatch.setenv("RULES_KEY", RULES_KEY)
    monkeypatch.setenv("HIGH_ALERT_TOPIC_ARN", HIGH_TOPIC)
    monkeypatch.setenv("SOFT_ALERT_TOPIC_ARN", SOFT_TOPIC)
    monkeypatch.setenv("AWS_DEFAULT_REGION", "us-east-1")
    monkeypatch.setenv("AWS_ACCESS_KEY_ID", "testing")
    monkeypatch.setenv("AWS_SECRET_ACCESS_KEY", "testing")
    monkeypatch.setenv("AWS_SECURITY_TOKEN", "testing")
    monkeypatch.setenv("AWS_SESSION_TOKEN", "testing")


def _reload_module():
    """Force-reload the index module so it picks up patched env vars."""
    if "index" in sys.modules:
        del sys.modules["index"]
    import index
    return index


def _make_event(method, path, body=None):
    event = {
        "requestContext": {"http": {"method": method}},
        "rawPath": path,
        "isBase64Encoded": False,
    }
    if body is not None:
        event["body"] = json.dumps(body)
    return event


def _valid_rule_body(**overrides):
    base = {
        "condition": "Alert when dog is near equipment",
        "priority": "high",
        "notificationMethod": "email",
        "endpoint": "user@example.com",
    }
    base.update(overrides)
    return base


# ── Validation tests ─────────────────────────────────────────────
class TestValidation:
    def test_validate_condition_valid(self):
        mod = _reload_module()
        assert mod.validate_condition("some condition") is None

    def test_validate_condition_empty(self):
        mod = _reload_module()
        assert mod.validate_condition("") is not None

    def test_validate_condition_whitespace_only(self):
        mod = _reload_module()
        assert mod.validate_condition("   ") is not None

    def test_validate_condition_max_length(self):
        mod = _reload_module()
        assert mod.validate_condition("a" * 500) is None

    def test_validate_condition_too_long(self):
        mod = _reload_module()
        assert mod.validate_condition("a" * 501) is not None

    def test_validate_condition_non_string(self):
        mod = _reload_module()
        assert mod.validate_condition(123) is not None
        assert mod.validate_condition(None) is not None

    def test_validate_priority_valid(self):
        mod = _reload_module()
        assert mod.validate_priority("high") is None
        assert mod.validate_priority("soft") is None

    def test_validate_priority_invalid(self):
        mod = _reload_module()
        assert mod.validate_priority("medium") is not None
        assert mod.validate_priority("") is not None
        assert mod.validate_priority("HIGH") is not None

    def test_validate_notification_method_valid(self):
        mod = _reload_module()
        assert mod.validate_notification_method("email") is None
        assert mod.validate_notification_method("sms") is None

    def test_validate_notification_method_invalid(self):
        mod = _reload_module()
        assert mod.validate_notification_method("push") is not None
        assert mod.validate_notification_method("") is not None

    def test_validate_endpoint_email_valid(self):
        mod = _reload_module()
        assert mod.validate_endpoint("email", "user@example.com") is None

    def test_validate_endpoint_email_invalid(self):
        mod = _reload_module()
        assert mod.validate_endpoint("email", "not-an-email") is not None
        assert mod.validate_endpoint("email", "@missing.com") is not None
        assert mod.validate_endpoint("email", "user@") is not None

    def test_validate_endpoint_sms_valid(self):
        mod = _reload_module()
        assert mod.validate_endpoint("sms", "+12025551234") is None

    def test_validate_endpoint_sms_invalid(self):
        mod = _reload_module()
        assert mod.validate_endpoint("sms", "12025551234") is not None
        assert mod.validate_endpoint("sms", "+0123") is not None
        assert mod.validate_endpoint("sms", "not-a-number") is not None


# ── Integration tests with moto ──────────────────────────────────
@mock_aws
class TestCreateRule:
    def _setup_aws(self):
        s3_client = boto3.client("s3", region_name="us-east-1")
        s3_client.create_bucket(Bucket=BUCKET)
        sns_client = boto3.client("sns", region_name="us-east-1")
        sns_client.create_topic(Name="high-alert")
        sns_client.create_topic(Name="soft-alert")
        # Reload module so it gets fresh boto3 clients pointing at moto
        mod = _reload_module()
        mod.s3 = boto3.client("s3", region_name="us-east-1")
        mod.sns = boto3.client("sns", region_name="us-east-1")
        mod.BUCKET = BUCKET
        mod.RULES_KEY = RULES_KEY
        mod.HIGH_ALERT_TOPIC_ARN = HIGH_TOPIC
        mod.SOFT_ALERT_TOPIC_ARN = SOFT_TOPIC
        return mod, s3_client

    def test_create_rule_happy_path(self):
        mod, s3_client = self._setup_aws()
        event = _make_event("POST", "/rules", _valid_rule_body())
        resp = mod.lambda_handler(event, None)

        assert resp["statusCode"] == 201
        body = json.loads(resp["body"])
        rule = body["rule"]
        assert rule["condition"] == "Alert when dog is near equipment"
        assert rule["priority"] == "high"
        assert "id" in rule
        assert "createdAt" in rule
        # Verify subscription info
        assert body["subscription"]["status"] == "pending confirmation"

    def test_create_rule_persists_to_s3(self):
        mod, s3_client = self._setup_aws()
        event = _make_event("POST", "/rules", _valid_rule_body())
        mod.lambda_handler(event, None)

        obj = s3_client.get_object(Bucket=BUCKET, Key=RULES_KEY)
        data = json.loads(obj["Body"].read())
        assert len(data["rules"]) == 1
        assert data["rules"][0]["condition"] == "Alert when dog is near equipment"

    def test_create_rule_appends_to_existing(self):
        mod, s3_client = self._setup_aws()
        # Create first rule
        mod.lambda_handler(_make_event("POST", "/rules", _valid_rule_body()), None)
        # Create second rule
        mod.lambda_handler(
            _make_event("POST", "/rules", _valid_rule_body(condition="Second rule")),
            None,
        )

        obj = s3_client.get_object(Bucket=BUCKET, Key=RULES_KEY)
        data = json.loads(obj["Body"].read())
        assert len(data["rules"]) == 2

    def test_create_rule_invalid_json_body(self):
        mod, _ = self._setup_aws()
        event = _make_event("POST", "/rules")
        event["body"] = "not json"
        resp = mod.lambda_handler(event, None)
        assert resp["statusCode"] == 400
        assert "Invalid JSON" in json.loads(resp["body"])["error"]

    def test_create_rule_missing_condition(self):
        mod, _ = self._setup_aws()
        body = _valid_rule_body()
        del body["condition"]
        resp = mod.lambda_handler(_make_event("POST", "/rules", body), None)
        assert resp["statusCode"] == 400
        assert json.loads(resp["body"])["field"] == "condition"

    def test_create_rule_invalid_priority(self):
        mod, _ = self._setup_aws()
        resp = mod.lambda_handler(
            _make_event("POST", "/rules", _valid_rule_body(priority="critical")), None
        )
        assert resp["statusCode"] == 400
        assert json.loads(resp["body"])["field"] == "priority"

    def test_create_rule_invalid_endpoint_email(self):
        mod, _ = self._setup_aws()
        resp = mod.lambda_handler(
            _make_event("POST", "/rules", _valid_rule_body(endpoint="bad")), None
        )
        assert resp["statusCode"] == 400
        assert json.loads(resp["body"])["field"] == "endpoint"

    def test_create_rule_sms_happy_path(self):
        mod, _ = self._setup_aws()
        event = _make_event(
            "POST",
            "/rules",
            _valid_rule_body(
                priority="soft",
                notificationMethod="sms",
                endpoint="+12025551234",
            ),
        )
        resp = mod.lambda_handler(event, None)
        assert resp["statusCode"] == 201
        body = json.loads(resp["body"])
        assert body["rule"]["notificationMethod"] == "sms"


@mock_aws
class TestCreateRuleSNSFailure:
    def test_sns_failure_still_persists_rule(self):
        """When SNS Subscribe fails, the rule should still be saved to S3."""
        s3_client = boto3.client("s3", region_name="us-east-1")
        s3_client.create_bucket(Bucket=BUCKET)
        mod = _reload_module()
        mod.s3 = boto3.client("s3", region_name="us-east-1")
        mod.BUCKET = BUCKET
        mod.RULES_KEY = RULES_KEY
        mod.HIGH_ALERT_TOPIC_ARN = "arn:aws:sns:us-east-1:123456789012:nonexistent"
        mod.SOFT_ALERT_TOPIC_ARN = "arn:aws:sns:us-east-1:123456789012:nonexistent"
        # Use a mock SNS client that raises
        mock_sns = MagicMock()
        mock_sns.subscribe.side_effect = Exception("SNS is down")
        mod.sns = mock_sns

        event = _make_event("POST", "/rules", _valid_rule_body())
        resp = mod.lambda_handler(event, None)

        assert resp["statusCode"] == 201
        body = json.loads(resp["body"])
        assert body["subscription"]["status"] == "error"
        assert "SNS is down" in body["subscription"]["reason"]
        # Rule should still be in S3
        obj = s3_client.get_object(Bucket=BUCKET, Key=RULES_KEY)
        data = json.loads(obj["Body"].read())
        assert len(data["rules"]) == 1


@mock_aws
class TestListRules:
    def _setup_aws(self):
        s3_client = boto3.client("s3", region_name="us-east-1")
        s3_client.create_bucket(Bucket=BUCKET)
        mod = _reload_module()
        mod.s3 = boto3.client("s3", region_name="us-east-1")
        mod.BUCKET = BUCKET
        mod.RULES_KEY = RULES_KEY
        return mod, s3_client

    def test_list_rules_empty_when_no_file(self):
        mod, _ = self._setup_aws()
        resp = mod.lambda_handler(_make_event("GET", "/rules"), None)
        assert resp["statusCode"] == 200
        assert json.loads(resp["body"])["rules"] == []

    def test_list_rules_returns_existing(self):
        mod, s3_client = self._setup_aws()
        rules = [{"id": "abc", "condition": "test", "priority": "high",
                   "notificationMethod": "email", "endpoint": "a@b.com",
                   "createdAt": "2026-01-01T00:00:00Z"}]
        s3_client.put_object(
            Bucket=BUCKET, Key=RULES_KEY,
            Body=json.dumps({"rules": rules}),
        )
        resp = mod.lambda_handler(_make_event("GET", "/rules"), None)
        assert resp["statusCode"] == 200
        assert len(json.loads(resp["body"])["rules"]) == 1


@mock_aws
class TestDeleteRule:
    def _setup_aws(self):
        s3_client = boto3.client("s3", region_name="us-east-1")
        s3_client.create_bucket(Bucket=BUCKET)
        mod = _reload_module()
        mod.s3 = boto3.client("s3", region_name="us-east-1")
        mod.BUCKET = BUCKET
        mod.RULES_KEY = RULES_KEY
        return mod, s3_client

    def _seed_rules(self, s3_client, rules):
        s3_client.put_object(
            Bucket=BUCKET, Key=RULES_KEY,
            Body=json.dumps({"rules": rules}),
        )

    def test_delete_rule_found(self):
        mod, s3_client = self._setup_aws()
        rules = [
            {"id": "r1", "condition": "c1", "priority": "high",
             "notificationMethod": "email", "endpoint": "a@b.com",
             "createdAt": "2026-01-01T00:00:00Z"},
            {"id": "r2", "condition": "c2", "priority": "soft",
             "notificationMethod": "sms", "endpoint": "+12025551234",
             "createdAt": "2026-01-02T00:00:00Z"},
        ]
        self._seed_rules(s3_client, rules)

        resp = mod.lambda_handler(_make_event("DELETE", "/rules/r1"), None)
        assert resp["statusCode"] == 200
        body = json.loads(resp["body"])
        assert body["id"] == "r1"

        # Verify only r2 remains
        obj = s3_client.get_object(Bucket=BUCKET, Key=RULES_KEY)
        data = json.loads(obj["Body"].read())
        assert len(data["rules"]) == 1
        assert data["rules"][0]["id"] == "r2"

    def test_delete_rule_not_found(self):
        mod, s3_client = self._setup_aws()
        self._seed_rules(s3_client, [
            {"id": "r1", "condition": "c1", "priority": "high",
             "notificationMethod": "email", "endpoint": "a@b.com",
             "createdAt": "2026-01-01T00:00:00Z"},
        ])
        resp = mod.lambda_handler(_make_event("DELETE", "/rules/nonexistent"), None)
        assert resp["statusCode"] == 404
        assert "not found" in json.loads(resp["body"])["error"].lower()

    def test_delete_last_rule_leaves_empty_array(self):
        mod, s3_client = self._setup_aws()
        self._seed_rules(s3_client, [
            {"id": "r1", "condition": "c1", "priority": "high",
             "notificationMethod": "email", "endpoint": "a@b.com",
             "createdAt": "2026-01-01T00:00:00Z"},
        ])
        mod.lambda_handler(_make_event("DELETE", "/rules/r1"), None)

        obj = s3_client.get_object(Bucket=BUCKET, Key=RULES_KEY)
        data = json.loads(obj["Body"].read())
        assert data["rules"] == []


# ── Routing tests ────────────────────────────────────────────────
@mock_aws
class TestRouting:
    def _setup_aws(self):
        s3_client = boto3.client("s3", region_name="us-east-1")
        s3_client.create_bucket(Bucket=BUCKET)
        mod = _reload_module()
        mod.s3 = boto3.client("s3", region_name="us-east-1")
        mod.BUCKET = BUCKET
        mod.RULES_KEY = RULES_KEY
        return mod

    def test_unknown_path_returns_404(self):
        mod = self._setup_aws()
        resp = mod.lambda_handler(_make_event("GET", "/unknown"), None)
        assert resp["statusCode"] == 404

    def test_unsupported_method_returns_405(self):
        mod = self._setup_aws()
        resp = mod.lambda_handler(_make_event("PUT", "/rules"), None)
        assert resp["statusCode"] == 405

    def test_delete_on_rules_path_returns_405(self):
        mod = self._setup_aws()
        resp = mod.lambda_handler(_make_event("DELETE", "/rules"), None)
        assert resp["statusCode"] == 405
