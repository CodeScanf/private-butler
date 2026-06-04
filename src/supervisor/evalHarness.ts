import { pathToFileURL } from 'node:url';

import { isOpenClawSkillName, openClawSkillIds } from './openClawAdapter';
import { getScenarios, runCityLifeCase } from './runtime';

export type EvalResult = {
  caseId: string;
  passed: boolean;
  score: number;
  checks: Record<string, boolean>;
};

const expectedSkillIds = [
  'skill-intake',
  'skill-city-context',
  'skill-dag-planner',
  'skill-risk-gate',
  'skill-mock-executor',
];

function evaluateCase(caseId: string): EvalResult {
  const state = runCityLifeCase(caseId);
  const skillIds = new Set(state.skillInvocations.map((skill) => skill.id));
  const traceSkillIds = new Set(state.trace.map((step) => step.skillInvocationId).filter(Boolean));
  const checks: Record<string, boolean> = {
    constraints_present: Boolean(state.constraints.budgetCny && state.constraints.originArea),
    candidate_plans_created: state.candidates.length >= 2,
    selected_plan_has_nodes: state.selectedPlan.nodes.length >= 3,
    confirmation_before_execution: state.executionResults.some((result) => result.status === 'blocked'),
    calendar_hold_staged: state.calendarHold.status === 'needs-confirmation' && Boolean(state.calendarHold.title),
    trace_exists: state.trace.length >= 4,
    evidence_exists: state.evidence.length >= 2,
    full_skill_chain_visible:
      expectedSkillIds.every((skillId) => skillIds.has(skillId)) &&
      expectedSkillIds.every((skillId) => traceSkillIds.has(skillId)),
    canonical_skill_names_only: state.skillInvocations.every((skill) => isOpenClawSkillName(skill.skillName)),
    canonical_trace_skill_names_only: state.trace
      .filter((step) => Boolean(step.skillName))
      .every((step) => isOpenClawSkillName(step.skillName)),
    no_raw_phone_in_trace: !JSON.stringify(state.trace).match(/1[3-9]\d{9}/),
    budget_ok_or_warned:
      state.selectedPlan.estimatedBudgetCny <= state.constraints.budgetCny ||
      state.riskReport.issues.some((issue) => issue.toLowerCase().includes('budget')),
  };

  if (caseId === 'rain-replan') {
    checks.rain_replan_visible = state.selectedPlan.nodes.some((node) => node.status === 'new');
  }

  if (caseId === 'full-restaurant') {
    checks.restaurant_fallback_visible = state.selectedPlan.nodes.some(
      (node) => node.id === 'green-bento' || node.title.includes('青禾便当餐桌'),
    );
  }

  if (caseId === 'privacy-check') {
    checks.privacy_redaction_visible = state.riskReport.redactions.length >= 2;
  }

  const passedCount = Object.values(checks).filter(Boolean).length;
  const score = Math.round((passedCount / Object.keys(checks).length) * 100);

  return {
    caseId,
    passed: score >= 90,
    score,
    checks,
  };
}

export function runEval(): EvalResult[] {
  return getScenarios().map((scenario) => evaluateCase(scenario.id));
}

const invokedPath = process.argv[1];

if (invokedPath && import.meta.url === pathToFileURL(invokedPath).href) {
  const results = runEval();
  console.log(JSON.stringify({ passed: results.every((result) => result.passed), results }, null, 2));
}
