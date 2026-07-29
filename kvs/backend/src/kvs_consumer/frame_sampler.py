"""Frame sampling at a configured interval with UTC timestamp annotation."""

import logging
import time
from datetime import datetime, timezone

import cv2
import numpy as np

logger = logging.getLogger(__name__)


class FrameSampler:
    """Samples frames at a configured interval. In 'motion' mode, samples only during
    active motion. In 'continuous' mode, samples unconditionally at the interval."""

    def __init__(self, interval_seconds: float = 1.0):
        """
        Args:
            interval_seconds: Minimum seconds between sampled frames. Default 1.0.
        """
        self._interval_seconds = interval_seconds
        self._last_sample_time: float = 0.0

    def should_sample(self, is_first_motion: bool) -> bool:
        """Returns True if enough time has elapsed since last sample,
        or if this is the first motion frame after idle."""
        now = time.time()

        if is_first_motion:
            self._last_sample_time = now
            logger.info("First motion frame sampled")
            return True

        if (now - self._last_sample_time) >= self._interval_seconds:
            self._last_sample_time = now
            logger.info("Frame sampled (interval=%.1fs)", self._interval_seconds)
            return True

        return False

    def annotate(self, frame: np.ndarray) -> np.ndarray:
        """Overlay UTC timestamp text on the frame. Returns annotated copy."""
        annotated = frame.copy()
        timestamp = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")

        position = (10, 30)
        font = cv2.FONT_HERSHEY_SIMPLEX
        scale = 0.7
        thickness = 2

        # Black outline for visibility
        cv2.putText(annotated, timestamp, position, font, scale, (0, 0, 0), thickness + 2)
        # White text
        cv2.putText(annotated, timestamp, position, font, scale, (255, 255, 255), thickness)

        return annotated
