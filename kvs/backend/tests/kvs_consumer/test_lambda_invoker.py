"""Unit tests for LambdaInvoker."""

import io
import json
from unittest.mock import MagicMock, patch

import pytest

from kvs_consumer.lambda_invoker import LambdaInvoker


class TestLambdaInvoker:
    """Unit tests for LambdaInvoker."""

    def _make_invoker(self):
        with patch("kvs_consumer.lambda_invoker.boto3") as mock_boto:
            self.mock_client = MagicMock()
            mock_boto.client.return_value = self.mock_client
            invoker = LambdaInvoker("my-function", "us-east-1")
        return invoker

    def test_invoke_success_returns_parsed_response(self):
        invoker = self._make_invoker()
        expected = {"answer": "All clear", "source": "grids/test.jpg"}
        self.mock_client.invoke.return_value = {
            "Payload": io.BytesIO(json.dumps(expected).encode())
        }

        result = invoker.invoke("grids/20250715-120000_grid.jpg")

        assert result == expected

    def test_invoke_constructs_correct_payload(self):
        invoker = self._make_invoker()
        self.mock_client.invoke.return_value = {
            "Payload": io.BytesIO(json.dumps({"answer": "", "source": ""}).encode())
        }

        invoker.invoke("grids/20250715-120000_grid.jpg")

        call_args = self.mock_client.invoke.call_args
        assert call_args.kwargs["FunctionName"] == "my-function"
        assert call_args.kwargs["InvocationType"] == "RequestResponse"
        payload = json.loads(call_args.kwargs["Payload"])
        assert "grids/20250715-120000_grid.jpg" in payload["body"]["query"]
        assert payload["body"]["session_id"].startswith("kvs-consumer-")

    def test_invoke_generates_unique_session_ids(self):
        invoker = self._make_invoker()
        self.mock_client.invoke.return_value = {
            "Payload": io.BytesIO(json.dumps({"answer": "", "source": ""}).encode())
        }

        # Capture payloads from two invocations
        invoker.invoke("grids/a.jpg")
        invoker.invoke("grids/b.jpg")

        calls = self.mock_client.invoke.call_args_list
        payload1 = json.loads(calls[0].kwargs["Payload"])
        payload2 = json.loads(calls[1].kwargs["Payload"])
        assert payload1["body"]["session_id"] != payload2["body"]["session_id"]

    def test_invoke_logs_answer_on_success(self, caplog):
        invoker = self._make_invoker()
        self.mock_client.invoke.return_value = {
            "Payload": io.BytesIO(
                json.dumps({"answer": "Leak detected", "source": "img.jpg"}).encode()
            )
        }

        with caplog.at_level("INFO", logger="kvs_consumer.lambda_invoker"):
            invoker.invoke("grids/test.jpg")

        assert "Leak detected" in caplog.text

    def test_invoke_returns_none_on_failure(self):
        invoker = self._make_invoker()
        self.mock_client.invoke.side_effect = Exception("timeout")

        result = invoker.invoke("grids/test.jpg")

        assert result is None

    def test_invoke_logs_warning_with_function_name_on_failure(self, caplog):
        invoker = self._make_invoker()
        self.mock_client.invoke.side_effect = Exception("timeout")

        with caplog.at_level("WARNING", logger="kvs_consumer.lambda_invoker"):
            invoker.invoke("grids/test.jpg")

        assert "my-function" in caplog.text
        assert "timeout" in caplog.text
