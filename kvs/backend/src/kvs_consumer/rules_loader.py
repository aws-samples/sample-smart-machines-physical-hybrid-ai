from __future__ import annotations
"""Rules Loader — reads alert rules from S3 and formats monitoring instructions."""

import json
import logging

import boto3

logger = logging.getLogger(__name__)

REQUIRED_FIELDS = {"id", "condition", "priority"}


class RulesLoader:
    """Loads alert rules from S3 and formats them as monitoring instructions."""

    def __init__(self, bucket_name: str, rules_key: str, region: str):
        self.bucket_name = bucket_name
        self.rules_key = rules_key
        self.s3_client = boto3.client("s3", region_name=region)

    def load_rules(self) -> list[dict]:
        """Read alert rules from S3.

        Returns the ``rules`` array from the JSON file, skipping any
        malformed entries.  Returns ``[]`` on any error (missing file,
        parse error, malformed JSON structure).
        """
        try:
            response = self.s3_client.get_object(
                Bucket=self.bucket_name, Key=self.rules_key
            )
            data = json.loads(response["Body"].read())
        except self.s3_client.exceptions.NoSuchKey:
            logger.warning("Rules file not found: s3://%s/%s", self.bucket_name, self.rules_key)
            return []
        except (json.JSONDecodeError, Exception) as exc:
            logger.warning("Failed to load rules from S3: %s", exc)
            return []

        if not isinstance(data, dict) or "rules" not in data:
            logger.warning("Rules file has unexpected structure")
            return []

        raw_rules = data["rules"]
        if not isinstance(raw_rules, list):
            logger.warning("Rules 'rules' key is not a list")
            return []

        valid: list[dict] = []
        for entry in raw_rules:
            if not isinstance(entry, dict):
                logger.warning("Skipping non-dict rule entry: %s", entry)
                continue
            missing = REQUIRED_FIELDS - entry.keys()
            if missing:
                logger.warning("Skipping malformed rule (missing %s): %s", missing, entry)
                continue
            valid.append(entry)

        return valid

    def format_monitoring_instructions(self, rules: list[dict]) -> str | None:
        """Format rules into a monitoring instructions string.

        Returns ``None`` when the list is empty.
        """
        if not rules:
            return None

        lines = ["CUSTOM MONITORING RULES:"]
        for rule in rules:
            priority_tag = rule.get("priority", "unknown").upper()
            condition = rule.get("condition", "")
            lines.append(f"- [{priority_tag}] {condition}")

        return "\n".join(lines)
