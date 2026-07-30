from __future__ import annotations
"""KVS Consumer Pipeline — CLI entry point and main processing loop."""

import argparse
import logging
import signal
import time
import traceback
from datetime import datetime, timezone

from .frame_sampler import FrameSampler
from .grid_assembler import GridAssembler
from .hls_reader import HLSReader
from .lambda_invoker import LambdaInvoker
from .motion_detector import MotionDetector
from .rules_loader import RulesLoader
from .s3_uploader import S3Uploader

logging.basicConfig(
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
    datefmt="%Y-%m-%dT%H:%M:%S%z",
    level=logging.INFO,
)
logger = logging.getLogger(__name__)

_shutdown = False


def _signal_handler(signum, _frame):
    global _shutdown
    logger.info("Received signal %s, shutting down gracefully…", signum)
    _shutdown = True


def parse_args() -> argparse.Namespace:
    """Parse CLI arguments for the KVS consumer pipeline."""
    parser = argparse.ArgumentParser(description="KVS Consumer Pipeline")
    parser.add_argument("--stream-name", required=True, help="KVS stream name")
    parser.add_argument("--region", default="us-east-1", help="AWS region")
    parser.add_argument("--mode", default="motion", choices=["motion", "continuous"],
                        help="Sampling mode")
    parser.add_argument("--motion-threshold", type=float, default=5.0,
                        help="Motion detection threshold")
    parser.add_argument("--sampling-interval", type=float, default=1.0,
                        help="Seconds between sampled frames")
    parser.add_argument("--grid-size", default="2x3",
                        help="Grid layout as RxC (e.g. 2x3)")
    parser.add_argument("--bucket-name", required=True, help="S3 bucket name")
    parser.add_argument("--lambda-function-name", required=True,
                        help="Lambda function name")
    parser.add_argument("--max-retries", type=int, default=5,
                        help="Max HLS connection retries")
    parser.add_argument("--cooldown", type=float, default=10.0,
                        help="Cooldown period in seconds (motion mode)")
    parser.add_argument("--heartbeat-interval", type=float, default=60.0,
                        help="Heartbeat log interval in seconds")
    return parser.parse_args()


def _parse_grid_size(grid_str: str) -> tuple[int, int]:
    """Parse 'RxC' string into (rows, cols)."""
    rows_s, cols_s = grid_str.lower().split("x")
    return int(rows_s), int(cols_s)


def _finalize_and_upload(grid: GridAssembler, uploader: S3Uploader,
                         invoker: LambdaInvoker,
                         rules_loader: RulesLoader) -> bool:
    """Finalize partial grid, upload, and invoke Lambda. Returns True if a grid was sent."""
    jpeg = grid.finalize()
    if jpeg is None:
        return False
    ts = datetime.now(timezone.utc).strftime("%Y%m%d-%H%M%S")
    try:
        s3_key = uploader.upload(jpeg, ts)
        rules = rules_loader.load_rules()
        instructions = rules_loader.format_monitoring_instructions(rules)
        invoker.invoke(s3_key, monitoring_instructions=instructions)
    except Exception as exc:
        logger.error("Upload/invoke failed: %s", exc)
    return True


def main() -> None:
    """Main pipeline loop."""
    global _shutdown
    args = parse_args()

    rows, cols = _parse_grid_size(args.grid_size)

    logger.info("Starting KVS Consumer Pipeline")
    logger.info("  stream-name        : %s", args.stream_name)
    logger.info("  region             : %s", args.region)
    logger.info("  mode               : %s", args.mode)
    logger.info("  motion-threshold   : %.1f", args.motion_threshold)
    logger.info("  sampling-interval  : %.1fs", args.sampling_interval)
    logger.info("  grid-size          : %dx%d", rows, cols)
    logger.info("  bucket-name        : %s", args.bucket_name)
    logger.info("  lambda-function    : %s", args.lambda_function_name)
    logger.info("  max-retries        : %d", args.max_retries)
    logger.info("  cooldown           : %.1fs", args.cooldown)
    logger.info("  heartbeat-interval : %.1fs", args.heartbeat_interval)

    signal.signal(signal.SIGINT, _signal_handler)
    signal.signal(signal.SIGTERM, _signal_handler)

    reader = HLSReader(args.stream_name, args.region, args.max_retries)
    sampler = FrameSampler(args.sampling_interval)
    grid = GridAssembler(rows, cols)
    uploader = S3Uploader(args.bucket_name, args.region)
    invoker = LambdaInvoker(args.lambda_function_name, args.region)
    rules_loader = RulesLoader(args.bucket_name, "alert-rules/rules.json", args.region)

    detector: MotionDetector | None = None
    if args.mode == "motion":
        detector = MotionDetector(args.motion_threshold, args.cooldown)

    reader.connect()

    grids_processed = 0
    last_heartbeat = time.time()
    was_motion = False

    try:
        while not _shutdown:
            # Heartbeat
            now = time.time()
            if (now - last_heartbeat) >= args.heartbeat_interval:
                logger.info("Heartbeat — pipeline active, grids processed: %d", grids_processed)
                last_heartbeat = now

            try:
                ok, frame = reader.read_frame()
                if not ok or frame is None:
                    time.sleep(0.01)  # nosemgrep: arbitrary-sleep — polling loop throttle
                    continue

                if args.mode == "motion" and detector is not None:
                    is_motion, score = detector.detect(frame)

                    # Check idle → finalize partial grid
                    if detector.is_idle() and grid.frame_count > 0:
                        logger.info("Motion idle — finalizing partial grid")
                        _finalize_and_upload(grid, uploader, invoker, rules_loader)
                        grids_processed += 1
                        was_motion = False
                        continue

                    if not is_motion:
                        continue

                    is_first = not was_motion
                    was_motion = True

                    if not sampler.should_sample(is_first_motion=is_first):
                        continue
                else:
                    # Continuous mode
                    if not sampler.should_sample(is_first_motion=False):
                        continue

                annotated = sampler.annotate(frame)
                jpeg = grid.add_frame(annotated)

                if jpeg is not None:
                    ts = datetime.now(timezone.utc).strftime("%Y%m%d-%H%M%S")
                    try:
                        s3_key = uploader.upload(jpeg, ts)
                        rules = rules_loader.load_rules()
                        instructions = rules_loader.format_monitoring_instructions(rules)
                        invoker.invoke(s3_key, monitoring_instructions=instructions)
                        grids_processed += 1
                    except Exception as exc:
                        logger.error("Upload/invoke failed: %s", exc)

            except Exception:
                logger.error("Pipeline error:\n%s", traceback.format_exc())
                continue

    finally:
        logger.info("Shutting down — finalizing in-progress grid…")
        if grid.frame_count > 0:
            _finalize_and_upload(grid, uploader, invoker, rules_loader)
            grids_processed += 1
        reader.release()
        logger.info("Consumer stopped. Total grids processed: %d", grids_processed)


if __name__ == "__main__":
    main()
