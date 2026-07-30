"""
Webcam to KVS Producer

Captures frames from your laptop webcam and streams them to
Amazon Kinesis Video Streams via ffmpeg + KVS PutMedia.

Usage:
    python webcam_producer.py --stream-name <KVS_STREAM_NAME> --region <AWS_REGION>

Prerequisites:
    pip install boto3 opencv-python
    brew install ffmpeg  (or equivalent)
"""

import argparse
import subprocess
import sys
import boto3
import time
import json
import http.client
import ssl
import platform
from urllib.parse import urlparse
from datetime import datetime, timezone
from botocore.auth import SigV4Auth
from botocore.awsrequest import AWSRequest
from threading import Thread


def get_data_endpoint(stream_name: str, region: str, api_name: str) -> str:
    client = boto3.client("kinesisvideo", region_name=region)
    response = client.get_data_endpoint(
        StreamName=stream_name,
        APIName=api_name,
    )
    return response["DataEndpoint"]


def get_hls_url(stream_name: str, region: str) -> str:
    """Get an HLS streaming session URL for playback verification."""
    endpoint = get_data_endpoint(stream_name, region, "GET_HLS_STREAMING_SESSION_URL")
    archived_client = boto3.client(
        "kinesis-video-archived-media",
        region_name=region,
        endpoint_url=endpoint,
    )
    response = archived_client.get_hls_streaming_session_url(
        StreamName=stream_name,
        PlaybackMode="LIVE",
        HLSFragmentSelector={"FragmentSelectorType": "SERVER_TIMESTAMP"},
        ContainerFormat="FRAGMENTED_MP4",
        DiscontinuityMode="NEVER",
        DisplayFragmentTimestamp="ALWAYS",
        Expires=3600,
    )
    return response["HLSStreamingSessionURL"]


def _validate_device_index(device: int) -> None:
    """Validate device index is a reasonable non-negative integer."""
    if not isinstance(device, int) or device < 0 or device > 255:
        raise ValueError(f"Invalid device index: {device}. Must be 0-255.")


def _validate_fps(fps: int) -> None:
    """Validate FPS is within a reasonable range."""
    if not isinstance(fps, int) or fps < 1 or fps > 120:
        raise ValueError(f"Invalid FPS: {fps}. Must be 1-120.")


def stream_webcam(stream_name: str, region: str, device: int = 0, fps: int = 15):
    """
    Stream webcam to KVS via ffmpeg direct capture → PutMedia.
    ffmpeg captures from the webcam device directly (no OpenCV in the loop).
    """
    # Validate inputs before constructing subprocess command
    _validate_device_index(device)
    _validate_fps(fps)

    print(f"Starting webcam producer...")
    print(f"Stream: {stream_name} | Region: {region} | Device: {device} | FPS: {fps}")
    print(f"Press Ctrl+C to stop\n")

    # Get KVS PutMedia endpoint
    put_media_endpoint = get_data_endpoint(stream_name, region, "PUT_MEDIA")
    put_media_url = f"{put_media_endpoint}/putMedia"
    print(f"KVS PutMedia endpoint: {put_media_endpoint}")

    # ffmpeg: capture directly from webcam, output MKV to stdout
    # On macOS, use avfoundation; on Linux, use v4l2
    if platform.system() == "Darwin":
        input_format = "avfoundation"
        input_device = f"{device}:none"
        capture_fps = 30  # avfoundation works best at 30fps on macOS
    else:
        input_format = "v4l2"
        input_device = f"/dev/video{device}"
        capture_fps = fps

    # Command is constructed from validated integer args (device, fps) and static strings.
    # No user-provided free-form text enters the command array.
    ffmpeg_cmd = [
        "ffmpeg",
        "-y",
        "-loglevel", "warning",
        "-f", input_format,
        "-framerate", str(capture_fps),
        "-video_size", "640x480",
        "-i", input_device,
        "-pix_fmt", "yuv420p",
        "-c:v", "libx264",
        "-preset", "veryfast",
        "-tune", "zerolatency",
        "-profile:v", "baseline",
        "-level", "3.0",
        "-b:v", "1024k",
        "-r", str(fps),               # output at target fps
        "-g", str(fps),
        "-keyint_min", str(fps),
        "-sc_threshold", "0",
        "-f", "matroska",
        "-cluster_time_limit", "1000",
        "-flush_packets", "1",
        "pipe:1",
    ]

    print(f"ffmpeg command: {' '.join(ffmpeg_cmd)}")

    ffmpeg_proc = subprocess.Popen(  # noqa: S603
        ffmpeg_cmd,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        shell=False,  # Explicitly disable shell execution
    )

    # Print ffmpeg stderr (warnings/errors)
    def monitor_ffmpeg_stderr():
        for line in ffmpeg_proc.stderr:
            msg = line.decode("utf-8", errors="replace").strip()
            if msg:
                print(f"  [ffmpeg] {msg}")

    stderr_thread = Thread(target=monitor_ffmpeg_stderr, daemon=True)
    stderr_thread.start()

    # Give ffmpeg a moment to open the webcam
    time.sleep(1.0)  # nosemgrep: arbitrary-sleep — wait for ffmpeg to open webcam

    if ffmpeg_proc.poll() is not None:
        print(f"ffmpeg failed to start (exit code {ffmpeg_proc.returncode})")
        sys.exit(1)

    print("ffmpeg capturing from webcam...")

    # Sign the PutMedia request with SigV4
    session = boto3.Session()
    credentials = session.get_credentials().get_frozen_credentials()

    now = datetime.now(timezone.utc)
    timestamp_str = now.strftime("%Y-%m-%dT%H:%M:%S.000Z")

    headers = {
        "x-amzn-stream-name": stream_name,
        "x-amzn-fragment-timecode-type": "RELATIVE",
        "x-amzn-producer-start-timestamp": timestamp_str,
        "Content-Type": "application/json",
        "Connection": "keep-alive",
        "Transfer-Encoding": "chunked",
    }

    aws_request = AWSRequest(method="POST", url=put_media_url, headers=headers, data=b"")
    SigV4Auth(credentials, "kinesisvideo", region).add_auth(aws_request)
    signed_headers = dict(aws_request.headers)
    signed_headers.pop("Content-Length", None)

    parsed = urlparse(put_media_url)
    conn = http.client.HTTPSConnection(parsed.hostname, context=ssl.create_default_context())
    conn.putrequest("POST", parsed.path)
    for k, v in signed_headers.items():
        conn.putheader(k, v)
    conn.putheader("Transfer-Encoding", "chunked")
    conn.endheaders()

    put_media_error = [None]
    bytes_sent = [0]

    def send_chunks_to_kvs():
        try:
            while True:
                chunk = ffmpeg_proc.stdout.read(16384)
                if not chunk:
                    break
                conn.send(f"{len(chunk):x}\r\n".encode())
                conn.send(chunk)
                conn.send(b"\r\n")
                bytes_sent[0] += len(chunk)
            conn.send(b"0\r\n\r\n")
        except Exception as e:
            put_media_error[0] = str(e)
            print(f"\nKVS send error: {e}")

    def read_kvs_acks():
        try:
            resp = conn.getresponse()
            print(f"  KVS response status: {resp.status}")
            if resp.status != 200:
                body = resp.read().decode("utf-8", errors="replace")
                put_media_error[0] = f"PutMedia returned {resp.status}: {body[:500]}"
                print(f"\nKVS error: {put_media_error[0]}")
                return
            while True:
                line = resp.readline()
                if not line:
                    break
                line = line.decode("utf-8", errors="replace").strip()
                if not line:
                    continue
                try:
                    ack = json.loads(line)
                    event_type = ack.get("EventType", "")
                    if event_type == "PERSISTED":
                        frag = ack.get("FragmentNumber", "?")
                        print(f"  Fragment persisted: {frag}")
                    elif event_type == "ERROR":
                        print(f"  KVS error: {ack}")
                except json.JSONDecodeError:
                    pass
        except Exception as e:
            if not put_media_error[0]:
                print(f"\nKVS ack read error: {e}")

    send_thread = Thread(target=send_chunks_to_kvs, daemon=True)
    send_thread.start()
    ack_thread = Thread(target=read_kvs_acks, daemon=True)
    ack_thread.start()

    # Just wait — ffmpeg handles everything
    try:
        start_time = time.time()
        while ffmpeg_proc.poll() is None:
            if put_media_error[0]:
                print(f"KVS error detected, stopping: {put_media_error[0]}")
                break
            elapsed = time.time() - start_time
            mb_sent = bytes_sent[0] / (1024 * 1024)
            print(f"\r  Streaming... {elapsed:.0f}s | {mb_sent:.1f} MB sent", end="", flush=True)
            time.sleep(2)  # nosemgrep: arbitrary-sleep — reconnection backoff
    except KeyboardInterrupt:
        print("\nStopping...")
    finally:
        ffmpeg_proc.terminate()
        try:
            ffmpeg_proc.wait(timeout=3)
        except subprocess.TimeoutExpired:
            ffmpeg_proc.kill()
            ffmpeg_proc.wait()
        print(f"\nDone.")


def main():
    parser = argparse.ArgumentParser(description="Stream webcam to Amazon Kinesis Video Streams")
    parser.add_argument("--stream-name", required=True, help="KVS stream name")
    parser.add_argument("--region", default="us-east-1", help="AWS region (default: us-east-1)")
    parser.add_argument("--device", type=int, default=0, help="Webcam device index (default: 0)")
    parser.add_argument("--fps", type=int, default=15, help="Target FPS (default: 15)")
    parser.add_argument("--hls-url", action="store_true", help="Print HLS URL and exit")
    args = parser.parse_args()

    if args.hls_url:
        url = get_hls_url(args.stream_name, args.region)
        print(f"HLS URL:\n{url}")
        return

    stream_webcam(args.stream_name, args.region, args.device, args.fps)


if __name__ == "__main__":
    main()
