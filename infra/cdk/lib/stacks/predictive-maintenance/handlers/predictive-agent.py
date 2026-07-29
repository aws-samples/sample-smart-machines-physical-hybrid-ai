"""
Agentic Predictive Maintenance Monitor
Runs on a schedule, reads per-user telemetry, uses Strands agent to analyze trends
and generate predictive alerts per user.
"""

import os
import json
import time
import logging
import boto3
from strands import Agent, tool

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

REGION = os.environ.get("AWS_REGION", "us-east-1")
ALIAS_PREFIX = os.environ.get("ALIAS_PREFIX", "v3")
USER_OVERRIDES_TABLE = os.environ.get("USER_OVERRIDES_TABLE", "")
KNOWLEDGE_BASE_ID = os.environ.get("KNOWLEDGE_BASE_ID", "")
MODEL_ID = os.environ.get("MODEL_ID", "anthropic.claude-3-haiku-20240307-v1:0")

sitewise = boto3.client("iotsitewise", region_name=REGION)
ddb = boto3.client("dynamodb", region_name=REGION)
bedrock_agent = boto3.client("bedrock-agent-runtime", region_name=REGION)

EXCAVATOR_ALIASES = [
    "Engine/Temperature", "Engine/RPM", "Engine/HighTemperatureAlarm",
    "Hydraulic/SystemPressure", "Engine/Fuel/Level",
    "Engine/Coolant/Temperature", "Engine/Coolant/Level",
    "Engine/Oil/Temperature", "Engine/Oil/Pressure",
    "Hydraulic/Fluid/Temperature", "Hydraulic/Fluid/Level",
]

_current_user_id = None


# ── Tools ─────────────────────────────────────────────────────────────

@tool
def read_fleet_telemetry(machine_names: list) -> str:
    """Read current telemetry for a list of machines from SiteWise.
    Returns sensor readings for each machine.

    Args:
        machine_names: List of machine names to read, e.g. ["Excavator-001", "Excavator-002"]
    """
    results = []
    for name in machine_names:
        entries = [{"entryId": f"e{i}", "propertyAlias": f"{ALIAS_PREFIX}/{name}/{a}"} for i, a in enumerate(EXCAVATOR_ALIASES)]
        try:
            res = sitewise.batch_get_asset_property_value(entries=entries)
            values = {}
            for s in res.get("successEntries", []):
                idx = int(s["entryId"].replace("e", ""))
                v = s.get("assetPropertyValue", {}).get("value", {})
                val = v.get("doubleValue") or v.get("booleanValue") or v.get("stringValue")
                if val is not None:
                    values[EXCAVATOR_ALIASES[idx]] = val
            if values:
                lines = [f"{name}:"]
                for k, v in values.items():
                    lines.append(f"  {k.split('/')[-1]}: {v:.1f}" if isinstance(v, float) else f"  {k.split('/')[-1]}: {v}")
                results.append("\n".join(lines))
        except Exception as e:
            logger.error(f"Failed to read {name}: {e}")
    return "\n\n".join(results) if results else "No telemetry data available."


@tool
def query_failure_patterns(symptom: str) -> str:
    """Search the knowledge base for known failure patterns matching the observed symptoms.

    Args:
        symptom: Description of the observed symptom, e.g. "rising oil temperature with dropping pressure"
    """
    if not KNOWLEDGE_BASE_ID:
        return "Knowledge base not configured."
    try:
        res = bedrock_agent.retrieve(
            knowledgeBaseId=KNOWLEDGE_BASE_ID,
            retrievalQuery={"text": f"failure pattern: {symptom}"},
            retrievalConfiguration={"vectorSearchConfiguration": {"numberOfResults": 3, "overrideSearchType": "HYBRID"}},
        )
        results = []
        for r in res.get("retrievalResults", []):
            content = r.get("content", {}).get("text", "")
            if content and r.get("score", 0) > 0.3:
                results.append(content[:400])
        return "\n\n".join(results) if results else f"No known failure patterns for: {symptom}"
    except Exception as e:
        return f"KB query error: {e}"


@tool
def create_predictive_alert(machine_name: str, severity: str, title: str, message: str) -> str:
    """Create a predictive maintenance alert for the current user.

    Args:
        machine_name: The machine identifier, e.g. "Excavator-003"
        severity: One of "critical", "high", "genai", "anomaly"
        title: Short alert title
        message: Detailed predictive message with reasoning and recommended action
    """
    if not _current_user_id or not USER_OVERRIDES_TABLE:
        return "Cannot create alert: no user context."

    alert_key = f"__alert__#{machine_name}#{severity}#predictive"
    try:
        # Dedup: skip if alert exists within last 5 minutes
        existing = ddb.get_item(
            TableName=USER_OVERRIDES_TABLE,
            Key={"userId": {"S": _current_user_id}, "machineProperty": {"S": alert_key}},
        )
        last_ts = int(existing.get("Item", {}).get("timestamp", {}).get("N", "0"))
        if time.time() * 1000 - last_ts < 300000:
            return f"Alert already exists for {machine_name} ({severity}) — skipping duplicate."

        ddb.put_item(
            TableName=USER_OVERRIDES_TABLE,
            Item={
                "userId": {"S": _current_user_id},
                "machineProperty": {"S": alert_key},
                "timestamp": {"N": str(int(time.time() * 1000))},
                "value": {"S": json.dumps({
                    "id": f"{machine_name}-pred-{int(time.time())}",
                    "machineId": machine_name,
                    "machineName": machine_name,
                    "severity": severity,
                    "title": title,
                    "message": message,
                    "timestamp": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
                    "acknowledged": False,
                    "predictive": True,
                })},
                "ttl": {"N": str(int(time.time()) + 86400)},
            },
        )
        return f"Predictive alert created: [{severity}] {title} for {machine_name}"
    except Exception as e:
        return f"Failed to create alert: {e}"


# ── Agent ─────────────────────────────────────────────────────────────

SYSTEM_PROMPT = """You are an autonomous predictive maintenance agent for an industrial excavator fleet.

You run every 60 seconds and analyze live telemetry to predict failures BEFORE they happen.

Your job:
1. Read telemetry for active machines
2. Identify concerning TRENDS (not just threshold breaches):
   - Values approaching warning thresholds (within 10%)
   - Correlated signals (e.g. rising oil temp + dropping oil pressure = pump seal failure)
   - Abnormal combinations (high RPM + low hydraulic pressure = pump cavitation)
3. Query the knowledge base for known failure patterns matching observed symptoms
4. Create predictive alerts with clear reasoning and recommended actions

Severity guide:
- "genai": Predictive insight — value trending toward threshold, recommend monitoring
- "anomaly": Unusual pattern detected — not yet dangerous but abnormal
- "high": Likely failure within 30 minutes if trend continues
- "critical": Imminent failure — immediate action required

IMPORTANT:
- Do NOT alert on normal values. Most machines will be fine.
- Only create alerts when you have genuine predictive reasoning.
- If everything is normal, respond with "All clear — no predictive concerns."
- Be concise. One sentence per alert reasoning.

Normal ranges for reference:
- Engine temp: 78-88°C (warn >90, crit >105)
- Engine RPM: 1000-1550
- Oil temp: 88-98°C (warn >110)
- Oil pressure: 43-60 PSI (warn <22, crit <15)
- Coolant temp: 79-84°C (warn >90)
- Coolant level: 78-82%
- Fuel level: 20-86% (warn <15, crit <5)
- Hydraulic pressure: 290-2940 PSI (warn <1800, crit <1200)
- Fluid temp: 52-74°C (warn >80)
- Fluid level: 85%"""

agent = Agent(
    model=MODEL_ID,
    system_prompt=SYSTEM_PROMPT,
    tools=[read_fleet_telemetry, query_failure_patterns, create_predictive_alert],
)


# ── Lambda Handler ────────────────────────────────────────────────────

def handler(event, context):
    """
    Triggered by EventBridge or Step Functions.
    Reads all users with active preferences, runs predictive analysis per user.
    """
    global _current_user_id
    logger.info("Predictive maintenance agent triggered")

    # Find all users with preferences (they have active sessions)
    try:
        # Scan for all __preferences__ entries to find active users
        res = ddb.scan(
            TableName=USER_OVERRIDES_TABLE,
            FilterExpression="machineProperty = :p",
            ExpressionAttributeValues={":p": {"S": "__preferences__"}},
            ProjectionExpression="userId",
        )
        user_ids = [item["userId"]["S"] for item in res.get("Items", [])]
    except Exception as e:
        logger.error(f"Failed to scan users: {e}")
        return {"statusCode": 500, "body": str(e)}

    if not user_ids:
        logger.info("No active users found — skipping")
        return {"statusCode": 200, "body": "No active users"}

    logger.info(f"Processing {len(user_ids)} active users")

    for user_id in user_ids:
        _current_user_id = user_id

        # Check user's cadence preference
        try:
            prefs_res = ddb.get_item(
                TableName=USER_OVERRIDES_TABLE,
                Key={"userId": {"S": user_id}, "machineProperty": {"S": "__preferences__"}},
            )
            prefs = json.loads(prefs_res.get("Item", {}).get("value", {}).get("S", "{}"))
            cadence = prefs.get("predictiveCadence", 60)

            # Check last run time for this user
            last_run_res = ddb.get_item(
                TableName=USER_OVERRIDES_TABLE,
                Key={"userId": {"S": user_id}, "machineProperty": {"S": "__predictive_last_run__"}},
            )
            last_run = int(last_run_res.get("Item", {}).get("value", {}).get("N", "0"))
            if time.time() - last_run < cadence:
                continue  # Skip — not time yet for this user
        except Exception:
            pass

        # Get user's active machines from preferences
        try:
            configs = prefs.get("configs", {})
            machine_names = []
            for type_key, type_config in configs.items():
                if not type_config.get("enabled"):
                    continue
                units = type_config.get("units", 0)
                for i in range(1, units + 1):
                    if type_key == "excavator":
                        machine_names.append(f"Excavator-{str(i).zfill(3)}")
            if not machine_names:
                # Default: all 20 excavators
                machine_names = [f"Excavator-{str(i).zfill(3)}" for i in range(1, 21)]
        except Exception:
            machine_names = [f"Excavator-{str(i).zfill(3)}" for i in range(1, 21)]

        # Run the agent
        try:
            prompt = f"Analyze the following {len(machine_names)} machines for predictive maintenance concerns. Read their telemetry and identify any trends or patterns that suggest impending failures. Machines: {', '.join(machine_names[:20])}"
            logger.info(f"Running agent for user {user_id[:8]}... ({len(machine_names)} machines)")
            agent(prompt)
        except Exception as e:
            logger.error(f"Agent error for user {user_id[:8]}: {e}")

        # Update last run time
        try:
            ddb.put_item(
                TableName=USER_OVERRIDES_TABLE,
                Item={
                    "userId": {"S": user_id},
                    "machineProperty": {"S": "__predictive_last_run__"},
                    "value": {"N": str(int(time.time()))},
                },
            )
        except Exception:
            pass

    _current_user_id = None
    logger.info("Predictive maintenance cycle complete")
    return {"statusCode": 200, "body": f"Processed {len(user_ids)} users"}
