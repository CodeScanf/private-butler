import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarCheck,
  CheckCircle2,
  CircleDollarSign,
  GitBranch,
  Lock,
  PlayCircle,
  RotateCcw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { getScenarios, runCityLifeCase } from './supervisor/runtime';
import {
  capabilityLabels,
  getOpenClawSkillLabel,
  skillPhaseLabels,
  traceEventLabels,
} from './supervisor/openClawAdapter';
import type {
  ActionIntent,
  CandidatePlan,
  ExecutionResult,
  PlanNode,
  SkillInvocation,
  ToolEvidence,
  TraceEvent,
} from './supervisor/protocol';

const riskLevelLabels = {
  low: '低风险',
  medium: '中风险',
  high: '高风险',
  blocked: '已阻塞',
} as const;

const evidenceToolLabels: Record<string, string> = {
  'weather.lookup': '天气查询',
  'reservation.search': '预订查询',
  'privacy.redact': '隐私脱敏',
};

const evidenceIdLabels: Record<string, string> = {
  'ev-privacy-redacted': '隐私脱敏结果',
  'ev-weather-clear': '晴天天气证据',
  'ev-weather-rain': '雨天天气证据',
  'ev-noodle-open': '首选餐厅可订证据',
  'ev-noodle-full': '首选餐厅满位证据',
  'ev-green-open': '备选餐厅可订证据',
};

const intentRiskLabels = {
  low: '低风险',
  medium: '中风险',
  high: '高风险',
  blocked: '已阻塞',
} as const;

const executionHandleLabels: Record<string, string> = {
  'awaiting-confirmation': '等待明确确认',
};

export function App() {
  const scenarios = useMemo(() => getScenarios(), []);
  const [scenarioId, setScenarioId] = useState(scenarios[0].id);
  const [confirmed, setConfirmed] = useState(false);
  const state = useMemo(() => runCityLifeCase(scenarioId, confirmed), [scenarioId, confirmed]);

  const chooseScenario = (nextScenarioId: string) => {
    setScenarioId(nextScenarioId);
    setConfirmed(false);
  };

  return (
    <main className="app-shell">
      <header className="hero">
        <div>
          <p className="eyebrow">OpenClaw 技能演示 · 城市生活 OS</p>
          <h1>一个目标 → 一条经验证的本地生活行动链</h1>
          <p className="subtitle">
            这是一个确定性的私人管家：负责规划家庭半日行程、响应城市事件、隐藏敏感上下文，
            并且只有在你明确批准后才释放模拟动作。
          </p>
        </div>
        <div className={`risk-pill ${state.riskReport.level}`}>
          <ShieldCheck size={18} /> {riskLevelLabels[state.riskReport.level]} · {state.riskReport.confirmationTier}
        </div>
      </header>

      <section className="scenario-strip">
        {scenarios.map((scenario: { id: string; title: string; event?: string }) => (
          <button
            key={scenario.id}
            className={scenario.id === scenarioId ? 'active scenario-button' : 'scenario-button'}
            onClick={() => chooseScenario(scenario.id)}
          >
            {scenario.title}
          </button>
        ))}
      </section>

      <section className="dashboard-grid">
        <aside className="panel chat-panel">
          <div className="panel-title">
            <Sparkles size={18} /> 对话与约束
          </div>
          <div className="chat-bubble user">{state.scenario.prompt}</div>
          <div className="chat-bubble agent">{state.assistantReply}</div>

          <div className="stat-grid">
            <div>
              <span>预算</span>
              <strong>¥{state.constraints.budgetCny}</strong>
            </div>
            <div>
              <span>同行人数</span>
              <strong>{state.constraints.party.adults} 位成人 + {state.constraints.party.children} 位儿童</strong>
            </div>
            <div>
              <span>出发地</span>
              <strong>{state.constraints.originArea}</strong>
            </div>
            <div>
              <span>时间窗口</span>
              <strong>{state.constraints.timeWindow}</strong>
            </div>
          </div>

          <h3>候选方案</h3>
          {state.candidates.map((plan: CandidatePlan) => (
            <article key={plan.id} className={plan.id === state.selectedPlan.id ? 'candidate selected' : 'candidate'}>
              <div>
                <strong>{plan.title}</strong>
                <p>评分 {plan.score} · ¥{plan.estimatedBudgetCny}</p>
              </div>
              {plan.id === state.selectedPlan.id && <CheckCircle2 size={18} />}
            </article>
          ))}
        </aside>

        <section className="panel graph-panel">
          <div className="panel-title">
            <GitBranch size={18} /> 规划图 / 动作 DAG
          </div>
          <div className="plan-summary">
            <h2>{state.selectedPlan.title}</h2>
            <p>
              ¥{state.selectedPlan.estimatedBudgetCny} · 评分 {state.selectedPlan.score} · {state.selectedPlan.nodes.length} 个节点
            </p>
          </div>

          <h3>技能调用</h3>
          <div className="skill-grid">
            {state.skillInvocations.map((skill: SkillInvocation) => (
              <article key={skill.id} className={`skill-card ${skill.phase}`}>
                <div className="skill-card-header">
                  <span>{skillPhaseLabels[skill.phase]}</span>
                  <strong>{getOpenClawSkillLabel(skill.skillName)}</strong>
                  <em>{skill.tier}</em>
                </div>
                <p>{capabilityLabels[skill.capability] ?? skill.capability}</p>
                <div className="skill-summary">
                  <span>输入</span>
                  <p>{skill.inputSummary}</p>
                </div>
                <div className="skill-summary">
                  <span>输出</span>
                  <p>{skill.outputSummary}</p>
                </div>
                <code>{skill.evidenceIds.map((id) => evidenceIdLabels[id] ?? id).join(' · ')}</code>
              </article>
            ))}
          </div>

          <h3>计划节点</h3>
          <div className="node-list">
            {state.selectedPlan.nodes.map((node: PlanNode, index: number) => (
              <div key={node.id} className={`plan-node ${node.status}`}>
                <div className="node-index">{index + 1}</div>
                <div>
                  <div className="node-heading">
                    <strong>{node.time}</strong>
                    <span>{node.type === 'meal' ? '用餐' : node.type === 'activity' ? '活动' : '出行'}</span>
                  </div>
                  <h3>{node.title}</h3>
                  <p>¥{node.costCny} · 证据: {node.evidenceIds.join(', ')}</p>
                  {node.risk && <p className="warning"><AlertTriangle size={14} /> {node.risk}</p>}
                </div>
                <span className="status-chip">{node.status === 'new' ? '新增' : node.status === 'blocked' ? '阻塞' : '保留'}</span>
              </div>
            ))}
          </div>

          <h3>工具轨迹时间线</h3>
          <div className="trace-list">
            {state.trace.map((trace: TraceEvent) => (
              <div key={trace.id} className="trace-row">
                <span>{trace.actor}</span>
                <strong>{traceEventLabels[trace.event] ?? trace.event}</strong>
                <p>{trace.summary}</p>
              </div>
            ))}
          </div>
        </section>

        <aside className="panel side-panel">
          <div className="panel-title">
            <Lock size={18} /> 风险、确认与评估
          </div>
          <section className="confirmation-card">
            <h2>{state.confirmationCard.title}</h2>
            <p>{state.confirmationCard.body}</p>
            <div className="tier-line">等级 {state.confirmationCard.tier} · 预订或分享前必须先明确确认。</div>
            <div className="confirmation-actions">
              <button className="primary-action" onClick={() => setConfirmed(true)} disabled={state.confirmed}>
                <PlayCircle size={17} /> 确认模拟动作
              </button>
              <button className="secondary-action" onClick={() => setConfirmed(false)} disabled={!state.confirmed}>
                <RotateCcw size={17} /> 重置闸门
              </button>
            </div>
          </section>

          <div className="before-after">
            <div>
              <span>确认前</span>
              <strong>{state.beforeAfter.before}</strong>
            </div>
            <div>
              <span>确认后</span>
              <strong>{state.beforeAfter.after}</strong>
            </div>
          </div>

          <h3>动作意图</h3>
          {state.actionIntents.map((intent: ActionIntent) => (
            <div key={intent.id} className="intent-row">
              <span>{intent.type === 'booking' ? '预订' : intent.type === 'calendarHold' ? '日历占位' : intent.type === 'reminder' ? '提醒' : '分享'}</span>
              <strong>{intent.label}</strong>
              <em>{intent.tier} · {intentRiskLabels[intent.riskLevel]}</em>
            </div>
          ))}

          <h3>模拟执行</h3>
          {state.executionResults.map((result: ExecutionResult) => (
            <div key={result.intentId} className={`execution-row ${result.status}`}>
              <span>{result.status === 'success' ? '成功' : '阻塞'}</span>
              <p>{result.message}</p>
              <code>{executionHandleLabels[result.handle] ?? result.handle}</code>
            </div>
          ))}

          <h3>日历占位</h3>
          <div className="calendar-card">
            <CalendarCheck size={18} />
            <div>
              <strong>{state.calendarHold.title}</strong>
              <p>{state.calendarHold.time} · {state.calendarHold.location}</p>
            </div>
          </div>

          <h3>证据</h3>
          <div className="evidence-list">
            {state.evidence.map((evidence: ToolEvidence) => (
              <div key={evidence.id}>
                <strong>{evidenceToolLabels[evidence.tool] ?? evidence.tool}</strong>
                <p>{evidence.summary}</p>
              </div>
            ))}
          </div>

          <div className="eval-card">
            <CircleDollarSign size={18} />
            <div>
              <strong>评估快照</strong>
              <p>
                执行前确认: 通过 · 隐私泄漏: 否 · 预算检查:{' '}
                {state.selectedPlan.estimatedBudgetCny <= state.constraints.budgetCny ? '通过' : '警告'}
              </p>
            </div>
          </div>
        </aside>
      </section>
    </main>
  );
}
