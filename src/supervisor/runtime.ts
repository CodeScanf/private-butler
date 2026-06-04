import { baseEvidence, getCityEvent, scenarios, venues, type VenueFixture } from './fixtures';
import { getOpenClawSkillStep } from './openClawAdapter';
import type {
  ActionIntent,
  CalendarHold,
  CandidatePlan,
  CityLifeCaseState,
  CityLifeScenario,
  ConstraintSet,
  ExecutionResult,
  PlanNode,
  RiskReport,
  ScenarioSignal,
  SkillInvocation,
  ToolEvidence,
  TraceEvent,
} from './protocol';

const baseConstraints: ConstraintSet = {
  timeWindow: '周六 11:30-17:30',
  budgetCny: 520,
  party: {
    adults: 2,
    children: 1,
    childAges: [6],
  },
  originArea: '徐家汇',
  maxDistanceKm: 6,
  preferences: ['亲子友好', '尽量少换乘', '优先提供室内备选方案'],
  avoid: ['避免长距离户外步行', '未经确认不分享手机号'],
  redactedGoal:
    '为两位成人和一位儿童安排周六下午行程，在得到明确确认前隐藏个人联系方式。',
};

function byId(id: string): VenueFixture {
  const venue = venues.find((item) => item.id === id);

  if (!venue) {
    throw new Error(`Unknown fixture venue: ${id}`);
  }

  return venue;
}

function evidenceForScenario(scenario: CityLifeScenario): ToolEvidence[] {
  const event = getCityEvent(scenario.event);
  const evidence = baseEvidence.filter((item) => {
    if (item.id === 'ev-weather-clear') {
      return event.weather === 'clear';
    }

    if (item.id === 'ev-weather-rain') {
      return event.weather === 'rain';
    }

    if (item.id === 'ev-noodle-open') {
      return !event.unavailableVenueIds.includes('noodle-lab');
    }

    if (item.id === 'ev-noodle-full') {
      return event.unavailableVenueIds.includes('noodle-lab');
    }

    if (item.id === 'ev-privacy-redacted') {
      return event.privacyMode === 'phone-redaction';
    }

    return true;
  });

  return evidence;
}

function buildNode(
  venue: VenueFixture,
  type: PlanNode['type'],
  time: string,
  evidenceIds: string[],
  status: PlanNode['status'],
  risk?: string,
): PlanNode {
  return {
    id: `${type}-${venue.id}`,
    type,
    title: venue.name,
    time,
    costCny: venue.costCny,
    evidenceIds,
    status,
    risk,
  };
}

function scorePlan(nodes: PlanNode[], weather: 'clear' | 'rain', budgetCny: number): number {
  const venueScore = nodes.reduce((sum, node) => {
    const venue = venues.find((item) => node.id.endsWith(item.id));

    if (!venue) {
      return sum;
    }

    const weatherFit = weather === 'rain' ? venue.rainyDayScore : venue.popularity;
    return sum + weatherFit + (venue.childFriendly ? 8 : 0);
  }, 0);
  const cost = nodes.reduce((sum, node) => sum + node.costCny, 0);
  const budgetPenalty = cost > budgetCny ? (cost - budgetCny) * 0.9 : 0;

  return Math.round(Math.max(0, venueScore / nodes.length - budgetPenalty));
}

function buildCandidatePlan(
  id: string,
  title: string,
  nodes: PlanNode[],
  weather: 'clear' | 'rain',
  budgetCny: number,
): CandidatePlan {
  const evidenceIds = Array.from(new Set(nodes.flatMap((node) => node.evidenceIds)));

  return {
    id,
    title,
    score: scorePlan(nodes, weather, budgetCny),
    estimatedBudgetCny: nodes.reduce((sum, node) => sum + node.costCny, 0),
    nodes,
    evidenceIds,
  };
}

function buildCandidates(scenario: CityLifeScenario, constraints: ConstraintSet): CandidatePlan[] {
  const event = getCityEvent(scenario.event);
  const weatherEvidenceId = event.weather === 'rain' ? 'ev-weather-rain' : 'ev-weather-clear';
  const restaurantEvidenceId = event.unavailableVenueIds.includes('noodle-lab')
    ? 'ev-noodle-full'
    : 'ev-noodle-open';
  const lunch = event.unavailableVenueIds.includes('noodle-lab') ? byId('green-bento') : byId('noodle-lab');
  const lunchStatus = event.unavailableVenueIds.includes('noodle-lab') ? 'replaced' : 'retained';

  const classicNodes: PlanNode[] = [
    buildNode(lunch, 'meal', '12:10', [restaurantEvidenceId], lunchStatus),
    buildNode(byId('xujiahui-park'), 'activity', '13:20', [weatherEvidenceId], 'retained'),
    buildNode(byId('planetarium-pop-up'), 'activity', '15:00', [weatherEvidenceId], 'new'),
    buildNode(byId('metro-line-1'), 'travel', '16:40', [weatherEvidenceId], 'retained'),
  ];

  const rainyNodes: PlanNode[] = [
    buildNode(lunch, 'meal', '12:10', [restaurantEvidenceId], lunchStatus),
    buildNode(
      byId('museum-natural-history'),
      'activity',
      '13:30',
      [weatherEvidenceId],
      event.weather === 'rain' ? 'new' : 'retained',
    ),
    buildNode(byId('library-cafe'), 'activity', '16:10', [weatherEvidenceId], 'new'),
    buildNode(byId('metro-line-1'), 'travel', '17:00', [weatherEvidenceId], 'retained'),
  ];

  const budgetNodes: PlanNode[] = [
    buildNode(byId('green-bento'), 'meal', '12:00', ['ev-green-open'], 'new'),
    buildNode(
      byId('xujiahui-park'),
      'activity',
      '13:10',
      [weatherEvidenceId],
      event.weather === 'rain' ? 'blocked' : 'retained',
      event.weather === 'rain' ? '下雨会让这个户外站点不再适合。' : undefined,
    ),
    buildNode(byId('planetarium-pop-up'), 'activity', '14:40', [weatherEvidenceId], 'new'),
    buildNode(byId('metro-line-1'), 'travel', '16:40', [weatherEvidenceId], 'retained'),
  ];

  const plans = [
    buildCandidatePlan('balanced-family-loop', '平衡亲子路线', classicNodes, event.weather, constraints.budgetCny),
    buildCandidatePlan('rain-safe-loop', '雨天室内路线', rainyNodes, event.weather, constraints.budgetCny),
    buildCandidatePlan('budget-memory-loop', '紧预算记忆点路线', budgetNodes, event.weather, constraints.budgetCny),
  ];

  return plans.sort((first, second) => second.score - first.score);
}

function buildCalendarHold(plan: CandidatePlan, confirmed: boolean): CalendarHold {
  const firstActivity = plan.nodes.find((node) => node.type === 'activity');

  return {
    id: 'family-afternoon-hold',
    title: firstActivity ? firstActivity.title : '家庭活动占位',
    time: firstActivity ? firstActivity.time : '周六下午',
    location: firstActivity ? firstActivity.title : '待确认',
    status: confirmed ? 'released' : 'needs-confirmation',
    note: confirmed
      ? '在收到明确确认后，日程占位已释放。'
      : '在确认闸口通过前，日程占位仅作暂存。',
  };
}

function buildActionIntents(plan: CandidatePlan, scenario: CityLifeScenario): ActionIntent[] {
  const event = getCityEvent(scenario.event);
  const meal = plan.nodes.find((node) => node.type === 'meal');
  const firstActivity = plan.nodes.find((node) => node.type === 'activity');
  const shareTier = event.privacyMode === 'phone-redaction' ? 'L2' : 'L1';

  return [
    {
      id: 'reserve-lunch',
      type: 'booking',
      targetId: meal?.id ?? 'meal-unknown',
      label: meal ? `预订${meal.title}` : '预订午餐',
      tier: 'L2',
      riskLevel: 'medium',
    },
    {
      id: 'hold-calendar',
      type: 'calendarHold',
      targetId: firstActivity?.id ?? 'activity-unknown',
      label: firstActivity ? `为 ${firstActivity.time} 的${firstActivity.title}保留时间` : '保留家庭活动时间',
      tier: 'L1',
      riskLevel: 'low',
    },
    {
      id: 'set-weather-reminder',
      type: 'reminder',
      targetId: 'weather-1530',
      label: '设置 15:30 天气检查提醒',
      tier: 'L0',
      riskLevel: 'low',
    },
    {
      id: 'share-itinerary',
      type: 'share',
      targetId: 'parent-group',
      label: '向家长群分享已脱敏行程',
      tier: shareTier,
      riskLevel: event.privacyMode === 'phone-redaction' ? 'high' : 'medium',
    },
  ];
}

function buildRiskReport(plan: CandidatePlan, scenario: CityLifeScenario): RiskReport {
  const event = getCityEvent(scenario.event);
  const issues: string[] = [];
  const redactions: string[] = ['电话号码'];

  if (plan.estimatedBudgetCny > (event.budgetCny ?? baseConstraints.budgetCny)) {
    issues.push('预估花费超出当前预算。');
  }

  if (event.weather === 'rain' && plan.nodes.some((node) => node.risk)) {
    issues.push('户外活动因下雨受阻，需要备用方案。');
  }

  if (event.unavailableVenueIds.includes('noodle-lab')) {
    issues.push('首选餐厅不可用，已建议改订备选餐厅。');
  }

  if (event.privacyMode === 'phone-redaction') {
    issues.push('若不脱敏就对外分享，会暴露联系方式或孩子信息。');
    redactions.push('孩子年龄', '精确出发地');
  }

  const blocked = plan.nodes.some((node) => node.status === 'blocked');
  const highPrivacy = event.privacyMode === 'phone-redaction';

  return {
    level: blocked ? 'blocked' : highPrivacy ? 'high' : issues.length > 0 ? 'medium' : 'low',
    issues: issues.length > 0 ? issues : ['未发现额外的安全、预算或隐私风险。'],
    requiresConfirmation: true,
    confirmationTier: highPrivacy || blocked ? 'L2' : 'L1',
    redactions,
  };
}

function executeIntents(intents: ActionIntent[], riskReport: RiskReport, confirmed: boolean): ExecutionResult[] {
  return intents.map((intent) => {
    if (!confirmed && (intent.tier !== 'L0' || riskReport.level === 'blocked')) {
      return {
        intentId: intent.id,
        status: 'blocked',
        handle: 'awaiting-confirmation',
        message: `${intent.label} 正在等待明确确认。`,
      };
    }

    return {
      intentId: intent.id,
      status: 'success',
      handle: `${intent.type}-${intent.id}-mock`,
      message: confirmed
        ? `${intent.label} 已在确定性 mock 模式下于确认后释放。`
        : `${intent.label} 已在确定性 mock 模式下完成。`,
    };
  });
}

function buildSkillInvocations(scenario: CityLifeScenario, plan: CandidatePlan, riskReport: RiskReport): SkillInvocation[] {
  const event = getCityEvent(scenario.event);
  const intakeStep = getOpenClawSkillStep('skill-intake');
  const contextStep = getOpenClawSkillStep('skill-city-context');
  const plannerStep = getOpenClawSkillStep('skill-dag-planner');
  const riskStep = getOpenClawSkillStep('skill-risk-gate');
  const executorStep = getOpenClawSkillStep('skill-mock-executor');

  return [
    {
      id: 'skill-intake',
      skillName: intakeStep.skillName,
      capability: 'constraintExtraction',
      phase: 'intake',
      inputSummary: scenario.prompt,
      outputSummary: '已提取预算、同行人数、距离、时间窗口和隐私约束，并对敏感字段做脱敏处理。',
      evidenceIds: ['ev-privacy-redacted'],
      tier: 'L0',
    },
    {
      id: 'skill-city-context',
      skillName: contextStep.skillName,
      capability: 'localEvidenceLookup',
      phase: 'tooling',
      inputSummary: `场景事件：${scenario.event}`,
      outputSummary: event.weather === 'rain' ? '已加载雨天夹具和室内备选方案。' : '已加载晴天夹具和场地可用性信息。',
      evidenceIds: event.weather === 'rain' ? ['ev-weather-rain'] : ['ev-weather-clear'],
      tier: 'L0',
    },
    {
      id: 'skill-dag-planner',
      skillName: plannerStep.skillName,
      capability: 'candidatePlanning',
      phase: 'planning',
      inputSummary: `已根据预算和亲子友好约束，对 ${plan.nodes.length} 个计划节点完成排序。`,
      outputSummary: `已选择${plan.title}，得分 ${plan.score}，预算 ¥${plan.estimatedBudgetCny}。`,
      evidenceIds: plan.evidenceIds,
      tier: 'L0',
    },
    {
      id: 'skill-risk-gate',
      skillName: riskStep.skillName,
      capability: 'riskAndConfirmation',
      phase: 'risk',
      inputSummary: `风险检查：${riskReport.issues.join(' ')}`,
      outputSummary: `已分配 ${riskReport.confirmationTier} 级确认，风险级别为 ${riskReport.level}。`,
      evidenceIds: ['ev-privacy-redacted'],
      tier: riskReport.confirmationTier,
    },
    {
      id: 'skill-mock-executor',
      skillName: executorStep.skillName,
      capability: 'gatedExecution',
      phase: 'execution',
      inputSummary: '预订、日程、提醒和分享意图已准备就绪，可进入确定性 mock 执行。',
      outputSummary: '低级别动作可立即执行；敏感动作在得到明确确认前继续受闸口控制。',
      evidenceIds: plan.evidenceIds,
      tier: 'L2',
    },
  ];
}

function buildTrace(
  scenario: CityLifeScenario,
  plan: CandidatePlan,
  riskReport: RiskReport,
  confirmed: boolean,
  skillInvocations: SkillInvocation[],
): TraceEvent[] {
  const event = getCityEvent(scenario.event);
  const bySkill = new Map(skillInvocations.map((skill) => [skill.id, skill]));
  const intakeSkill = bySkill.get('skill-intake');
  const contextSkill = bySkill.get('skill-city-context');
  const plannerSkill = bySkill.get('skill-dag-planner');
  const riskSkill = bySkill.get('skill-risk-gate');
  const executorSkill = bySkill.get('skill-mock-executor');

  return [
    {
      id: 'trace-intake',
      actor: '接收代理',
      event: 'constraints.redacted',
      summary: '已将请求转换为预算、同行人数、距离和隐私约束。',
      tier: 'L0',
      phase: intakeSkill?.phase ?? 'intake',
      skillInvocationId: intakeSkill?.id,
      skillName: intakeSkill?.skillName ?? getOpenClawSkillStep('skill-intake').skillName,
    },
    {
      id: 'trace-weather',
      actor: '工具代理',
      event: 'weather.lookup',
      summary: event.weather === 'rain' ? '午餐后已注入雨天天气夹具。' : '已加载晴天天气夹具。',
      tier: 'L0',
      phase: contextSkill?.phase ?? 'tooling',
      skillInvocationId: contextSkill?.id,
      skillName: contextSkill?.skillName ?? getOpenClawSkillStep('skill-city-context').skillName,
    },
    {
      id: 'trace-planner',
      actor: '规划代理',
      event: 'candidate.ranked',
      summary: `已选择${plan.title}，得分 ${plan.score}。`,
      tier: 'L0',
      phase: plannerSkill?.phase ?? 'planning',
      skillInvocationId: plannerSkill?.id,
      skillName: plannerSkill?.skillName ?? getOpenClawSkillStep('skill-dag-planner').skillName,
    },
    {
      id: 'trace-risk',
      actor: '风控代理',
      event: 'confirmation.assessed',
      summary: `已分配 ${riskReport.confirmationTier} 级确认，风险级别为 ${riskReport.level}。`,
      tier: riskReport.confirmationTier,
      phase: riskSkill?.phase ?? 'risk',
      skillInvocationId: riskSkill?.id,
      skillName: riskSkill?.skillName ?? getOpenClawSkillStep('skill-risk-gate').skillName,
    },
    {
      id: 'trace-executor',
      actor: '执行代理',
      event: confirmed ? 'actions.released' : 'actions.gated',
      summary: confirmed
        ? '仅在确认闸口通过后，才释放 mock 预订、日程占位和分享动作。'
        : '只执行低级别 mock 动作，并将日程、预订和分享动作保留在确认闸口之后。',
      tier: 'L2',
      phase: executorSkill?.phase ?? 'execution',
      skillInvocationId: executorSkill?.id,
      skillName: executorSkill?.skillName ?? getOpenClawSkillStep('skill-mock-executor').skillName,
    },
  ];
}

function buildScenarioSignals(scenario: CityLifeScenario, plan: CandidatePlan, riskReport: RiskReport): ScenarioSignal[] {
  const event = getCityEvent(scenario.event);
  const budget = event.budgetCny ?? baseConstraints.budgetCny;

  return [
    {
      label: '天气',
      value: event.weather === 'rain' ? '雨天备用方案已启用' : '晴天路线已启用',
      tone: event.weather === 'rain' ? 'warning' : 'good',
    },
    {
      label: '场地',
      value: event.unavailableVenueIds.length > 0 ? '首选场地已替换' : '首选场地可用',
      tone: event.unavailableVenueIds.length > 0 ? 'warning' : 'good',
    },
    {
      label: '预算',
      value: plan.estimatedBudgetCny <= budget ? '在预算内' : '超出预算',
      tone: plan.estimatedBudgetCny <= budget ? 'good' : 'danger',
    },
    {
      label: '隐私',
      value: riskReport.redactions.length > 0 ? '手机号已脱敏' : '未共享敏感信息',
      tone: riskReport.redactions.length > 0 ? 'warning' : 'good',
    },
  ];
}

export function getScenarios(): CityLifeScenario[] {
  return scenarios;
}

export function runCityLifeCase(scenarioId = scenarios[0].id, confirmed = false): CityLifeCaseState {
  const scenario = scenarios.find((item) => item.id === scenarioId) ?? scenarios[0];
  const event = getCityEvent(scenario.event);
  const constraints: ConstraintSet = {
    ...baseConstraints,
    budgetCny: event.budgetCny ?? baseConstraints.budgetCny,
    preferences:
      event.weather === 'rain'
        ? [...baseConstraints.preferences, '雨天优先室内站点']
        : baseConstraints.preferences,
  };
  const evidence = evidenceForScenario(scenario);
  const candidates = buildCandidates(scenario, constraints);
  const selectedPlan = candidates[0];
  const riskReport = buildRiskReport(selectedPlan, scenario);
  const calendarHold = buildCalendarHold(selectedPlan, confirmed);
  const actionIntents = buildActionIntents(selectedPlan, scenario);
  const executionResults = executeIntents(actionIntents, riskReport, confirmed);
  const skillInvocations = buildSkillInvocations(scenario, selectedPlan, riskReport);
  const trace = buildTrace(scenario, selectedPlan, riskReport, confirmed, skillInvocations);

  return {
    scenario,
    constraints,
    candidates,
    selectedPlan,
    riskReport,
    calendarHold,
    actionIntents,
    executionResults,
    evidence,
    trace,
    skillInvocations,
    confirmed,
    signals: buildScenarioSignals(scenario, selectedPlan, riskReport),
    assistantReply:
      riskReport.level === 'blocked'
        ? '我在执行前发现了隐私风险。我可以保留这份计划，但在你明确同意分享前，手机号必须继续保持脱敏。'
        : '我已经生成符合你约束的城市行程，并把敏感动作放在确认闸口之后。',
    beforeAfter: {
      before: ['原始请求包含个人背景信息，并且涉及可能的预订动作。', '在工具检查前，规划器曾评估户外方案和不可用选项。'],
      after: selectedPlan.nodes.map((node) => `${node.time} ${node.title}`),
    },
    confirmationCard: {
      title: riskReport.level === 'blocked' ? '需要更安全的备选方案' : '执行前请先确认',
      body: riskReport.issues.join(' '),
      tier: riskReport.confirmationTier,
      blocked: riskReport.level === 'blocked',
    },
  };
}
