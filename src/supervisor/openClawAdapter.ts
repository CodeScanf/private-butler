import type { SkillInvocation, SkillPhase, TraceEvent } from './protocol';

type OpenClawInvocationId = SkillInvocation['id'];

type OpenClawSkillStep = {
  invocationId: OpenClawInvocationId;
  skillName: string;
  phase: SkillPhase;
  capability: SkillInvocation['capability'];
  actor: TraceEvent['actor'];
  traceEvent: TraceEvent['event'];
};

export const skillPhaseLabels: Record<SkillPhase, string> = {
  intake: '接收',
  tooling: '工具',
  planning: '规划',
  risk: '风险',
  execution: '执行',
};

export const capabilityLabels: Record<string, string> = {
  constraintExtraction: '约束提取',
  localEvidenceLookup: '本地证据查询',
  candidatePlanning: '候选方案规划',
  riskAndConfirmation: '风险评估与确认分级',
  gatedExecution: '闸门控制执行',
};

export const traceEventLabels: Record<string, string> = {
  'constraints.redacted': '约束已脱敏',
  'weather.lookup': '天气查询完成',
  'candidate.ranked': '候选方案已排序',
  'confirmation.assessed': '确认等级已评估',
  'actions.released': '动作已释放',
  'actions.gated': '动作继续受闸门控制',
};

export const openClawSkillChain: OpenClawSkillStep[] = [
  {
    invocationId: 'skill-intake',
    skillName: 'preference-profiler',
    phase: 'intake',
    capability: 'constraintExtraction',
    actor: '接收代理',
    traceEvent: 'constraints.redacted',
  },
  {
    invocationId: 'skill-city-context',
    skillName: 'local-plan-builder',
    phase: 'tooling',
    capability: 'localEvidenceLookup',
    actor: '工具代理',
    traceEvent: 'weather.lookup',
  },
  {
    invocationId: 'skill-dag-planner',
    skillName: 'local-plan-builder',
    phase: 'planning',
    capability: 'candidatePlanning',
    actor: '规划代理',
    traceEvent: 'candidate.ranked',
  },
  {
    invocationId: 'skill-risk-gate',
    skillName: 'risk-and-budget-guardian',
    phase: 'risk',
    capability: 'riskAndConfirmation',
    actor: '风控代理',
    traceEvent: 'confirmation.assessed',
  },
  {
    invocationId: 'skill-mock-executor',
    skillName: 'booking-action-agent',
    phase: 'execution',
    capability: 'gatedExecution',
    actor: '执行代理',
    traceEvent: 'actions.gated',
  },
];

const stepsByInvocationId = new Map(openClawSkillChain.map((step) => [step.invocationId, step]));

export const openClawSkillIds = openClawSkillChain.map((step) => step.invocationId);
export const openClawSkillNames = Array.from(new Set(openClawSkillChain.map((step) => step.skillName)));

export function getOpenClawSkillStep(invocationId: OpenClawInvocationId): OpenClawSkillStep {
  const step = stepsByInvocationId.get(invocationId);

  if (!step) {
    throw new Error(`Unknown OpenClaw invocation id: ${invocationId}`);
  }

  return step;
}

export function getOpenClawSkillLabel(skillName: string): string {
  return openClawSkillNames.includes(skillName) ? skillName : `${skillName} (unregistered)`;
}

export function isOpenClawSkillName(skillName: string): boolean {
  return openClawSkillNames.includes(skillName);
}
