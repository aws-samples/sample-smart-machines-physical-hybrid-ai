"""S3 Uploader — uploads grid images to S3 with retry logic."""

import logging
import time

import boto3

logger = logging.getLogger(__name__)


class S3Uploader:
    """Uploads grid images to S3 with retry logic."""

    def __init__(self, bucket_name: str, region: str, max_retries: int = 3):
        self.bucket_name = bucket_name
        self.max_retries = max_retries
        self.s3_client = boto3.client("s3", region_name=region)

    def upload(self, image_bytes: bytes, timestamp_str: str) -> str:
        """Upload JPEG bytes to s3://<bucket>/grids/<timestamp>_grid.jpg.

        Returns the S3 object key. Raises after max_retries exhausted.
        """
        key = f"grids/{timestamp_str}_grid.jpg"
        base_delay = 1.0

        for attempt in range(self.max_retries + 1):
            try:
                self.s3_client.put_object(
                    Bucket=self.bucket_name,
                    Key=key,
                    Body=image_bytes,
                    ContentType="image/jpeg",
                )
                logger.info("Uploaded grid to s3://%s/%s", self.bucket_name, key)
                return key
            except Exception as exc:
                if attempt == self.max_retries:
                    logger.error(
                        "S3 upload failed after %d attempts: %s", self.max_retries + 1, exc
                    )
                    raise
                delay = base_delay * (2 ** attempt)
                logger.warning(
                    "Upload attempt %d failed: %s. Retrying in %.1fs...",
                    attempt + 1,
                    exc,
                    delay,
                )
                time.sleep(delay)

        # Unreachable, but satisfies type checkers
        raise RuntimeError("Unexpected state in upload retry loop")
