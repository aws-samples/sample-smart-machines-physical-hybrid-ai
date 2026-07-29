from __future__ import annotations
"""Composites sampled frames into a rows x columns image grid."""

import logging

import cv2
import numpy as np

logger = logging.getLogger(__name__)


class GridAssembler:
    """Composites sampled frames into a rows x columns image grid."""

    def __init__(self, rows: int = 2, cols: int = 3, cell_width: int = 320, cell_height: int = 240):
        """
        Args:
            rows: Number of rows in the grid.
            cols: Number of columns in the grid.
            cell_width: Width to resize each frame cell.
            cell_height: Height to resize each frame cell.
        """
        self._rows = rows
        self._cols = cols
        self._cell_width = cell_width
        self._cell_height = cell_height
        self._frames: list[np.ndarray] = []
        self._capacity = rows * cols

    def add_frame(self, frame: np.ndarray) -> bytes | None:
        """Add a frame to the grid. Returns JPEG bytes if grid is full, else None."""
        resized = cv2.resize(frame, (self._cell_width, self._cell_height))
        self._frames.append(resized)
        logger.info("Frame added to grid (%d/%d)", len(self._frames), self._capacity)

        if len(self._frames) >= self._capacity:
            result = self._encode_grid()
            self.reset()
            return result

        return None

    def finalize(self) -> bytes | None:
        """Finalize a partial grid (fill remaining cells with black). Returns JPEG bytes
        if at least one frame exists, else None."""
        if not self._frames:
            return None

        logger.info("Finalizing partial grid (%d/%d frames)", len(self._frames), self._capacity)
        result = self._encode_grid()
        self.reset()
        return result

    def reset(self) -> None:
        """Clear the frame buffer for a new grid."""
        self._frames.clear()

    @property
    def frame_count(self) -> int:
        """Number of frames currently in the buffer."""
        return len(self._frames)

    def _encode_grid(self) -> bytes:
        """Build the grid canvas, place frames, encode as JPEG."""
        canvas = np.zeros(
            (self._rows * self._cell_height, self._cols * self._cell_width, 3),
            dtype=np.uint8,
        )

        for idx, frame in enumerate(self._frames):
            row = idx // self._cols
            col = idx % self._cols
            y = row * self._cell_height
            x = col * self._cell_width
            canvas[y : y + self._cell_height, x : x + self._cell_width] = frame

        success, buf = cv2.imencode(".jpg", canvas)
        if not success:
            raise RuntimeError("Failed to encode grid as JPEG")

        logger.info("Grid encoded as JPEG (%d bytes)", len(buf))
        return buf.tobytes()
