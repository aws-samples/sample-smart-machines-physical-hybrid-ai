"""Unit tests for RulesLoader."""

import io
import json
from unittest.mock import MagicMock, patch

import pytest

from kvs_consumer.rules_loader import RulesLoader


class TestRulesLoader:
    """Unit tests for RulesLoader."""

    def _make_loader(self):
        with patch("kvs_consumer.rules_loader.boto3") as mock_boto:
            self.mock_client = MagicMock()
            mock_boto.client.return_value = self.mock_client
            # Set up the NoSuchKey exception on the mock client
            self.mock_client.exceptions.NoSuchKey = type("NoSuchKey", (Exception,), {})
            loader = RulesLoader("my-bucket", "alert-rules/rules.json", "us-east-1")
        return loader

    def _set_s3_response(self, data: dict | str):
        """Helper to set the S3 get_object response body."""
        body = json.dumps(data) if isinstance(data, dict) else data
        self.mock_client.get_object.return_value = {
            "Body": io.BytesIO(body.encode())
        }

    # --- load_rules tests ---

    def test_load_rules_valid_file(self):
        loader = self._make_loader()
        rules_data = {
            "rules": [
                {"id": "r1", "condition": "Dog near equipment", "priority": "high"},
                {"id": "r2", "condition": "Unusual vibration", "priority": "soft"},
            ]
        }
        self._set_s3_response(rules_data)

        result = loader.load_rules()

        assert len(result) == 2
        assert result[0]["id"] == "r1"
        assert result[1]["condition"] == "Unusual vibration"

    def test_load_rules_missing_file_returns_empty(self):
        loader = self._make_loader()
        self.mock_client.get_object.side_effect = self.mock_client.exceptions.NoSuchKey("missing")

        result = loader.load_rules()

        assert result == []

    def test_load_rules_invalid_json_returns_empty(self):
        loader = self._make_loader()
        self.mock_client.get_object.return_value = {
            "Body": io.BytesIO(b"not valid json {{{")
        }

        result = loader.load_rules()

        assert result == []

    def test_load_rules_skips_malformed_entries(self):
        loader = self._make_loader()
        rules_data = {
            "rules": [
                {"id": "r1", "condition": "Valid rule", "priority": "high"},
                {"id": "r2", "condition": "Missing priority"},  # missing priority
                {"condition": "Missing id", "priority": "soft"},  # missing id
                {"id": "r3", "priority": "high"},  # missing condition
                "not a dict",
                {"id": "r4", "condition": "Also valid", "priority": "soft"},
            ]
        }
        self._set_s3_response(rules_data)

        result = loader.load_rules()

        assert len(result) == 2
        assert result[0]["id"] == "r1"
        assert result[1]["id"] == "r4"

    def test_load_rules_malformed_structure_returns_empty(self):
        loader = self._make_loader()
        self._set_s3_response({"not_rules": []})

        result = loader.load_rules()

        assert result == []

    # --- format_monitoring_instructions tests ---

    def test_format_monitoring_instructions_with_rules(self):
        loader = self._make_loader()
        rules = [
            {"id": "r1", "condition": "Dog near equipment", "priority": "high"},
            {"id": "r2", "condition": "Unusual vibration", "priority": "soft"},
        ]

        result = loader.format_monitoring_instructions(rules)

        assert result is not None
        assert "CUSTOM MONITORING RULES:" in result
        assert "[HIGH] Dog near equipment" in result
        assert "[SOFT] Unusual vibration" in result

    def test_format_monitoring_instructions_empty_list_returns_none(self):
        loader = self._make_loader()

        result = loader.format_monitoring_instructions([])

        assert result is None

    def test_format_monitoring_instructions_includes_all_conditions_and_priorities(self):
        loader = self._make_loader()
        rules = [
            {"id": "r1", "condition": "Fire detected", "priority": "high"},
            {"id": "r2", "condition": "Water leak", "priority": "soft"},
            {"id": "r3", "condition": "Intruder alert", "priority": "high"},
        ]

        result = loader.format_monitoring_instructions(rules)

        assert result is not None
        for rule in rules:
            assert rule["condition"] in result
            assert f"[{rule['priority'].upper()}]" in result
