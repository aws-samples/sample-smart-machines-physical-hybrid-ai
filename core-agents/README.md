# Workstream 1: Core Agentic AI Platform

**Priority:** TBD
**Owners:** TBD
**Sprint:** 1 (restore) → 2-3 (self-optimization)

## What

Strands Agents on Amazon Bedrock AgentCore with Nova Pro.
Multi-agent orchestration: diagnostic, action/orchestration, self-optimization.
Real-time telemetry via AWS IoT SiteWise + MCP Server Tools.

## Use Cases

| Use Case | Directory | Status |
|----------|-----------|--------|
| Engine Overheating / Low Cooling | `use-cases/engine-overheating/` | Restore from legacy |
| Low Fuel Warning | `use-cases/low-fuel/` | Restore from legacy |
| Critical Oil Failure | `use-cases/critical-oil-failure/` | Restore from legacy |
| Exhaust System Warning | `use-cases/exhaust-warning/` | Restore from legacy |

## Agents

| Agent | Directory | Description |
|-------|-----------|-------------|
| Diagnostic | `agents/diagnostic/` | Anomaly detection + reasoning over docs |
| Orchestration | `agents/orchestration/` | Multi-agent coordination |
| Self-Optimization | `agents/self-optimization/` | Autonomous parameter adjustment (v1: temp/vibration/sensors data within Bedrock Guardrails) |

## Dependencies

- IoT SiteWise asset models: `iot/sitewise-models/`
- MCP Server: `iot/mcp-server/`
- Guardrails config: `guardrails/`
- Knowledge Base: `../knowledge-base/`
