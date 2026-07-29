"""Unit tests for GridAssembler."""

import cv2
import numpy as np
import pytest

from kvs_consumer.grid_assembler import GridAssembler


class TestGridAssembler:
    """Unit tests for GridAssembler."""

    def test_add_frame_returns_none_when_not_full(self):
        ga = GridAssembler(rows=2, cols=2)
        frame = np.random.randint(0, 255, (100, 100, 3), dtype=np.uint8)
        assert ga.add_frame(frame) is None
        assert ga.frame_count == 1

    def test_add_frame_returns_jpeg_when_full(self):
        ga = GridAssembler(rows=1, cols=2, cell_width=64, cell_height=48)
        frame = np.random.randint(0, 255, (100, 100, 3), dtype=np.uint8)
        assert ga.add_frame(frame) is None
        result = ga.add_frame(frame)
        assert result is not None
        # Verify JPEG magic bytes
        assert result[:2] == b"\xff\xd8"

    def test_add_frame_resets_after_full(self):
        ga = GridAssembler(rows=1, cols=1, cell_width=32, cell_height=32)
        frame = np.random.randint(0, 255, (50, 50, 3), dtype=np.uint8)
        ga.add_frame(frame)
        assert ga.frame_count == 0  # auto-reset after full

    def test_finalize_returns_none_when_empty(self):
        ga = GridAssembler()
        assert ga.finalize() is None

    def test_finalize_returns_jpeg_with_partial_grid(self):
        ga = GridAssembler(rows=2, cols=3, cell_width=64, cell_height=48)
        frame = np.random.randint(0, 255, (80, 120, 3), dtype=np.uint8)
        ga.add_frame(frame)
        result = ga.finalize()
        assert result is not None
        assert result[:2] == b"\xff\xd8"

    def test_finalize_resets_buffer(self):
        ga = GridAssembler(rows=2, cols=2)
        frame = np.random.randint(0, 255, (50, 50, 3), dtype=np.uint8)
        ga.add_frame(frame)
        ga.finalize()
        assert ga.frame_count == 0

    def test_grid_dimensions_correct(self):
        rows, cols, cw, ch = 2, 3, 64, 48
        ga = GridAssembler(rows=rows, cols=cols, cell_width=cw, cell_height=ch)
        frame = np.random.randint(0, 255, (100, 150, 3), dtype=np.uint8)
        for _ in range(rows * cols - 1):
            ga.add_frame(frame)
        jpeg_bytes = ga.add_frame(frame)
        # Decode and check dimensions
        arr = np.frombuffer(jpeg_bytes, dtype=np.uint8)
        img = cv2.imdecode(arr, cv2.IMREAD_COLOR)
        assert img.shape[0] == rows * ch
        assert img.shape[1] == cols * cw

    def test_partial_grid_dimensions_correct(self):
        rows, cols, cw, ch = 2, 2, 32, 32
        ga = GridAssembler(rows=rows, cols=cols, cell_width=cw, cell_height=ch)
        frame = np.random.randint(0, 255, (50, 50, 3), dtype=np.uint8)
        ga.add_frame(frame)
        jpeg_bytes = ga.finalize()
        arr = np.frombuffer(jpeg_bytes, dtype=np.uint8)
        img = cv2.imdecode(arr, cv2.IMREAD_COLOR)
        assert img.shape[0] == rows * ch
        assert img.shape[1] == cols * cw

    def test_reset_clears_buffer(self):
        ga = GridAssembler()
        frame = np.random.randint(0, 255, (50, 50, 3), dtype=np.uint8)
        ga.add_frame(frame)
        ga.add_frame(frame)
        assert ga.frame_count == 2
        ga.reset()
        assert ga.frame_count == 0

    def test_frame_count_property(self):
        ga = GridAssembler(rows=2, cols=2)
        frame = np.random.randint(0, 255, (50, 50, 3), dtype=np.uint8)
        assert ga.frame_count == 0
        ga.add_frame(frame)
        assert ga.frame_count == 1
        ga.add_frame(frame)
        assert ga.frame_count == 2
