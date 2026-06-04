---
name: local-plan-builder
description: 基于 City Digital Twin 工具结果，构建有证据支撑的本地生活候选方案。
---

# 本地方案构建器

## 触发场景

当约束条件已经可用，且 supervisor 需要候选行程、方案图节点、备选项，或在世界状态变化后做最小重规划时，使用此 Skill。

## 输入 JSON

```json
{
  "constraints": {
    "originArea": "望京",
    "budgetCny": 500,
    "preferences": ["亲子", "健康餐"]
  },
  "worldEvent": null
}
```

## 输出 JSON

```json
{
  "candidatePlans": [
    {
      "id": "plan_family_science_dinner",
      "title": "室内科学馆 + 健康轻食晚餐",
      "score": 92,
      "estimatedBudgetCny": 468,
      "nodes": []
    }
  ],
  "evidence": [],
  "traceEvent": {
    "actor": "local-plan-builder",
    "event": "candidate_plans_created"
  }
}
```

## OpenClaw 契约

- 在约束条件可用后，发出一条 `SkillInvocation`，并设置 `phase: "planning"`。
- 输出必须符合 `CandidatePlan[]`，且每个 plan node 都要引用对应的 `ToolEvidence.id`。
- 任何带写操作性质的下一步都只能作为提议的 `ActionIntent` 数据输出，不能在这里执行。

## 允许的工具类别

- `poi.search`
- `restaurant.search`
- `route.estimate`
- `availability.check`
- `budget.estimate`

## 禁止行为

- 不要执行预订、下单、提醒或分享。
- 不要伪造工具未返回的证据。
- 不要推荐不适合儿童或已关闭的场所，除非它被明确标记为被拒绝的备选方案。

## 隐私与确认边界

规划阶段可以在无确认的情况下调用只读工具。任何写操作性质的动作都必须以 `ActionIntent` 形式输出，并在执行前经过 confirmation card。

## 示例

给定一个位于望京、预算 500 元的亲子出行约束，产出 2 到 3 个候选方案图，包含距离、预算、可用性、年龄适配度和排队情况证据。
