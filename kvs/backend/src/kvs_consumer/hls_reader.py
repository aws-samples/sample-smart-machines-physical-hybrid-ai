from __future__ import annotations
"""HLS Reader — connects to a KVS HLS stream and decodes frames via OpenCV."""

import logging
import time

import boto3
import cv2
import numpy as np

logger = logging.getLogger(__name__)


class HLSReader:
    """Connects to KVS HLS stream and yields decoded frames."""

    def __init__(self, stream_name: str, region: str, max_retries: int = 5):
        self.stream_name = stream_name
        self.region = region
        self.max_retries = max_retries
        self._cap: cv2.VideoCapture | None = None

    # ------------------------------------------------------------------
    # Internal helpers (same boto3 pattern as the producer)
    # ------------------------------------------------------------------

    def _get_data_endpoint(self) -> str:
        client = boto3.client("kinesisvideo", region_name=self.region)
        response = client.get_data_endpoint(
            StreamName=self.stream_name,
            APIName="GET_HLS_STREAMING_SESSION_URL",
        )
        return response["DataEndpoint"]

    def _get_hls_url(self) -> str:
        endpoint = self._get_data_endpoint()
        archived_client = boto3.client(
            "kinesis-video-archived-media",
            region_name=self.region,
            endpoint_url=endpoint,
        )
        response = archived_client.get_hls_streaming_session_url(
            StreamName=self.stream_name,
            PlaybackMode="LIVE",
            HLSFragmentSelector={"FragmentSelectorType": "PRODUCER_TIMESTAMP"},
            ContainerFormat="FRAGMENTED_MP4",
            DiscontinuityMode="ALWAYS",
            DisplayFragmentTimestamp="ALWAYS",
            Expires=3600,
        )
        return response["HLSStreamingSessionURL"]

    # ------------------------------------------------------------------
    # Public API
    # ------------------------------------------------------------------

    def connect(self) -> None:
        """Obtain HLS URL and open cv2.VideoCapture. Retries on failure."""
        base_delay = 1.0
        last_err: Exception | None = None

        for attempt in range(self.max_retries + 1):
            try:
                hls_url = self._get_hls_url()
                cap = cv2.VideoCapture(hls_url)
                if not cap.isOpened():
                    raise RuntimeError("cv2.VideoCapture failed to open HLS URL")
                self._cap = cap
                logger.info("HLS stream connected: %s", self.stream_name)
                return
            except Exception as exc:
                last_err = exc
                if attempt < self.max_retries:
                    delay = base_delay * (2 ** attempt)
                    logger.warning(
                        "HLS connect attempt %d/%d failed: %s. Retrying in %.1fs…",
                        attempt + 1,
                        self.max_retries + 1,
                        exc,
                        delay,
                    )
                    time.sleep(delay)

        logger.error(
            "Failed to connect to HLS stream '%s' after %d attempts: %s",
            self.stream_name,
            self.max_retries + 1,
            last_err,
        )
        raise RuntimeError(
            f"Failed to connect to HLS stream '{self.stream_name}' "
            f"after {self.max_retries + 1} attempts: {last_err}"
        )

    def read_frame(self) -> tuple[bool, np.ndarray | None]:
        """Read and decode the next frame. Returns (success, frame).

        Skips corrupted frames with a warning log.
        """
        if self._cap is None:
            return False, None
        try:
            ret, frame = self._cap.read()
            if not ret:
                return False, None
            return True, frame
        except Exception as exc:
            logger.warning("Corrupted frame skipped: %s", exc)
            return False, None

    def release(self) -> None:
        """Release the OpenCV capture resource."""
        if self._cap is not None:
            self._cap.release()
            self._cap = None
