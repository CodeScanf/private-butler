---
name: booking-action-agent
description: 将已确认的 action intents 转换为 Mock 预订、下单、提醒和分享动作。
---

# 预订执行代理

## 触发场景

只有在用户确认基于 `actionIntents` 生成的 confirmation card 之后，才使用此 Skill。

## 输入 JSON

```json
{
  "confirmed": true,
  "selectedPlanId": "plan_family_science_dinner",
  "actionIntents": [
    { "type": "booking", "targetId": "act_science_museum", "riskLevel": "medium" }
  ]
}
```

## 输出 JSON

```json
{
  "executionResults": [
    {
      "intentId": "intent_activity_booking",
      "status": "success",
      "handle": "MOCK-BOOK-001"
    }
  ],
  "traceEvent": {
    "actor": "booking-action-agent",
    "event": "mock_actions_executed"
  }
}
```

## OpenClaw 契约

- 在 confirmation card 被接受之后，发出一条 `SkillInvocation`，并设置 `phase: "execution"`。
- 如果 `confirmed` 为 `false`，返回被阻止的 `ExecutionResult` 记录，并设置 `handle: "awaiting-confirmation"`。
- 所有 handle 都必须仅限 Mock，且可逆性要足够让 UI 展示取消提示。

## 允许的工具类别

- `booking.create.mock`
- `order.create.mock`
- `reminder.create.mock`
- `plan.share.mock`，且只能使用别名
- `availability.check`，用于最终预检

## 禁止行为

- 绝不能调用真实支付、真实预订、真实短信、真实联系人或真实地址服务。
- 如果 `confirmed` 为 `false`，不要执行任何操作。
- 不要使用原始手机号或联系人姓名；应使用诸如 `家人 A` 之类的别名。

## 隐私与确认边界

所有带写操作性质的动作都需要用户明确确认。支付、真实地址使用、真实联系人访问或真实手机号分享等 L3 动作在 Demo 中被阻止，并替换为 Mock 别名。

## 示例

在确认之后，创建 Mock 活动预订、Mock 餐厅预订和出发提醒，并返回相应 handle 与取消提示。
