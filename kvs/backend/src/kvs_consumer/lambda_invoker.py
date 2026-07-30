from __future__ import annotations
"""Lambda Invoker — invokes the existing Invoke Lambda synchronously."""

import json
import logging
import uuid

import boto3

logger = logging.getLogger(__name__)


class LambdaInvoker:
    """Invokes the existing Invoke Lambda synchronously."""

    def __init__(self, function_name: str, region: str):
        self.function_name = function_name
        self.lambda_client = boto3.client("lambda", region_name=region)

    def invoke(self, s3_key: str, monitoring_instructions: str | None = None) -> dict | None:
        """Invoke Lambda with payload containing the S3 key and a unique session_id.

        Returns parsed response dict {"answer": ..., "source": ...} or None on failure.
        """
        query = (
            f"Analyze the image grid at {s3_key}. "
            "Report any equipment anomalies, safety hazards, "
            "or concerning conditions."
        )
        if monitoring_instructions:
            query += f" {monitoring_instructions}"

        payload = {
            "body": {
                "query": query,
                "session_id": f"kvs-consumer-{uuid.uuid4()}",
            }
        }

        try:
            response = self.lambda_client.invoke(
                FunctionName=self.function_name,
                InvocationType="RequestResponse",
                Payload=json.dumps(payload),
            )
            result = json.loads(response["Payload"].read())
            logger.info("Analysis result: %s", result.get("answer", ""))
            return result
        except Exception as exc:
            logger.warning(
                "Lambda invocation failed for %s: %s", self.function_name, exc
            )
            return None
