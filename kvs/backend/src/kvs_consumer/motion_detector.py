from __future__ import annotations
"""Motion detection between consecutive frames using pixel differencing."""

import logging
import time

import cv2
import numpy as np

logger = logging.getLogger(__name__)


class MotionDetector:
    """Detects motion between consecutive frames using pixel differencing.
    Only instantiated when Sampling_Mode is 'motion'."""

    def __init__(self, threshold: float, cooldown_seconds: float):
        """
        Args:
            threshold: Minimum motion score to classify as motion.
            cooldown_seconds: Seconds of sub-threshold scores before declaring idle.
        """
        self._threshold = threshold
        self._cooldown_seconds = cooldown_seconds
        self._previous_frame: np.ndarray | None = None
        self._last_motion_time: float = 0.0
        self._is_active: bool = False

    def detect(self, frame: np.ndarray) -> tuple[bool, float]:
        """Process a frame and return (is_motion, score).
        Converts to grayscale, applies Gaussian blur, computes absdiff."""
        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        blurred = cv2.GaussianBlur(gray, (21, 21), 0)

        if self._previous_frame is None:
            self._previous_frame = blurred
            return (False, 0.0)

        diff = cv2.absdiff(self._previous_frame, blurred)
        score = float(np.mean(diff))
        self._previous_frame = blurred

        is_motion = score > self._threshold
        if is_motion:
            self._last_motion_time = time.time()
            self._is_active = True
            logger.info("Motion detected (score=%.2f)", score)

        return (is_motion, score)

    def is_idle(self) -> bool:
        """True if motion has been below threshold for cooldown_seconds."""
        if not self._is_active:
            return True
        if self._last_motion_time == 0.0:
            return True
        return (time.time() - self._last_motion_time) >= self._cooldown_seconds

    def reset(self) -> None:
        """Reset internal state (previous frame, timers)."""
        self._previous_frame = None
        self._last_motion_time = 0.0
        self._is_active = False
