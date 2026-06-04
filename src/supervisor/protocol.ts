export type ConfirmationTier = 'L0' | 'L1' | 'L2' | 'L3';

export type SkillPhase = 'intake' | 'tooling' | 'planning' | 'risk' | 'execution';

export type PlanNodeType = 'activity' | 'meal' | 'travel' | 'reminder' | 'share';

export type SkillInvocation = {
  id: string;
  skillName: string;
  capability: string;
  phase: SkillPhase;
  inputSummary: string;
  outputSummary: string;
  evidenceIds: string[];
  tier: ConfirmationTier;
};

export type TraceEvent = {
  id: string;
  skillInvocationId?: string;
  skillName: string;
  phase: SkillPhase;
  actor: string;
  event: string;
  summary: string;
  tier?: ConfirmationTier;
};

export type ScenarioSignal = {
  label: string;
  value: string;
  tone: 'neutral' | 'good' | 'warning' | 'danger';
};

export type ToolEvidence = {
  id: string;
  tool: string;
  fixtureId?: string;
  summary: string;
  value?: string | number | boolean;
};

export type CalendarHold = {
  id: string;
  title: string;
  time: string;
  location: string;
  status: 'held' | 'needs-confirmation' | 'released';
  note: string;
};

export type ConstraintSet = {
  timeWindow: string;
  budgetCny: number;
  party: {
    adults: number;
    children: number;
    childAges: number[];
  };
  originArea: string;
  maxDistanceKm: number;
  preferences: string[];
  avoid: string[];
  redactedGoal: string;
};

export type PlanNode = {
  id: string;
  type: PlanNodeType;
  title: string;
  time: string;
  costCny: number;
  evidenceIds: string[];
  status: 'retained' | 'replaced' | 'new' | 'blocked';
  risk?: string;
};

export type CandidatePlan = {
  id: string;
  title: string;
  score: number;
  estimatedBudgetCny: number;
  nodes: PlanNode[];
  evidenceIds: string[];
};

export type ActionIntent = {
  id: string;
  type: 'booking' | 'order' | 'reminder' | 'share' | 'calendarHold';
  targetId: string;
  label: string;
  tier: ConfirmationTier;
  riskLevel: 'low' | 'medium' | 'high' | 'blocked';
};

export type RiskReport = {
  level: 'low' | 'medium' | 'high' | 'blocked';
  issues: string[];
  requiresConfirmation: boolean;
  confirmationTier: ConfirmationTier;
  redactions: string[];
};

export type ExecutionResult = {
  intentId: string;
  status: 'success' | 'blocked' | 'skipped';
  handle: string;
  message: string;
};

export type CityLifeScenario = {
  id: string;
  title: string;
  prompt: string;
  event?: 'none' | 'rainy_weather' | 'restaurant_full' | 'budget_300' | 'privacy_phone';
};

export type CityLifeCaseState = {
  scenario: CityLifeScenario;
  constraints: ConstraintSet;
  candidates: CandidatePlan[];
  selectedPlan: CandidatePlan;
  riskReport: RiskReport;
  calendarHold: CalendarHold;
  actionIntents: ActionIntent[];
  executionResults: ExecutionResult[];
  evidence: ToolEvidence[];
  skillInvocations: SkillInvocation[];
  trace: TraceEvent[];
  confirmed: boolean;
  signals: ScenarioSignal[];
  assistantReply: string;
  beforeAfter: {
    before: string[];
    after: string[];
  };
  confirmationCard: {
    title: string;
    body: string;
    tier: ConfirmationTier;
    blocked: boolean;
  };
};
