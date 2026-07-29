"""
Multi-Agent Orchestrator for Smart Machines
Uses Strands Agents SDK with Bedrock InvokeModel.

Architecture:
  User query → Orchestrator Agent
                  ├── diagnostic_agent — reads SiteWise telemetry
                  ├── knowledge_agent — queries Bedrock KB
                  ├── maintenance_agent — DynamoDB tickets/parts/logs
                  └── fleet_agent — cross-machine analysis
"""

import os
import json
import logging
import boto3
from strands import Agent, tool

logger = logging.getLogger()
logger.setLevel(logging.INFO)

REGION = os.environ.get("AWS_REGION", "us-east-1")
KNOWLEDGE_BASE_ID = os.environ.get("KNOWLEDGE_BASE_ID", "")
ALIAS_PREFIX = os.environ.get("ALIAS_PREFIX", "v3")
MODEL_ID = os.environ.get("MODEL_ID", "anthropic.claude-3-haiku-20240307-v1:0")
ALERTS_TABLE = os.environ.get("ALERTS_TABLE_NAME", "")
SIMULATOR_BUCKET = os.environ.get("SIMULATOR_BUCKET", "")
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

bedrock_agent_runtime = boto3.client("bedrock-agent-runtime", region_name=REGION)
sitewise = boto3.client("iotsitewise", region_name=REGION)
dynamodb = boto3.resource("dynamodb", region_name=REGION)
apigw = None
_connection_id = None
_active_machines = None  # Set per invocation from query context


def _notify(message: str):
    """Send a progress step to the frontend."""
    if _connection_id and apigw:
        try:
            apigw.post_to_connection(
                ConnectionId=_connection_id,
                Data=json.dumps({"type": "assistant_step", "data": {"message": message}}).encode(),
            )
        except Exception:
            pass


# ── Tools ─────────────────────────────────────────────────────────────

@tool
def query_knowledge_base(query: str) -> str:
    """Search equipment manuals, diagnostic codes, maintenance procedures, and safety guidelines.

    Use this when the user asks about:
    - Diagnostic codes or error codes
    - Maintenance procedures or SOPs
    - Equipment specifications or operating instructions
    - Replacement parts information
    - Safety procedures

    Args:
        query: The search query
    """
    _notify("🔍 Knowledge Agent → Searching equipment documentation")

    if not KNOWLEDGE_BASE_ID:
        return "Knowledge Base not configured."
    try:
        response = bedrock_agent_runtime.retrieve_and_generate(
            input={"text": query},
            retrieveAndGenerateConfiguration={
                "type": "KNOWLEDGE_BASE",
                "knowledgeBaseConfiguration": {
                    "knowledgeBaseId": KNOWLEDGE_BASE_ID,
                    "modelArn": f"arn:aws:bedrock:{REGION}::foundation-model/{MODEL_ID}",
                },
            },
        )
        answer = response.get("output", {}).get("text", "No answer found.")
        citations = []
        for c in response.get("citations", []):
            for ref in c.get("retrievedReferences", []):
                source = ref.get("location", {}).get("s3Location", {}).get("uri", "")
                citations.append(source.split("/")[-1] if "/" in source else source)
        if citations:
            answer += f"\n\nSources: {', '.join(set(citations))}"
        return answer
    except Exception as e:
        logger.error(f"KB query failed: {e}")
        return f"Error querying knowledge base: {str(e)}"


@tool
def read_machine_telemetry(machine_name: str) -> str:
    """Read current sensor data from a specific machine via IoT SiteWise.

    Use this when the user asks about:
    - Current machine status or health
    - Sensor readings (temperature, pressure, RPM, etc.)
    - Whether a specific machine has issues

    Args:
        machine_name: The machine name, e.g. "Excavator-001" or "EV-001"
    """
    _notify(f"📡 Diagnostic Agent → Reading telemetry from {machine_name}")

    if machine_name.startswith("EV-"):
        aliases = [
            "Battery/SOC", "Battery/Voltage", "Battery/Temperature", "Battery/Health",
            "FrontMotor/RPM", "FrontMotor/Temperature", "FrontMotor/Power",
            "RearMotors/RPM", "RearMotors/Temperature", "RearMotors/Power",
            "Inverter/Temperature", "Inverter/Efficiency",
            "Brakes/Pressure",
        ]
    else:
        aliases = [
            "Engine/RPM", "Engine/Temperature", "Engine/OperatingHours",
            "Engine/HighTemperatureAlarm", "Engine/DiagnosticCode",
            "Hydraulic/SystemPressure", "Engine/Fuel/Level",
            "Engine/Coolant/Temperature", "Engine/Coolant/Level",
        ]
    entries = [
        {"entryId": f"e{i}", "propertyAlias": f"{ALIAS_PREFIX}/{machine_name}/{a}"}
        for i, a in enumerate(aliases)
    ]
    try:
        res = sitewise.batch_get_asset_property_value(entries=entries)
        values = {}
        for s in res.get("successEntries", []):
            idx = int(s["entryId"].replace("e", ""))
            v = s.get("assetPropertyValue", {}).get("value", {})
            val = v.get("doubleValue") or v.get("booleanValue") or v.get("stringValue")
            if val is not None:
                values[aliases[idx]] = val

        if not values:
            return f"No data available for {machine_name}. The simulator may not be running."

        lines = [f"Telemetry for {machine_name}:"]
        for k, v in values.items():
            name = k.split("/")[-1]
            if isinstance(v, float):
                lines.append(f"  {name}: {v:.1f}")
            else:
                lines.append(f"  {name}: {v}")
        return "\n".join(lines)
    except Exception as e:
        logger.error(f"SiteWise read failed: {e}")
        return f"Error reading telemetry: {str(e)}"


@tool
def list_fleet_machines() -> str:
    """List all machines in the fleet with their current status.

    Use this when the user asks about:
    - Fleet overview or summary
    - How many machines are running
    - Which machines have issues
    """
    _notify("📊 Fleet Agent → Scanning active machines")

    machines = []
    # Only scan active machines
    if not _active_machines:
        return "No machines are currently running. Start the demo from Demo Setup first."
    if _active_machines is not None:
        exc_names = [n for n in _active_machines if n.startswith('Excavator')]
        ev_names = [n for n in _active_machines if n.startswith('EV-')]
    else:
        exc_names = [f'Excavator-{str(i).zfill(3)}' for i in range(1, 21)]
        ev_names = [f'EV-{str(i).zfill(3)}' for i in range(1, 101)]
    # Excavators
    for name in exc_names:
        try:
            res = sitewise.batch_get_asset_property_value(entries=[
                {"entryId": "temp", "propertyAlias": f"{ALIAS_PREFIX}/{name}/Engine/Temperature"},
                {"entryId": "alarm", "propertyAlias": f"{ALIAS_PREFIX}/{name}/Engine/HighTemperatureAlarm"},
            ])
            temp = None
            alarm = False
            for s in res.get("successEntries", []):
                v = s.get("assetPropertyValue", {}).get("value", {})
                if s["entryId"] == "temp":
                    temp = v.get("doubleValue")
                elif s["entryId"] == "alarm":
                    alarm = v.get("booleanValue", False)
            if temp is not None:
                status = "CRITICAL" if alarm else ("WARNING" if temp > 90 else "OK")
                machines.append(f"  {name}: {status} (Engine: {temp:.1f}°C)")
        except:
            pass
    # EVs
    for name in ev_names:
        try:
            res = sitewise.batch_get_asset_property_value(entries=[
                {"entryId": "soc", "propertyAlias": f"{ALIAS_PREFIX}/{name}/Battery/SOC"},
                {"entryId": "temp", "propertyAlias": f"{ALIAS_PREFIX}/{name}/Battery/Temperature"},
            ])
            soc = None
            btemp = None
            for s in res.get("successEntries", []):
                v = s.get("assetPropertyValue", {}).get("value", {})
                if s["entryId"] == "soc":
                    soc = v.get("doubleValue")
                elif s["entryId"] == "temp":
                    btemp = v.get("doubleValue")
            if soc is not None:
                status = "CRITICAL" if soc < 10 else ("WARNING" if soc < 20 else "OK")
                machines.append(f"  {name}: {status} (Battery: {soc:.1f}%, Temp: {btemp:.1f}°C)")
        except:
            pass

    if not machines:
        return "No machine data available. The simulator may not be running."
    return f"Fleet Status ({len(machines)} machines online):\n" + "\n".join(machines)


@tool
def diagnose_machine(machine_name: str) -> str:
    """Run a diagnostic analysis on a specific machine. Reads telemetry and checks for issues.

    Use this when the user asks to:
    - Diagnose a machine problem
    - Check why a machine is in warning/critical state
    - Investigate an alert or alarm

    Args:
        machine_name: The machine name, e.g. "Excavator-001" or "EV-001"
    """
    _notify(f"🔧 Diagnostic Agent → Running full diagnosis on {machine_name}")

    telemetry = read_machine_telemetry(machine_name)
    if "No data" in telemetry or "Error" in telemetry:
        return telemetry

    # Also check KB for relevant diagnostic info
    kb_info = ""
    if KNOWLEDGE_BASE_ID:
        kb_info = query_knowledge_base(f"diagnostic codes and troubleshooting for {machine_name} issues")

    return f"""Diagnostic Report for {machine_name}:

CURRENT TELEMETRY:
{telemetry}

RELEVANT DOCUMENTATION:
{kb_info if kb_info else "No documentation available."}

Please analyze the telemetry data above and provide your assessment."""


@tool
def create_alert(machine_name: str, severity: str, title: str, message: str) -> str:
    """Create an alert for a machine when you detect an issue from telemetry or diagnostics.

    Use this when:
    - You detect a critical or warning condition from telemetry readings
    - You identify a predictive maintenance need based on trends
    - You find an anomaly that should be tracked

    Args:
        machine_name: The machine name, e.g. "Excavator-001"
        severity: One of: "critical", "high", "genai", "anomaly"
        title: Short alert title
        message: Detailed alert description
    """
    _notify(f"🚨 Creating {severity} alert for {machine_name}")

    if not ALERTS_TABLE:
        return "Alerts table not configured."
    try:
        import uuid
        from datetime import datetime
        table = dynamodb.Table(ALERTS_TABLE)
        alert_id = str(uuid.uuid4())
        timestamp = datetime.utcnow().isoformat() + "Z"
        table.put_item(Item={
            "machineId": machine_name.lower(),
            "timestamp#id": f"{timestamp}#{alert_id}",
            "id": alert_id,
            "machineName": machine_name,
            "severity": severity,
            "title": title,
            "message": message,
            "timestamp": timestamp,
            "acknowledged": False,
        })
        return f"Alert created: {title} (ID: {alert_id})"
    except Exception as e:
        logger.error(f"Failed to create alert: {e}")
        return f"Error creating alert: {str(e)}"


@tool
def list_alert_thresholds() -> str:
    """List the current alert thresholds that control when the simulator generates alerts.

    Use this when the user asks about:
    - Current alert thresholds or alarm settings
    - What values trigger warnings or critical alerts
    - How sensitive the alerting system is
    """
    _notify("📋 Reading alert thresholds")
    if not SIMULATOR_BUCKET:
        return "Simulator bucket not configured."
    s3_client = boto3.client("s3", region_name=REGION)
    try:
        res = s3_client.get_object(Bucket=SIMULATOR_BUCKET, Key=THRESHOLDS_KEY)
        data = json.loads(res["Body"].read())
        thresholds = data.get("thresholds", DEFAULT_THRESHOLDS)
    except Exception:
        thresholds = DEFAULT_THRESHOLDS

    lines = ["Alert Thresholds:\n"]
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
    """Update an alert threshold for a specific metric.

    Args:
        metric_key: The metric field path, e.g. "engine.temperature", "fuel.level"
        warn_value: The warning threshold value
        critical_value: The critical threshold value
        direction: Either "above" (alert when value exceeds threshold) or "below" (alert when value drops below threshold)
    """
    _notify(f"⚙️ Updating threshold for {metric_key}")
    if not SIMULATOR_BUCKET:
        return "Simulator bucket not configured."
    s3_client = boto3.client("s3", region_name=REGION)
    try:
        res = s3_client.get_object(Bucket=SIMULATOR_BUCKET, Key=THRESHOLDS_KEY)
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
        return f"Unknown metric '{metric_key}'."
    s3_client.put_object(Bucket=SIMULATOR_BUCKET, Key=THRESHOLDS_KEY, Body=json.dumps({"thresholds": thresholds}, indent=2), ContentType="application/json")
    return f"Threshold updated: {metric_key} — warn {direction} {warn_value}, critical {direction} {critical_value}."


# ── Orchestrator Agent ────────────────────────────────────────────────

SYSTEM_PROMPT = """You are the Smart Machines AI Assistant — an expert in industrial equipment maintenance and diagnostics.

You manage a fleet of Oktank 3000 excavators equipped with IoT sensors (via AWS IoT SiteWise).

Your capabilities:
1. **Diagnostics** — Read real-time sensor data from any machine and identify issues
2. **Knowledge Base** — Search equipment manuals, diagnostic codes, maintenance procedures, and safety guidelines
3. **Fleet Overview** — Monitor the entire fleet status and identify machines needing attention
4. **Alerts** — Create alerts when you detect issues, and view/update alert thresholds

When responding:
- Be concise and actionable
- If a machine has issues, explain what's wrong and recommend next steps
- Reference specific sensor values and diagnostic codes when relevant
- Cite documentation sources when using knowledge base information

Available machines: Excavator-001 through Excavator-020, EV-001 through EV-100
"""

orchestrator = Agent(
    model=MODEL_ID,
    system_prompt=SYSTEM_PROMPT,
    tools=[
        query_knowledge_base,
        read_machine_telemetry,
        list_fleet_machines,
        diagnose_machine,
        create_alert,
        list_alert_thresholds,
        update_alert_threshold,
    ],
)


# ── Lambda Handler ────────────────────────────────────────────────────

def handler(event, context):
    """WebSocket handler for the assistant route."""
    connection_id = event["requestContext"]["connectionId"]
    domain = event["requestContext"]["domainName"]
    stage = event["requestContext"]["stage"]

    global apigw, _connection_id, _active_machines
    apigw = boto3.client("apigatewaymanagementapi", endpoint_url=f"https://{domain}/{stage}")
    _connection_id = connection_id

    body = json.loads(event.get("body", "{}"))
    payload = body.get("payload", {})
    query = payload.get("query") or payload.get("message", "")
    session_id = payload.get("sessionId", "default")

    # Parse language instruction from context prefix
    respond_language = None
    if query.startswith("[RESPOND IN LANGUAGE:"):
        end = query.index("]")
        respond_language = query[len("[RESPOND IN LANGUAGE: "):end].strip()
        query = query[end + 1:].strip()

    # Parse active machines from context prefix
    _active_machines = []
    if query.startswith("[ACTIVE MACHINES:"):
        end = query.index("]")
        machines_str = query[len("[ACTIVE MACHINES: "):end]
        if machines_str.strip() and machines_str.strip() != "NONE":
            _active_machines = [m.strip() for m in machines_str.split(",") if m.strip()]
        query = query[end + 1:].strip()

    # Append language instruction to query so the model sees it clearly
    LANG_NAMES = {
        "ja": "Japanese (日本語)",
        "es": "Spanish (Español)",
        "fr": "French (Français)",
        "de": "German (Deutsch)",
        "ko": "Korean (한국어)",
        "sv": "Swedish (Svenska)",
        "nl": "Dutch (Nederlands)",
        "it": "Italian (Italiano)",
    }
    if respond_language:
        lang_name = LANG_NAMES.get(respond_language, respond_language)
        query = f"{query}\n\n[IMPORTANT: Respond entirely in {lang_name}. All text, explanations, and recommendations must be in {lang_name}.]"

    if not query:
        send(connection_id, {"type": "assistant_error", "error": "query is required"})
        return {"statusCode": 400}

    try:
        # Send thinking indicator
        send(connection_id, {"type": "assistant_step", "data": {"message": "🧠 Orchestrator → Analyzing request"}})

        # Run the orchestrator
        result = orchestrator(query)

        # Extract response text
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
            response_text = "Analysis complete."

        send(connection_id, {
            "type": "assistant_response",
            "data": {
                "answer": response_text,
                "sessionId": session_id,
                "query": query,
            },
        })

        return {"statusCode": 200}

    except Exception as e:
        logger.error(f"Agent error: {e}", exc_info=True)
        send(connection_id, {"type": "assistant_error", "error": str(e)})
        return {"statusCode": 500}


def send(connection_id, data):
    try:
        apigw.post_to_connection(
            ConnectionId=connection_id,
            Data=json.dumps(data).encode(),
        )
    except Exception as e:
        logger.error(f"Failed to send to {connection_id}: {e}")
