# Workstream 3: Agent UI + Guided Workflows

**Priority:** TBD
**Owner:** TBD
**Sprint:** 2-3

## What

> Clarification (per SD5): This workstream adds NEW capabilities on top of the existing
> demo UI — specifically business-friendly guided workflows and persona-specific views
> that don't exist today.

## What's NEW vs Existing

| Capability | Exists Today? | This Workstream |
|------------|---------------|-----------------|
| Fleet dashboard | Yes (basic) | Enhanced fleet-manager-view |
| Chat with agent | Yes | Improved with guided steps |
| Parts ordering | **No** | NEW: full workflow |
| Troubleshooting steps | **No** | NEW: AI-suggested step-by-step |
| Guided resolution | **No** | NEW: human operator walkthrough |
| Call center view | **No** | NEW: Connect agent dashboard |

## Views (per persona)

| View | Directory | Persona |
|------|-----------|---------|
| Operator View | `operator-view/` | Field technician |
| Call Center View | `call-center-view/` | Human agent (Connect) |
| Fleet Manager View | `fleet-manager-view/` | Fleet/maintenance director |

## Workflows

| Workflow | Directory | Description |
|----------|-----------|-------------|
| Parts Ordering | `workflows/parts-ordering/` | View inventory, validate, submit |
| Troubleshooting | `workflows/troubleshooting/` | AI-suggested diagnostic steps |
| Guided Resolution | `workflows/guided-resolution/` | Step-by-step for human operator |
