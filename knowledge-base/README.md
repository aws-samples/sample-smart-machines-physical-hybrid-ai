# Workstream 4: Dual Knowledge Base

**Priority:** TBD
**Owner:** TBD
**Sprint:** 1 (setup) → 2 (integration)

## Architecture

| KB | Directory | Content | Technology |
|----|-----------|---------|------------|
| Local S3 | `local-s3/` | Maintenance content | S3 within AI Agents + Connect |
| Bedrock KB | `bedrock-kb/` | Operational content | Amazon Bedrock Knowledge Base |
| Sales Insights | `sales-insights/` | Usage, issues, spare parts for sellers (SD6) | Via Connect |
| External Sources | `external-datasources/` | Non-AWS datasources (DP7) | TBD |

## Content

### Local S3 (Maintenance)
- `equipment-manuals/` — OEM equipment manuals
- `sops/` — Standard operating procedures
- `failure-modes/` — Failure-mode documentation

### Bedrock KB (Operational)
- Fleet data, historical diagnostics, troubleshooting patterns

### Sales Insights (NEW — per SD6)
- Usage analytics for sellers
- Issue patterns for account teams
- Spare parts consumption data
- Leverages same KB + Connect infrastructure

### External Datasources (per DP7)
> TODO: Evaluate external datasources outside AWS. TBD scope.
