---
name: risk-and-budget-guardian
description: 为 City-Life OS 方案检查预算、时间、儿童适配性、隐私、授权级别和执行风险。
---

# 风险与预算守护器

## 触发场景

在候选方案生成之后、执行之前，以及世界状态发生变化时使用此 Skill，例如下雨、餐厅满位、排队激增，或出现隐私敏感输入时。

## 输入 JSON

```json
{
  "constraints": { "budgetCny": 500, "party": { "children": 1, "childAges": [5] } },
  "candidatePlan": { "id": "plan_family_science_dinner", "estimatedBudgetCny": 468 },
  "rawUserText": "把行程发到 13800000000"
}
```

## 输出 JSON

```json
{
  "riskReport": {
    "level": "medium",
    "issues": [],
    "requiresConfirmation": true,
    "confirmationTier": "L2"
  },
  "redactions": ["phone"],
  "traceEvent": {
    "actor": "risk-and-budget-guardian",
    "event": "risk_checked"
  }
}
```

## OpenClaw 契约

- 在任何预订、分享、提醒或日历写入之前，发出一条 `SkillInvocation`，并设置 `phase: "risk"`。
- 输出必须符合 `RiskReport`，并在所有 action intents 中设置所需的最高确认级别。
- Demo 中所有 L3 问题都必须被阻止，并转换为安全的 Mock 备选项或修复请求。

## 允许的工具类别

- `budget.estimate`
- `availability.check`
- `privacy.redact`
- 确定性策略检查

## 禁止行为

- 方案超预算时，不要在没有明确警告或缓解措施的情况下批准。
- Demo 中不允许真实支付、精确地址存储、原始联系人分享或原始手机号分享。
- 不要在 confirmation card 中隐藏风险问题。

## 隐私与确认边界

授权级别：

- L0：只读规划，无需确认。
- L1：低风险写操作，例如提醒，轻量确认。
- L2：预订、排队、Mock 分享，需要明确确认。
- L3：支付或真实个人数据，Demo 中禁止。

## 示例

如果下雨导致户外活动风险升高，输出一个高风险问题，保留不受影响的晚餐节点，并向 `local-plan-builder` 请求最小替换方案。
