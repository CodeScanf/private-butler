---
name: preference-profiler
description: 提取本地生活场景下的用户目标、偏好、约束，以及用于 City-Life OS 规划的最小澄清问题。
---

# 偏好画像器

## 触发场景

当用户用自然语言描述本地生活目标时使用此 Skill，例如亲子出行、周末聚会、下班后放松，或需要安排预订与提醒的请求。

## 输入 JSON

```json
{
  "caseId": "family-weekend",
  "userGoal": "周六下午我和 5 岁孩子想出去玩，别太远，晚饭健康点，预算 500。",
  "sessionPreferences": []
}
```

## 输出 JSON

```json
{
  "constraints": {
    "timeWindow": "14:00-20:00",
    "budgetCny": 500,
    "party": { "adults": 2, "children": 1, "childAges": [5] },
    "originArea": "望京",
    "maxDistanceKm": 5,
    "preferences": ["亲子", "健康餐", "别太远"],
    "avoid": [],
    "redactedGoal": "周六下午亲子出行，联系方式已隐藏。"
  },
  "clarificationQuestion": null,
  "traceEvent": {
    "actor": "preference-profiler",
    "event": "constraints_extracted"
  }
}
```

## OpenClaw 契约

- 在任何只读规划工具运行前，先发出一条 `SkillInvocation`，并设置 `phase: "intake"`。
- 输出必须符合 `src/supervisor/protocol.ts` 中的 `ConstraintSet`。
- 如果缺少必填字段，只能输出一个简洁的 `clarificationQuestion`，且不能产生 action intents。

## 允许的工具类别

- `privacy.redact`：在记录日志前处理原始文本。
- `session.preference.lookup`：读取当前会话偏好，只读。
- 不允许使用预订、支付、联系人或地址类工具。

## 禁止行为

- 不要持久化长期用户画像。
- 不要推断敏感身份属性。
- 除非 supervisor 明确要求进入更深层的修复路径，否则不要提出超过一个澄清问题。

## 隐私与确认边界

此 Skill 只负责把用户明确表达的内容规范化为会话级约束。发出 trace event 前，必须脱敏手机号、精确地址、联系人姓名，以及类似支付信息的字符串。

## 示例

输入：`周六下午我和 5 岁孩子想出去玩，别太远，晚饭健康点，预算 500。`

输出：提取为一个 2 大 1 小、时间为 14:00-20:00、预算 500 元、偏好健康晚餐的亲子出行约束。
