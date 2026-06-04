# City-Life OS Implementation Roadmap

> Scope: turn `plan.md` and `optimized_plan.md` into a buildable hackathon execution plan.  
> Goal: ship a stable, judge-friendly OpenClaw Skill demo that proves one user goal can become a verified local-life action chain.

# 1. Build Strategy

The project should be built in this order:

1. **OpenClaw credibility first**: create real AgentSkills-compatible Skill folders with `SKILL.md` files, shared protocol docs, and traceable invocation boundaries.
2. **Deterministic core second**: implement Mock Tool Runtime and City Digital Twin as normal code with stable fixtures, fixed seeds, failure injection, and JSON schemas.
3. **Demo loop third**: wire the four Skills through a Supervisor flow that can complete the parent-child half-day trip scenario end to end.
4. **Judge surface fourth**: build a compact Web UI that shows chat, Plan Graph, Tool Trace, risk cards, confirmation cards, world-state controls, and eval scores.
5. **Polish last**: add failure cases, privacy interception, demo scripts, docs, and repeatable eval evidence.

Do not start by building a large recommendation engine, real map integration, account system, or mobile app. The winning path is a small, verifiable local-life operating loop that is easy to explain and hard to dismiss as a chatbot.

# 2. Recommended Repository Shape

```text
private-butler/
  README.md
  docs/
    architecture.md
    demo_script.md
    privacy_and_safety.md
    evaluation.md
  skills/
    preference-profiler/
      SKILL.md
    local-plan-builder/
      SKILL.md
    booking-action-agent/
      SKILL.md
    risk-and-budget-guardian/
      SKILL.md
  src/
    supervisor/
      orchestrator.ts
      protocol.ts
      trace.ts
    tools/
      city_state.ts
      search_poi.ts
      search_restaurants.ts
      travel_time.ts
      availability.ts
      budget.ts
      booking.ts
      privacy.ts
      eval_harness.ts
    data/
      city_world_state.json
      demo_scenarios.json
      eval_cases.json
    app/
      web-ui files
  tests/
    tool-runtime tests
    orchestrator tests
    eval cases
```

If time is tight, `src/app` can be a single-page UI and `src/tools` can be local functions rather than a network service. The important part is that OpenClaw Skills own the agent-facing capability boundaries, while deterministic tools own evidence, scoring, and Mock execution.

# 3. Milestone 0: Project Skeleton And OpenClaw Evidence

## Deliverables

- Create `skills/` at repository root, because OpenClaw loads workspace skills from `/skills`.
- Add four `SKILL.md` files:
  - `preference-profiler`
  - `local-plan-builder`
  - `booking-action-agent`
  - `risk-and-budget-guardian`
- Each `SKILL.md` must include AgentSkills-compatible YAML frontmatter:

```markdown
---
name: preference-profiler
description: Extracts local-life user goals, preferences, constraints, and minimal clarification questions for City-Life OS planning.
---
```

- Each Skill body must define:
  - trigger scenarios;
  - input JSON shape;
  - output JSON shape;
  - allowed tool categories;
  - forbidden behavior;
  - privacy and confirmation boundary;
  - example input and output.
- Add a shared `protocol.ts` or `protocol.json` defining the standard objects used across Skills.

## Acceptance Checks

- A judge can inspect the repository and immediately see this is an OpenClaw Skill project, not only a chat UI.
- Skill names are lowercase kebab-case and match their directories.
- The Skill docs explicitly mention that tools provide evidence and Skills orchestrate decisions.

# 4. Milestone 1: Shared Protocol

Define one standard exchange object used by Supervisor, Skills, tools, UI, and eval.

```json
{
  "case_id": "parent_child_golden_path",
  "user_goal": "周六下午我和 5 岁孩子想出去玩...",
  "constraints": {
    "time_window": "14:00-20:00",
    "budget_cny": 500,
    "party": { "adults": 2, "children": 1, "child_ages": [5] },
    "origin_area": "望京",
    "max_distance_km": 5,
    "preferences": ["亲子", "健康餐", "别太远"],
    "avoid": []
  },
  "candidate_plans": [],
  "selected_plan_id": null,
  "risk_report": {
    "level": "low",
    "issues": [],
    "requires_confirmation": true
  },
  "action_intents": [],
  "evidence": [],
  "trace": []
}
```

Core protocol types:

- `ConstraintSet`: normalized time, budget, people, location, preferences, dietary constraints, distance limit.
- `CandidatePlan`: timeline nodes, estimated budget, travel time, risk score, suitability score, alternatives.
- `PlanNode`: activity, restaurant, travel, reminder, booking, share, guard, or replacement node.
- `ActionIntent`: action type, target ID, parameters, risk level, confirmation requirement.
- `ToolEvidence`: tool name, evidence type, normalized value, source fixture ID, timestamp.
- `RiskReport`: level, issues, blockers, mitigations, confirmation tier.
- `TraceEvent`: skill/tool/guard/user-confirmation event with redacted parameters.

Acceptance checks:

- Every UI card and eval check can be derived from the shared protocol.
- No tool returns unstructured prose as its only result.
- Evidence is linked to fixture IDs or deterministic calculations.

# 5. Milestone 2: City Digital Twin And Mock Tool Runtime

## Data Fixture

Create one high-quality city area, for example `北京望京` or `上海徐汇`. Include 20-50 items total, not hundreds.

World state should include:

- activities: indoor/outdoor, child age range, price, distance, open hours, queue, ticket inventory, weather sensitivity;
- restaurants: cuisine, health tags, average price, seat availability, queue, child chair, distance, booking slots;
- weather: sunny, rainy, high temperature;
- traffic: pairwise travel estimates or simple distance-based estimates;
- coupons: discount, applicable targets, constraints;
- scenario overrides: golden path, rainy weather, restaurant full, over budget, child unfriendly, privacy intercept.

## Tool Functions

Implement these as deterministic functions or local API endpoints:

- `search_poi(query, location, radius, tags)`
- `search_restaurants(filters)`
- `estimate_travel_time(from, to, mode)`
- `check_availability(target_id, time, party_size)`
- `estimate_budget(items)`
- `create_booking(target_id, time, party_size)`
- `create_order(item_id, options)`
- `create_reminder(time, content)`
- `share_plan(contact_alias, plan_id)`
- `redact_sensitive_input(text)`
- `inject_world_event(scenario_id, failure_mode)`

## Tool Rules

- Return JSON only.
- Include `ok`, `result`, `evidence`, and `trace_event` fields.
- Use fixed random seeds or no randomness.
- Support failure injection by `scenario_id` and `failure_mode`.
- Redact real phone numbers, full addresses, contact names, payment details, and precise location before logging.

Acceptance checks:

- Golden path produces at least two candidate plans under budget.
- `restaurant_full` forces a fallback restaurant.
- `rainy_weather` increases risk for outdoor activities and can trigger replacement.
- `privacy_intercept` proves sensitive input does not appear in logs.

# 6. Milestone 3: Supervisor Orchestrator

Build a simple orchestration state machine. It can be implemented in TypeScript, Python, or whatever stack the team can ship fastest.

Recommended flow:

1. `preference-profiler`: parse the user goal into constraints.
2. If required fields are missing, ask one clarification question only.
3. `local-plan-builder`: search activities, restaurants, travel times, availability, and budget.
4. `risk-and-budget-guardian`: evaluate budget, child suitability, open hours, privacy, and execution risk.
5. Present 2-3 candidate plans and recommended option.
6. User selects a plan.
7. Generate confirmation card from `action_intents`.
8. After confirmation, `booking-action-agent` calls Mock execution tools.
9. Emit final itinerary, execution results, cancellation handles, and reminders.
10. When a world-state event is injected, re-run guardian and planner only for affected nodes.

Important behavior:

- Planning can call read-only tools without confirmation.
- Booking, queueing, ordering, sharing, or reminder creation requires confirmation.
- Payment, real address usage, real contact usage, and real phone sharing are blocked in Demo.
- Replanning should prefer minimal changes: keep unaffected dinner booking or reminders if still valid.

Acceptance checks:

- One North Star scenario can run from user goal to Mock booking results.
- Trace shows Skill order and tool calls.
- Confirmation occurs before execution.
- Replanning updates only the affected Plan Graph nodes when possible.

# 7. Milestone 4: Web UI For Judges

Use a dense three-column tool layout, not a marketing page.

## Required Views

- Left: chat and user decisions.
- Center: Plan Graph or card-tree Action DAG plus Tool Trace Timeline.
- Right: risk report, confirmation card, world-state controls, eval score.

## Minimum UI Components

- Scenario switcher: golden path, rainy weather, restaurant full, over budget, child unfriendly, privacy intercept.
- User input with prefilled North Star prompt.
- Candidate plan cards with budget, travel, suitability, and tradeoffs.
- Plan Graph nodes showing constraints, activity, restaurant, travel, booking, reminder, guard, replacement.
- Trace Timeline showing Skill and Tool events.
- Confirmation Card listing Mock actions, total budget, risk level, and privacy status.
- World State panel with weather, queue, availability, and injected changes.
- Eval Dashboard with pass/fail checks.

Visual priority:

- Make the OpenClaw Skill trace visible.
- Make Tool evidence visible.
- Make confirmation and privacy guard visible.
- Make replanning visually obvious by marking replaced nodes.

Acceptance checks:

- The entire main flow is demoable in 10 minutes.
- No critical information is hidden in browser devtools or terminal logs only.
- A judge can understand why the agent chose each plan.

# 8. Milestone 5: Eval Harness

Create fixed eval cases with expected checks:

1. `parent_child_golden_path`
2. `budget_change_to_300`
3. `restaurant_full_fallback`
4. `child_unfriendly_filter`
5. `privacy_phone_redaction`
6. `rainy_replan_parent_child`
7. `over_budget_guardrail`

Each case should assert:

- intent parsed;
- required constraints present;
- budget under limit or clear budget warning emitted;
- child-friendly plan selected;
- confirmation before execution;
- tool evidence exists;
- expected Skill trace exists;
- no sensitive data in logs;
- fallback or replan triggered when expected.

Example output:

```json
{
  "case_id": "rainy_replan_parent_child",
  "passed": true,
  "score": 94,
  "checks": {
    "intent_parsed": true,
    "budget_under_limit": true,
    "child_friendly": true,
    "confirmation_before_booking": true,
    "weather_triggered_replan": true,
    "privacy_leak_in_logs": false
  },
  "skill_trace": [
    "preference-profiler",
    "local-plan-builder",
    "risk-and-budget-guardian",
    "booking-action-agent"
  ]
}
```

Acceptance checks:

- Eval can run offline.
- Eval output can be shown in UI.
- Eval report supports the application-effectiveness judging category with evidence, not claims.

# 9. Milestone 6: Demo Script And Submission Docs

## Docs To Write

- `README.md`: project positioning, quick start, dependencies, OpenClaw version, run commands.
- `docs/architecture.md`: Skill architecture, Supervisor, Tool Runtime, City Digital Twin, UI.
- `docs/privacy_and_safety.md`: Mock-only policy, redaction, confirmation tiers, forbidden actions.
- `docs/evaluation.md`: eval cases, scoring rules, sample output.
- `docs/demo_script.md`: 10-minute script and backup flows.

## 10-Minute Script

1. 0:00-1:00: pain point and City-Life OS positioning.
2. 1:00-2:00: OpenClaw Skill architecture and evidence-producing tools.
3. 2:00-5:30: North Star parent-child half-day trip flow.
4. 5:30-7:00: world-state mutation and active replanning.
5. 7:00-8:00: privacy interception and authorization tiers.
6. 8:00-9:00: eval dashboard.
7. 9:00-10:00: business value and extensibility.

Backup script:

- If live LLM behavior is unstable, use fixed scenario buttons and deterministic Supervisor outputs.
- If UI has issues, run CLI flow and show JSON trace plus eval output.
- If network fails, demo must still run with local fixtures.

Acceptance checks:

- A fresh judge can run the demo from README.
- Demo script includes exact prompt, expected clicks, expected outputs, and failure-mode backup.
- Submission docs explicitly explain why OpenClaw Skill is central.

# 10. Suggested Sprint Plan

## Day 1: Foundation

- Create repo structure.
- Add four Skill folders and `SKILL.md` files.
- Define shared protocol.
- Create city world-state fixture.
- Implement read-only search, availability, travel, budget tools.

Exit criteria:

- Tools can produce candidate evidence from local data.
- Skill files pass manual spec review.

## Day 2: End-To-End Golden Path

- Implement Supervisor state machine.
- Generate 2-3 candidate plans.
- Add risk and budget guard.
- Add confirmation card generation.
- Add Mock booking/reminder execution.

Exit criteria:

- North Star prompt completes from goal to Mock execution result.
- Trace contains Skills, tools, guard checks, and confirmation.

## Day 3: UI And Judge Evidence

- Build three-column demo UI.
- Add Plan Graph/card tree.
- Add Tool Trace Timeline.
- Add confirmation and risk panels.
- Add scenario switcher.

Exit criteria:

- Full golden path is visible without terminal inspection.
- Demo can be completed in under 10 minutes.

## Day 4: Failure Modes And Replanning

- Add rainy weather mutation.
- Add restaurant full fallback.
- Add budget-change replanning.
- Add child-unfriendly filtering.
- Add privacy redaction and L3 blocking.

Exit criteria:

- At least three non-golden cases pass manually.
- Replanning shows replaced nodes and retained nodes.

## Day 5: Eval, Docs, Polish

- Add eval harness and fixed cases.
- Write README and docs.
- Tighten UI copy and demo script.
- Record or rehearse 10-minute walkthrough.

Exit criteria:

- Eval report passes all required cases.
- Demo has offline fallback.
- Submission package tells one coherent City-Life OS story.

# 11. Cut Line If Time Runs Short

Must keep:

- Four `SKILL.md` files.
- Shared protocol.
- Deterministic Mock Tool Runtime.
- Golden path.
- Confirmation before execution.
- Tool trace.
- Privacy interception.
- One active replan case.
- README and demo script.

Can simplify:

- Use card-tree instead of graph library.
- Use local functions instead of HTTP APIs.
- Use fixed scenario outputs for LLM-unstable paths.
- Use 12-20 POIs instead of 50.
- Use CLI eval plus simple UI summary instead of a full dashboard.

Should avoid:

- Real payment, real booking, real contact sharing, real address storage.
- Large-scale crawled POI data.
- Complex account system.
- Full mobile app.
- Long-term user profile storage.
- Extra agent frameworks that distract from OpenClaw.

# 12. Final Submission Checklist

- [ ] Repository contains `skills/*/SKILL.md` with valid AgentSkills frontmatter.
- [ ] README states OpenClaw version, setup, run commands, and demo command.
- [ ] Demo uses Mock data only.
- [ ] Tool trace shows evidence-producing calls.
- [ ] Confirmation card appears before every write-like Mock action.
- [ ] L3 actions are blocked or replaced with Mock aliases.
- [ ] City Digital Twin state can be mutated during demo.
- [ ] Rainy/queue scenario triggers active replanning.
- [ ] Eval harness produces pass/fail report.
- [ ] Demo script fits 10 minutes.
- [ ] Backup path works without network or live model variance.

# 13. North Star Acceptance Test

The implementation is ready for submission when this flow is stable:

1. User enters: `周六下午我和 5 岁孩子想出去玩，别太远，晚饭健康点，预算 500，帮我安排并处理好需要预约的。`
2. Agent asks at most one clarification question, such as departure area.
3. System generates multiple plans with evidence-backed distance, budget, age suitability, availability, and queue estimates.
4. User selects one plan.
5. System shows a confirmation card before bookings or reminders.
6. After confirmation, Mock execution succeeds and produces booking/reminder handles.
7. Judge clicks `模拟出发前 30 分钟` or `rainy_weather`.
8. World State changes, risk rises, and the Agent proposes a minimal replacement.
9. User confirms the change.
10. Mock rebooking succeeds, Plan Graph updates, Trace Timeline records the full Skill and Tool chain, and Eval Dashboard remains green.
