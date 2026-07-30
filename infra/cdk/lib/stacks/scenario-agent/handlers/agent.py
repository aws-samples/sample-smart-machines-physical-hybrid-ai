"""
Scenario Agent for Smart Machines Demo.
Dynamically modifies machine telemetry by writing override rules to S3.
The simulator's process-line Lambda reads these overrides on each tick.

Override format (overrides.json):
{
  "overrides": [
    {
      "id": "abc123",
      "machines": ["Excavator-001", "Excavator-002"],
      "property": "engine.temperature",
      "mode": "ramp",          # ramp | set | restore
      "target": 105.0,
      "startValue": null,      # null = use current JSONL value
      "durationSeconds": 120,
      "startedAt": 1719000000,
      "description": "Engine overheat scenario"
    }
  ]
}
"""

import os
import json
import time
import uuid
import logging
import boto3
from strands import Agent, tool

logger = logging.getLogger()
logger.setLevel(logging.INFO)

REGION = os.environ.get("AWS_REGION", "us-east-1")
SIMULATOR_BUCKET = os.environ.get("SIMULATOR_BUCKET", "")
EV_SIMULATOR_BUCKET = os.environ.get("EV_SIMULATOR_BUCKET", "")
USER_OVERRIDES_TABLE = os.environ.get("USER_OVERRIDES_TABLE", "")
ALIAS_PREFIX = os.environ.get("ALIAS_PREFIX", "v3")
MODEL_ID = os.environ.get("MODEL_ID", "anthropic.claude-3-haiku-20240307-v1:0")
OVERRIDES_KEY = "overrides.json"
THRESHOLDS_KEY = "alert-thresholds.json"

DEFAULT_THRESHOLDS = [
    {"field": ["engine", "temperature"], "label": "Engine Temperature", "unit": "°C", "warnAbove": 95, "critAbove": 105},
    {"field": ["engine", "rpm"], "label": "Engine RPM", "unit": "rpm", "warnAbove": 2400, "critAbove": 2800},
    {"field": ["engineOil", "temperature"], "label": "Oil Temperature", "unit": "°C", "warnAbove": 120, "critAbove": 135},
    {"field": ["engineOil", "pressure"], "label": "Oil Pressure", "unit": "PSI", "warnBelow": 22, "critBelow": 15},
    {"field": ["coolant", "temperature"], "label": "Coolant Temperature", "unit": "°C", "warnAbove": 95, "critAbove": 105},
    {"field": ["coolant", "level"], "label": "Coolant Level", "unit": "%", "warnBelow": 30, "critBelow": 15},
    {"field": ["fuel", "level"], "label": "Fuel Level", "unit": "%", "warnBelow": 15, "critBelow": 5},
    {"field": ["hydraulic", "systemPressure"], "label": "Hydraulic Pressure", "unit": "PSI", "warnBelow": 1800, "critBelow": 1200},
    {"field": ["hydraulicFluid", "temperature"], "label": "Hydraulic Fluid Temp", "unit": "°C", "warnAbove": 80, "critAbove": 95},
    {"field": ["hydraulicFluid", "level"], "label": "Hydraulic Fluid Level", "unit": "%", "warnBelow": 30, "critBelow": 15},
]

s3 = boto3.client("s3", region_name=REGION)
sitewise = boto3.client("iotsitewise", region_name=REGION)
ddb = boto3.client("dynamodb", region_name=REGION)
apigw = None
_connection_id = None
_current_user_id = None


def _notify(message: str):
    """Send a progress step to the frontend."""
    if _connection_id and apigw:
        try:
            apigw.post_to_connection(
                ConnectionId=_connection_id,
                Data=json.dumps({"type": "scenario_step", "data": {"message": message}}).encode(),
            )
        except Exception:
            pass

# Property path mapping: friendly name → SiteWise alias suffix + JSONL field
PROPERTY_MAP = {
    "engine.temperature":       {"alias": "Engine/Temperature",              "jsonl": "engine.temperature"},
    "engine.rpm":               {"alias": "Engine/RPM",                      "jsonl": "engine.rpm"},
    "engine.alarm":             {"alias": "Engine/HighTemperatureAlarm",     "jsonl": "engine.highTemperatureAlarm", "type": "bool"},
    "oil.temperature":          {"alias": "Engine/Oil/Temperature",          "jsonl": "engineOil.temperature"},
    "oil.pressure":             {"alias": "Engine/Oil/Pressure",             "jsonl": "engineOil.pressure"},
    "oil.level":                {"alias": "Engine/Oil/Level",                "jsonl": "engineOil.level"},
    "coolant.temperature":      {"alias": "Engine/Coolant/Temperature",      "jsonl": "coolant.temperature"},
    "coolant.level":            {"alias": "Engine/Coolant/Level",            "jsonl": "coolant.level"},
    "coolant.alarm":            {"alias": "Engine/Coolant/HighTemperatureAlarm", "jsonl": "coolant.highTemperatureAlarm", "type": "bool"},
    "coolant.lowLevelAlarm":    {"alias": "Engine/Coolant/LowLevelAlarm",   "jsonl": "coolant.lowLevelAlarm", "type": "bool"},
    "fuel.level":               {"alias": "Engine/Fuel/Level",               "jsonl": "fuel.level"},
    "fuel.consumptionRate":     {"alias": "Engine/Fuel/ConsumptionRate",     "jsonl": "fuel.consumptionRate"},
    "hydraulic.systemPressure": {"alias": "Hydraulic/SystemPressure",        "jsonl": "hydraulic.systemPressure"},
    "pump.pressure":            {"alias": "Hydraulic/Pump/Pressure",         "jsonl": "hydraulicPump.pressure"},
    "pump.rpm":                 {"alias": "Hydraulic/Pump/RPM",              "jsonl": "hydraulicPump.rpm"},
    "fluid.temperature":        {"alias": "Hydraulic/Fluid/Temperature",     "jsonl": "hydraulicFluid.temperature"},
    "fluid.level":              {"alias": "Hydraulic/Fluid/Level",           "jsonl": "hydraulicFluid.level"},
    # EV properties
    "battery.soc":              {"alias": "Battery/SOC",                     "jsonl": "battery.soc"},
    "battery.voltage":          {"alias": "Battery/Voltage",                 "jsonl": "battery.voltage"},
    "battery.temperature":      {"alias": "Battery/Temperature",             "jsonl": "battery.temperature"},
    "battery.health":           {"alias": "Battery/Health",                  "jsonl": "battery.health"},
    "frontMotor.rpm":           {"alias": "FrontMotor/RPM",                  "jsonl": "frontMotor.rpm"},
    "frontMotor.torque":        {"alias": "FrontMotor/Torque",               "jsonl": "frontMotor.torque"},
    "frontMotor.temperature":   {"alias": "FrontMotor/Temperature",          "jsonl": "frontMotor.temperature"},
    "frontMotor.power":         {"alias": "FrontMotor/Power",                "jsonl": "frontMotor.power"},
    "rearMotors.rpm":           {"alias": "RearMotors/RPM",                  "jsonl": "rearMotors.rpm"},
    "rearMotors.torque":        {"alias": "RearMotors/Torque",               "jsonl": "rearMotors.torque"},
    "rearMotors.temperature":   {"alias": "RearMotors/Temperature",          "jsonl": "rearMotors.temperature"},
    "rearMotors.power":         {"alias": "RearMotors/Power",                "jsonl": "rearMotors.power"},
    "inverter.temperature":     {"alias": "Inverter/Temperature",            "jsonl": "inverter.temperature"},
    "inverter.efficiency":      {"alias": "Inverter/Efficiency",             "jsonl": "inverter.efficiency"},
    "brakes.pressure":          {"alias": "Brakes/Pressure",                 "jsonl": "brakes.pressure"},
}


def _get_bucket_for_machines(machines):
    """Determine which bucket to write overrides to based on machine names."""
    if any(m.startswith("EV-") for m in machines):
        return EV_SIMULATOR_BUCKET
    return SIMULATOR_BUCKET


def _read_overrides(bucket=None):
    bucket = bucket or SIMULATOR_BUCKET
    try:
        res = s3.get_object(Bucket=bucket, Key=OVERRIDES_KEY)
        return json.loads(res["Body"].read())
    except s3.exceptions.NoSuchKey:
        return {"overrides": []}
    except Exception:
        return {"overrides": []}


def _write_overrides(data, bucket=None):
    bucket = bucket or SIMULATOR_BUCKET
    s3.put_object(
        Bucket=bucket,
        Key=OVERRIDES_KEY,
        Body=json.dumps(data, indent=2),
        ContentType="application/json",
    )


# ── Tools ─────────────────────────────────────────────────────────────

@tool
def apply_scenario(machines: list, property_name: str, target_value: float, duration_seconds: int, description: str) -> str:
    """Apply a telemetry override scenario to one or more machines.

    This modifies the live telemetry data that the simulator writes to SiteWise.
    The override ramps the property from its current value to the target over the specified duration.

    IMPORTANT: To target all excavators, pass ["Excavator-001" through "Excavator-020"] — all 20 names.
    To target all EVs, pass ["EV-001" through "EV-100"].
    You can use shorthand like "all 20 excavators" by generating the full list programmatically.
    ALWAYS include ALL machines the user requested in a SINGLE call. Never split into multiple calls.

    Available properties:
    - engine.temperature (normal: 80-84°C, warning: >90°C, critical: >95°C)
    - engine.rpm (normal: 1000-1550)
    - engine.alarm (true/false — triggers critical status)
    - oil.temperature (normal: 88-98°C)
    - oil.pressure (normal: 43-60 psi)
    - oil.level (normal: 85%)
    - coolant.temperature (normal: 79-84°C)
    - coolant.level (normal: 78-82%)
    - coolant.alarm (true/false — triggers critical status)
    - coolant.lowLevelAlarm (true/false)
    - fuel.level (normal: 20-86%)
    - fuel.consumptionRate (normal: 9-10)
    - hydraulic.systemPressure (normal: 290-2940 psi)
    - pump.pressure (normal: 289-2850 psi)
    - fluid.temperature (normal: 52-74°C)
    - fluid.level (normal: 85%)

    Args:
        machines: List of machine names, e.g. ["Excavator-001", "Excavator-002", ..., "Excavator-020"] for all 20. MUST include every machine the user wants.
        property_name: Property to override, e.g. "engine.temperature"
        target_value: Target value to ramp to
        duration_seconds: How long the ramp takes in seconds (0 = instant)
        description: Human-readable description of the scenario
    """
    _notify(f"Applying override: {property_name} on {len(machines)} machine(s)")

    if property_name not in PROPERTY_MAP:
        return f"Unknown property '{property_name}'. Available: {', '.join(sorted(PROPERTY_MAP.keys()))}"

    # Write per-user overrides to DynamoDB (user isolation)
    if USER_OVERRIDES_TABLE and _current_user_id:
        alias_path = PROPERTY_MAP[property_name]["alias"]
        ttl = int(time.time()) + max(duration_seconds + 3600, 7200)  # expire after duration + 1h buffer
        _notify(f"Writing {len(machines)} user overrides to DynamoDB")
        # Batch write in groups of 25
        items = []
        for m in machines:
            items.append({
                "PutRequest": {
                    "Item": {
                        "userId": {"S": _current_user_id},
                        "machineProperty": {"S": f"{m}#{alias_path}"},
                        "value": {"N": str(target_value)},
                        "property": {"S": property_name},
                        "mode": {"S": "set" if duration_seconds == 0 else "ramp"},
                        "target": {"N": str(target_value)},
                        "durationSeconds": {"N": str(duration_seconds)},
                        "startedAt": {"N": str(int(time.time()))},
                        "ttl": {"N": str(ttl)},
                    }
                }
            })
        for i in range(0, len(items), 25):
            ddb.batch_write_item(RequestItems={USER_OVERRIDES_TABLE: items[i:i+25]})

        return f"Scenario applied (user-isolated): {description}\n- Machines: {', '.join(machines[:5])}{'...' if len(machines) > 5 else ''}\n- Property: {property_name} → {target_value} over {duration_seconds}s"

    # Fallback: write to global S3 if no user context
    bucket = _get_bucket_for_machines(machines)
    data = _read_overrides(bucket)
    override = {
        "id": str(uuid.uuid4())[:8],
        "machines": machines,
        "property": property_name,
        "mode": "set" if duration_seconds == 0 else "ramp",
        "target": target_value,
        "startValue": None,
        "durationSeconds": duration_seconds,
        "startedAt": int(time.time()),
        "description": description,
    }
    data["overrides"].append(override)
    _notify(f"Writing overrides to S3 ({len(data['overrides'])} active)")
    _write_overrides(data, bucket)

    return f"Scenario applied: {description}\n- Machines: {', '.join(machines)}\n- Property: {property_name} → {target_value} over {duration_seconds}s\n- Override ID: {override['id']}"


@tool
def clear_scenarios(override_id: str = "") -> str:
    """Clear active scenario overrides. Pass an override ID to clear a specific one, or empty string to clear all.

    Args:
        override_id: Specific override ID to clear, or empty string to clear all overrides
    """
    if not override_id:
        _notify("Clearing all scenario overrides")
        # Clear per-user DynamoDB overrides
        if USER_OVERRIDES_TABLE and _current_user_id:
            try:
                res = ddb.query(
                    TableName=USER_OVERRIDES_TABLE,
                    KeyConditionExpression="userId = :uid",
                    ExpressionAttributeValues={":uid": {"S": _current_user_id}},
                    ProjectionExpression="userId, machineProperty",
                )
                items = res.get("Items", [])
                for i in range(0, len(items), 25):
                    batch = [{"DeleteRequest": {"Key": {"userId": item["userId"], "machineProperty": item["machineProperty"]}}} for item in items[i:i+25]]
                    ddb.batch_write_item(RequestItems={USER_OVERRIDES_TABLE: batch})
                _notify(f"Cleared {len(items)} user overrides from DynamoDB")
            except Exception as e:
                logger.error(f"Failed to clear DDB overrides: {e}")
        # Also clear global S3 overrides (backward compat)
        _write_overrides({"overrides": []}, SIMULATOR_BUCKET)
        _write_overrides({"overrides": []}, EV_SIMULATOR_BUCKET)
        return "All scenario overrides cleared. Machines will return to normal telemetry."

    data = _read_overrides()
    before = len(data["overrides"])
    data["overrides"] = [o for o in data["overrides"] if o["id"] != override_id]
    _notify(f"Removing override {override_id}")
    _write_overrides(data)
    removed = before - len(data["overrides"])
    return f"Removed {removed} override(s) with ID '{override_id}'. {len(data['overrides'])} override(s) remaining."


@tool
def list_active_scenarios() -> str:
    """List all currently active scenario overrides."""
    _notify("Reading active overrides")
    exc_data = _read_overrides(SIMULATOR_BUCKET)
    ev_data = _read_overrides(EV_SIMULATOR_BUCKET)
    all_overrides = exc_data.get("overrides", []) + ev_data.get("overrides", [])
    if not all_overrides:
        return "No active scenario overrides. All machines are running normal telemetry."

    lines = [f"Active overrides ({len(all_overrides)}):\n"]
    for o in all_overrides:
        elapsed = int(time.time()) - o["startedAt"]
        remaining = max(0, o["durationSeconds"] - elapsed)
        status = "complete" if remaining == 0 and o["mode"] == "ramp" else f"{remaining}s remaining"
        lines.append(f"  [{o['id']}] {o['description']}")
        lines.append(f"    Machines: {', '.join(o['machines'])}")
        lines.append(f"    {o['property']} → {o['target']} ({o['mode']}, {status})")
    return "\n".join(lines)


@tool
def list_alert_thresholds() -> str:
    """List the current alert thresholds that the simulator uses to generate alerts.

    Use this when the user asks about:
    - Current alert thresholds or alarm settings
    - What values trigger warnings or critical alerts
    - How sensitive the alerting system is
    """
    _notify("📋 Reading alert thresholds")
    try:
        res = s3.get_object(Bucket=SIMULATOR_BUCKET, Key=THRESHOLDS_KEY)
        data = json.loads(res["Body"].read())
        thresholds = data.get("thresholds", DEFAULT_THRESHOLDS)
    except Exception:
        thresholds = DEFAULT_THRESHOLDS

    lines = ["Alert Thresholds (simulator checks these when overrides are active):\n"]
    for t in thresholds:
        key = ".".join(t["field"])
        parts = []
        if t.get("warnAbove") is not None: parts.append(f"warn >{t['warnAbove']}{t['unit']}")
        if t.get("critAbove") is not None: parts.append(f"crit >{t['critAbove']}{t['unit']}")
        if t.get("warnBelow") is not None: parts.append(f"warn <{t['warnBelow']}{t['unit']}")
        if t.get("critBelow") is not None: parts.append(f"crit <{t['critBelow']}{t['unit']}")
        lines.append(f"  {t['label']} ({key}): {', '.join(parts)}")
    return "\n".join(lines)


@tool
def update_alert_threshold(metric_key: str, warn_value: float, critical_value: float, direction: str) -> str:
    """Update an alert threshold for a specific metric. The simulator will use the new threshold on the next tick.

    Args:
        metric_key: The metric field path, e.g. "engine.temperature", "fuel.level", "coolant.temperature"
        warn_value: The warning threshold value
        critical_value: The critical threshold value
        direction: Either "above" (alert when value exceeds threshold) or "below" (alert when value drops below threshold)
    """
    _notify(f"⚙️ Updating threshold for {metric_key}: warn={warn_value}, crit={critical_value} ({direction})")

    try:
        res = s3.get_object(Bucket=SIMULATOR_BUCKET, Key=THRESHOLDS_KEY)
        data = json.loads(res["Body"].read())
        thresholds = data.get("thresholds", list(DEFAULT_THRESHOLDS))
    except Exception:
        thresholds = list(DEFAULT_THRESHOLDS)

    field = metric_key.split(".")
    found = False
    for t in thresholds:
        if t["field"] == field:
            if direction == "above":
                t["warnAbove"] = warn_value
                t["critAbove"] = critical_value
            else:
                t["warnBelow"] = warn_value
                t["critBelow"] = critical_value
            found = True
            break

    if not found:
        return f"Unknown metric '{metric_key}'. Use list_alert_thresholds to see available metrics."

    s3.put_object(Bucket=SIMULATOR_BUCKET, Key=THRESHOLDS_KEY, Body=json.dumps({"thresholds": thresholds}, indent=2), ContentType="application/json")
    return f"Threshold updated: {metric_key} — warn {direction} {warn_value}, critical {direction} {critical_value}. Takes effect on next simulator tick."


@tool
def reset_alert_thresholds() -> str:
    """Reset all alert thresholds back to their default values."""
    _notify("🔄 Resetting alert thresholds to defaults")
    try:
        s3.delete_object(Bucket=SIMULATOR_BUCKET, Key=THRESHOLDS_KEY)
    except Exception:
        pass
    return "Alert thresholds reset to defaults."

# ── Agent ─────────────────────────────────────────────────────────────

SYSTEM_PROMPT = """You are the Scenario Controller for an industrial equipment fleet simulation.

You modify live machine telemetry by applying override rules. Be direct, precise, and brief.

When the user describes a scenario:
1. Identify machines, properties, target values, and duration.
2. Apply overrides in a SINGLE tool call with ALL machines included. NEVER split machines across multiple calls.
3. Confirm what was applied in one or two sentences.

CRITICAL RULES:
- When the user says "all excavators" or "all 20 excavators", you MUST pass all 20 names in ONE call: ["Excavator-001", "Excavator-002", ..., "Excavator-020"]
- When the user says "all EVs" or "all 100 EVs", pass all 100 names in ONE call: ["EV-001", ..., "EV-100"]
- NEVER split into multiple tool calls for the same property. One call, all machines.

Do not explain how the system works. Do not ask unnecessary follow-up questions. Do not use exclamation marks.

Key thresholds for Excavators:
- Engine temperature: >95C warning, >105C critical (alarm triggers at 1.0)
- Coolant: high temp alarm or low level alarm = critical

Alert threshold management:
- You can list, update, and reset alert thresholds using the threshold tools.
- Thresholds control when the simulator auto-generates alerts in the Alerts page.
- Example: "Make engine temperature alerts more sensitive" → lower the warnAbove/critAbove values.
- Example: "Disable fuel level alerts" → set warnBelow and critBelow to 0.
- Always confirm the change and mention it takes effect on the next simulator tick.

Key thresholds for EVs:
- battery.soc: <20% warning, <10% critical. To make EVs critical, set battery.soc to 5.
- battery.temperature: >45C warning, >55C critical
- frontMotor.temperature / rearMotors.temperature: >80C warning
- EVs have NO alarm booleans. Do NOT use battery.alarm or any .alarm property for EVs.
- Only use properties listed in the tool description.

Conventions:
- "Half the fleet" = Excavator-001 through Excavator-010
- EVs are named EV-001 through EV-100
- "Return to normal" or "reset" = call clear_scenarios
- For cascading failures, apply multiple overrides with staggered durations
- Boolean alarms use target 1.0 for true, 0.0 for false
- EV properties start with battery., frontMotor., rearMotors., inverter., brakes.

Always state which machines and properties were affected, the target value, and the duration."""

agent = Agent(
    model=MODEL_ID,
    system_prompt=SYSTEM_PROMPT,
    tools=[apply_scenario, clear_scenarios, list_active_scenarios, list_alert_thresholds, update_alert_threshold, reset_alert_thresholds],
)


# ── Lambda Handler ────────────────────────────────────────────────────

def handler(event, context):
    connection_id = event["requestContext"]["connectionId"]
    domain = event["requestContext"]["domainName"]
    stage = event["requestContext"]["stage"]

    global apigw, _connection_id, _current_user_id
    apigw = boto3.client("apigatewaymanagementapi", endpoint_url=f"https://{domain}/{stage}")
    _connection_id = connection_id
    _current_user_id = event["requestContext"].get("authorizer", {}).get("userId", "")

    body = json.loads(event.get("body", "{}"))
    payload = body.get("payload", {})
    query = payload.get("query") or payload.get("message", "")

    if not query:
        _send(connection_id, {"type": "scenario_error", "error": "query is required"})
        return {"statusCode": 400}

    try:
        _send(connection_id, {"type": "scenario_thinking", "data": {"message": "Building scenario..."}})

        result = agent(query)

        # Extract text from Strands result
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
            if not response_text and hasattr(result, "__str__"):
                s = str(result)
                if s and not s.startswith("{") and not s.startswith("Agent"):
                    response_text = s
        except Exception:
            pass

        if not response_text:
            response_text = "Done."

        _send(connection_id, {
            "type": "scenario_response",
            "data": {"answer": response_text, "query": query},
        })
        return {"statusCode": 200}

    except Exception as e:
        logger.error(f"Scenario agent error: {e}", exc_info=True)
        _send(connection_id, {"type": "scenario_error", "error": str(e)})
        return {"statusCode": 500}


def _send(connection_id, data):
    try:
        apigw.post_to_connection(ConnectionId=connection_id, Data=json.dumps(data).encode())
    except Exception as e:
        logger.error(f"Failed to send to {connection_id}: {e}")
