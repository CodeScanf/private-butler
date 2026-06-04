# Task Handoff: OpenClaw Skill Adapter

## Goal

Continue the current implementation task in a fresh session. The project is a deterministic OpenClaw private-butler demo for city-life planning. The remaining work is to make runtime, UI, docs, and eval consistently use the four OpenClaw skills already defined under `skills/*` instead of the older internal skill names.

## Current state

Existing OpenClaw skill docs:

- `skills/preference-profiler/SKILL.md`
- `skills/local-plan-builder/SKILL.md`
- `skills/risk-and-budget-guardian/SKILL.md`
- `skills/booking-action-agent/SKILL.md`

Runtime currently still emits older/internal visible skill names in `src/supervisor/runtime.ts`:

- `city-life-intake`
- `city-context-fixtures`
- `family-route-dag-planner`
- `consent-risk-gate`
- `confirmed-mock-executor`

UI currently labels those old names in `src/App.tsx`.

README says the demo has four OpenClaw skills, but the visible runtime chain still lists five old/internal names.

## Existing visible task list

- #2 pending: Add OpenClaw adapter layer
- #3 pending: Wire adapter into runtime and UI
- #4 pending: Verify build and eval

## Recommended implementation

1. Add a central adapter/registry file, likely `src/supervisor/openClawAdapter.ts`.
2. The adapter should define the visible OpenClaw skill chain and metadata for the runtime and UI.
3. Preserve stable invocation IDs expected by eval unless you also update eval deliberately.
4. Suggested mapping:

| Invocation id | OpenClaw skill name | Phase | Capability | Notes |
| --- | --- | --- | --- | --- |
| `skill-intake` | `preference-profiler` | `intake` | `constraintExtraction` | Natural language constraints and redaction |
| `skill-city-context` | `local-plan-builder` | `tooling` | `localEvidenceLookup` | Fixture/tool evidence lookup |
| `skill-dag-planner` | `local-plan-builder` | `planning` | `candidatePlanning` | Candidate route generation/ranking |
| `skill-risk-gate` | `risk-and-budget-guardian` | `risk` | `riskAndConfirmation` | Budget, privacy, confirmation tier |
| `skill-mock-executor` | `booking-action-agent` | `execution` | `gatedExecution` | Mock-only gated execution |

This keeps the five invocation steps visible while aligning them to the four actual OpenClaw skills. `local-plan-builder` intentionally appears in both tooling and planning phases because the current demo separates evidence lookup from plan ranking.

## Files to edit

- `src/supervisor/runtime.ts`
  - Import adapter helpers.
  - Replace hardcoded `skillName` values in `buildSkillInvocations` and fallback trace skill names.
  - Consider replacing actor labels and trace event labels if the adapter exposes them.

- `src/App.tsx`
  - Replace hardcoded `skillNameLabels`, `capabilityLabels`, and possibly `traceEventLabels` with adapter exports.
  - The UI should display the four OpenClaw skill names, not old internal names.

- `src/supervisor/evalHarness.ts`
  - Keep `expectedSkillIds` if invocation IDs stay stable.
  - Optionally add a check that every emitted `skill.skillName` belongs to the OpenClaw skill registry and no old names are emitted.

- `README.md`
  - Update the visible skill chain section so it explains the five invocation steps map to the four OpenClaw skills.

## Important constraints

- Do not remove or rename the `skills/*` directories unless there is a strong reason.
- Do not add real booking/payment/contact integrations. This demo must stay mock-only.
- Keep confirmation gating behavior intact: sensitive actions remain blocked until explicit confirmation.
- Keep deterministic fixtures and scenario outputs stable unless the eval is intentionally updated.
- The project directory is not a git repository, so do not rely on git history for recovery.

## Verification commands

Run these from the project root:

```powershell
npm run build
npm run eval
```

Expected result: build succeeds, and eval JSON reports overall `passed: true` with every scenario score at least 90.

## Search notes from the previous session

A content search found old skill names in:

- `src/App.tsx`
- `src/supervisor/runtime.ts`
- `README.md`
- planning docs under `plan-optimization-output/*` and `plan.md`

The implementation should prioritize source files and README. The old names inside historical planning docs can remain unless the task explicitly asks to update every document.
