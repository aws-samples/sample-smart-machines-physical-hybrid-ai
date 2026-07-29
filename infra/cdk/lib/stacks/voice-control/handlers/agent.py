"""
Voice Control Agent for ESP32 Excavator.

Receives text (transcribed by browser SpeechRecognition) → Strands agent
interprets intent → publishes MQTT command to motor/cmd.
"""

import os
import json
import logging
import time
import boto3
from strands import Agent, tool

logger = logging.getLogger()
logger.setLevel(logging.INFO)

REGION = os.environ.get("AWS_REGION", "us-east-1")
IOT_ENDPOINT = os.environ.get("IOT_ENDPOINT", "")
TWIN_TABLE = os.environ.get("TWIN_TABLE", "")
EXCAVATOR_ID = "excavator-1"

iot_data = boto3.client("iot-data", region_name=REGION, endpoint_url=f"https://{IOT_ENDPOINT}")
ddb = boto3.resource("dynamodb", region_name=REGION)
apigw = None
_connection_id = None

COMMANDS = {
    "forward": "f", "backward": "b", "back": "b",
    "left": "l", "right": "r",
    "rotate left": "rotl", "rotate right": "rotr",
    "arm up": "armu", "arm down": "armd",
    "stop": "s", "emergency": "s", "halt": "s",
}

DELTAS = {
    "f": {"dx": -50}, "b": {"dx": 50},
    "l": {"dyaw": -2}, "r": {"dyaw": 2},
    "rotl": {"dyaw": -2}, "rotr": {"dyaw": 2},
    "armu": {"dz": 3}, "armd": {"dz": -3},
}


def _notify(message: str):
    if _connection_id and apigw:
        try:
            apigw.post_to_connection(
                ConnectionId=_connection_id,
                Data=json.dumps({"type": "voice_step", "data": {"message": message}}).encode(),
            )
        except Exception:
            pass


def _publish_mqtt(command: str):
    try:
        iot_data.publish(topic="motor/cmd", payload=command.encode(), qos=0)
    except Exception as e:
        logger.error(f"MQTT publish failed: {e}")


def _update_twin(command: str):
    """Update DynamoDB twin state with movement delta."""
    delta = DELTAS.get(command)
    if not delta or not TWIN_TABLE:
        return
    try:
        table = ddb.Table(TWIN_TABLE)
        item = table.get_item(Key={"id": EXCAVATOR_ID}).get("Item", {"id": EXCAVATOR_ID, "x": 0, "y": 0, "z": 0, "yaw": 0})
        item["x"] = float(item.get("x", 0)) + delta.get("dx", 0)
        item["y"] = float(item.get("y", 0)) + delta.get("dy", 0)
        item["z"] = max(0, float(item.get("z", 0)) + delta.get("dz", 0))
        item["yaw"] = float(item.get("yaw", 0)) + delta.get("dyaw", 0)
        from decimal import Decimal
        item["x"] = Decimal(str(item["x"]))
        item["y"] = Decimal(str(item["y"]))
        item["z"] = Decimal(str(item["z"]))
        item["yaw"] = Decimal(str(item["yaw"]))
        item["updatedAt"] = time.strftime("%Y-%m-%dT%H:%M:%S.000Z", time.gmtime())
        table.put_item(Item=item)
    except Exception as e:
        logger.error(f"Twin update failed: {e}")


@tool
def control_excavator(action: str, duration_seconds: float = 0) -> str:
    """Control the physical ESP32 excavator by sending a movement command.

    Available actions:
    - "forward" — move tracks forward
    - "backward" — move tracks backward
    - "left" — turn left
    - "right" — turn right
    - "rotate left" — rotate cabin left
    - "rotate right" — rotate cabin right
    - "arm up" — raise the hydraulic arm
    - "arm down" — lower the hydraulic arm
    - "stop" — stop all motors

    If duration_seconds > 0, the command runs for that many seconds then stops automatically.

    Args:
        action: The movement action to perform
        duration_seconds: How long to run the command in seconds (0 = single pulse)
    """
    _notify(f"🎮 {action}" + (f" {duration_seconds}s" if duration_seconds > 0 else ""))
    action_lower = action.lower().strip()
    mqtt_cmd = COMMANDS.get(action_lower)
    if not mqtt_cmd:
        return f"Unknown action '{action}'. Available: {', '.join(COMMANDS.keys())}"

    if duration_seconds > 0:
        end_time = time.time() + min(duration_seconds, 30)  # cap at 30s
        while time.time() < end_time:
            _publish_mqtt(mqtt_cmd)
            _update_twin(mqtt_cmd)
            time.sleep(0.2)  # nosemgrep: arbitrary-sleep — DynamoDB write propagation delay
        _publish_mqtt("s")
        return f"Executed: {action} for {duration_seconds}s, then stopped."
    else:
        _publish_mqtt(mqtt_cmd)
        _update_twin(mqtt_cmd)
        return f"Sent: {action}"


@tool
def emergency_stop() -> str:
    """Immediately stop all motors. Use for any emergency or stop request."""
    _notify("🛑 STOP")
    _publish_mqtt("s")
    return "Emergency stop executed."


SYSTEM_PROMPT = """You are the voice controller for a physical ESP32 excavator.

Your ONLY job is to interpret voice commands and move the excavator. You must map the user's intent to one of these actions:
- forward / backward — move the tracks
- left / right — turn the excavator
- rotate left / rotate right — rotate the upper cabin
- arm up / arm down — raise or lower the hydraulic arm/boom
- stop — stop all motors

Rules:
1. ALWAYS interpret the user's intent charitably. If they say something close to a command (e.g. "go ahead", "move it forward", "avanza", "前に進め"), map it to the closest action.
2. If the user specifies a duration (e.g. "go forward for 3 seconds", "back 5 seconds"), set duration_seconds.
3. For stop/emergency/halt/pare/止まれ, use emergency_stop immediately.
4. If the user's speech is completely unrelated to excavator movement (e.g. "what's the weather"), respond with: "I can only control the excavator. Try: forward, backward, left, right, rotate, arm up, arm down, or stop."
5. Keep responses to 1 short sentence — they will be spoken aloud via TTS. RESPOND IN THE SAME LANGUAGE the user spoke.
6. You can chain commands (e.g. "go forward 3 seconds then turn left 2 seconds").
7. Understand commands in any language — English, Spanish, Japanese, German, French, etc.

Examples:
- "move forward for 5 seconds" → control_excavator(action="forward", duration_seconds=5)
- "raise the arm" → control_excavator(action="arm up", duration_seconds=0)
- "turn the cabin to the right for 2 seconds" → control_excavator(action="rotate right", duration_seconds=2)
- "go back a bit" → control_excavator(action="backward", duration_seconds=2)
- "前に3秒" → control_excavator(action="forward", duration_seconds=3)
- "stop everything" → emergency_stop()
"""

agent = Agent(
    model="anthropic.claude-3-haiku-20240307-v1:0",
    system_prompt=SYSTEM_PROMPT,
    tools=[control_excavator, emergency_stop],
)


def handler(event, context):
    connection_id = event["requestContext"]["connectionId"]
    domain = event["requestContext"]["domainName"]
    stage = event["requestContext"]["stage"]

    global apigw, _connection_id
    apigw = boto3.client("apigatewaymanagementapi", endpoint_url=f"https://{domain}/{stage}")
    _connection_id = connection_id

    body = json.loads(event.get("body", "{}"))
    text = body.get("payload", {}).get("text", "")

    if not text:
        send(connection_id, {"type": "voice_error", "data": {"error": "No text provided"}})
        return {"statusCode": 400}

    try:
        _notify("🤖 ...")
        result = agent(text)

        response_text = ""
        try:
            if hasattr(result, "message") and result.message:
                msg = result.message
                if isinstance(msg, dict):
                    for block in msg.get("content", []):
                        if isinstance(block, dict) and "text" in block:
                            response_text += block["text"]
                elif isinstance(msg, str):
                    response_text = msg
            if not response_text:
                response_text = str(result)
        except Exception:
            response_text = "Command executed."

        send(connection_id, {"type": "voice_response", "data": {"text": response_text}})
        return {"statusCode": 200}

    except Exception as e:
        logger.error(f"Voice control error: {type(e).__name__}: {e}")
        send(connection_id, {"type": "voice_error", "data": {"error": str(e)}})
        return {"statusCode": 500}


def send(connection_id, data):
    try:
        apigw.post_to_connection(ConnectionId=connection_id, Data=json.dumps(data).encode())
    except Exception as e:
        logger.error(f"Failed to send to {connection_id}: {e}")
