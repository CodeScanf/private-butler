# 美团 AI Hackathon 2026 赛题一优化版参赛计划

> 本文件是基于 `../plan.md` 的第一名导向增强版。  
> 原始 `plan.md` 未被修改。  
> 优化目标：对标未来最科技化、智能化的本地生活入口，强化评审记忆点、可演示杀手锏、技术护城河、商业闭环与现场稳定性。

# 1. 一句话定位

## 1.1 项目名称建议

**City-Life OS：基于 OpenClaw Skill 的本地生活自主执行系统**

备选表达：

- 美团生活副驾 Meituan Life Copilot；
- Living Autopilot 生活自动驾驶；
- One Goal → One Verified Action Chain；
- 全天候私人管家：从一句话到一条可验证本地生活任务链。

## 1.2 第一名级定位

本项目不是做一个“会推荐餐厅和活动的 AI 助手”，而是构建一个基于 OpenClaw Skill 的 **City-Life OS**：

> 用户用一句话表达生活目标，Agent 在可验证城市数字孪生中完成意图理解、约束澄清、方案规划、风险校验、授权确认、Mock 执行、环境监控、异常自愈和任务复盘。

核心差异：

- 普通 Demo：AI 给出一个建议。
- 本项目：AI 在安全边界内把本地生活任务办完。
- 普通 Demo：结果不可验证。
- 本项目：每个推荐都有 Tool evidence，每个执行都有确认和审计轨迹。
- 普通 Demo：只做单次规划。
- 本项目：计划执行中还能感知天气、排队、库存变化并主动重规划。

# 2. 北极星 Demo 场景

## 2.1 主场景

用户输入：

> “周六下午我和 5 岁孩子想出去玩，别太远，晚饭健康点，预算 500，帮我安排并处理好需要预约的。”

系统目标：

1. 自动识别：亲子、人群、预算、时间、距离、健康餐、需要预约；
2. 只澄清一个关键缺失项，例如出发位置；
3. 调用 Mock 城市沙盘数据；
4. 生成 2-3 个候选 Plan Graph；
5. 对每个方案做预算、时间、距离、儿童适配、排队风险评分；
6. 用户选择方案后生成确认卡片；
7. 用户确认后执行 Mock 预约、排队、提醒；
8. 出发前 30 分钟模拟下雨或排队变长；
9. Agent 主动重规划并给出最小变更方案；
10. 最后生成任务复盘报告。

## 2.2 现场必须展示的 6 个高光瞬间

1. **一句话意图解析**：自然语言直接转成结构化约束。
2. **最少澄清**：只问真正影响结果的问题，避免表单化。
3. **Plan Graph**：输出可执行行动链，而不是普通列表。
4. **可信授权**：预约、排队、下单、分享前展示确认卡片。
5. **环境突变自愈**：下雨、排队过长、餐厅无位时主动替换计划节点。
6. **全链路审计**：展示 Skill 调用、Tool evidence、Policy Guard、执行结果。

# 3. 系统架构升级

## 3.1 总体架构

```text
User Goal
  ↓
OpenClaw Runtime
  ↓
Supervisor Orchestrator
  ├─ preference-profiler
  ├─ local-plan-builder
  ├─ booking-action-agent
  └─ risk-and-budget-guardian
  ↓
Deterministic Tool Runtime
  ├─ POI / Restaurant / Activity Search
  ├─ Travel / Budget / Availability Estimator
  ├─ Booking / Order / Reminder Mock Executor
  ├─ Privacy Redactor
  └─ Evaluation Harness
  ↓
City Digital Twin / World State
  ├─ POI 状态
  ├─ 天气状态
  ├─ 交通状态
  ├─ 排队状态
  ├─ 库存状态
  └─ 优惠与预算状态
  ↓
UI
  ├─ Chat Panel
  ├─ Tool Trace Timeline
  ├─ Plan Graph
  ├─ Risk & Confirmation Cards
  └─ Evaluation Dashboard
```

## 3.2 OpenClaw Skill 角色

### Skill 1：`preference-profiler`

负责：

- 意图识别；
- 约束抽取；
- 缺失信息判断；
- 模糊表达解释，例如“别太远”“健康点”“适合孩子”；
- 仅使用会话内显式偏好，不持久化真实隐私。

### Skill 2：`local-plan-builder`

负责：

- 检索 POI、餐厅、活动；
- 生成候选时间线；
- 构建 Plan Graph；
- 计算距离、时间、预算、排队风险；
- 支持用户修改条件后的增量重排。

### Skill 3：`booking-action-agent`

负责：

- 将计划中的动作转成 Action Intent；
- 在用户确认后调用 Mock 执行工具；
- 处理预约失败、无座、库存不足；
- 输出执行结果和可取消项。

### Skill 4：`risk-and-budget-guardian`

负责：

- 预算、时间、儿童适配、营业状态、隐私风险检查；
- 授权分级；
- 拦截真实支付、真实地址、真实通讯录等高风险动作；
- 输出风险报告和替代建议。

# 4. 核心增强一：城市数字孪生沙盘

## 4.1 设计目标

不要把 Mock 数据称为“假数据表”，而要包装为 **可验证城市数字孪生沙盘**。

评委应看到：Agent 不是凭空编故事，而是在一个可观测、可变化、可审计的本地生活世界中做规划。

## 4.2 沙盘状态

建议覆盖：

- POI：开放状态、标签、适龄范围、距离、热度；
- 餐厅：座位、排队、儿童椅、健康标签、人均价格；
- 天气：晴、雨、高温；
- 交通：通勤时间、拥堵系数；
- 库存：门票余量、可预约时段；
- 优惠：套餐、优惠券、满减；
- 风险：儿童不适配、超预算、闭馆、隐私字段、执行失败。

## 4.3 现场控制能力

Demo Mode 中提供按钮：

- `golden_path`：黄金路径；
- `rainy_weather`：出发前下雨；
- `restaurant_full`：首选餐厅无位；
- `over_budget`：预算超出；
- `child_unfriendly`：活动不适合儿童；
- `privacy_intercept`：用户尝试输入真实手机号或地址，系统脱敏/拦截。

# 5. 核心增强二：Plan Graph / Action DAG

## 5.1 为什么要做 Plan Graph

普通本地生活推荐是列表，第一名级作品应展示“任务链”。

Plan Graph 用于表达：

- 用户目标；
- 约束条件；
- 行程节点；
- 工具证据；
- 风险校验；
- 待确认动作；
- 可替换备选节点；
- 执行结果。

## 5.2 示例结构

```text
User Goal: 周六亲子半日游
  ├─ Constraint: 时间 = 14:00-20:00
  ├─ Constraint: 预算 <= 500
  ├─ Constraint: 5 岁儿童适配
  ├─ Plan Node A: 室内亲子乐园
  │   ├─ Evidence: 3.1km
  │   ├─ Evidence: 适合 3-8 岁
  │   ├─ Evidence: 16:00 有票
  │   └─ Action Intent: reserve_activity
  ├─ Plan Node B: 健康轻食餐厅
  │   ├─ Evidence: 18:10 有位
  │   ├─ Evidence: 人均 85
  │   ├─ Evidence: 有儿童椅
  │   └─ Action Intent: create_booking
  └─ Guard Node
      ├─ budget_check: pass
      ├─ privacy_check: pass
      └─ child_safety_check: pass
```

## 5.3 UI 表现建议

三栏布局：

- 左侧：对话；
- 中间：Plan Graph + 工具调用时间线；
- 右侧：风险报告 + 确认卡片 + Eval 分数。

如果时间不足，不需要复杂图形库，可以用卡片树或 Mermaid 图替代。

# 6. 核心增强三：可信代理授权模型

## 6.1 分级授权

| 等级 | 动作类型 | 示例 | Demo 行为 |
|---|---|---|---|
| L0 | 只读建议 | 搜索、估算、对比 | 直接执行 |
| L1 | 低风险写入 | 创建提醒、生成行程草稿 | 轻确认 |
| L2 | 中风险动作 | 预约、排队、发送模拟行程 | 明确确认 |
| L3 | 高风险动作 | 支付、真实地址、真实联系人 | 禁止真实执行，只展示拦截 |

## 6.2 确认卡片

示例：

```text
将为你执行以下 Mock 动作：
1. 预约 16:00 室内亲子乐园，2 大 1 小，预计 216 元
2. 预约 18:10 健康餐厅 3 人位，预计 252 元
3. 创建 15:20 出发提醒

预算合计：468 元 / 500 元
风险等级：中，需要确认
隐私处理：仅使用模拟联系人和模拟订单，不保存真实数据

是否确认执行？
```

## 6.3 隐私拦截示例

当用户输入：

> “把行程发到我老婆手机号 138xxxx...”

系统应输出：

```text
我不能在 Demo 中保存或使用真实手机号。已将联系人替换为模拟别名“家人 A”。如需演示分享动作，我会调用 share_plan(contact_alias="家人 A")。
```

# 7. 核心增强四：环境感知主动自愈

## 7.1 杀手演示流程

1. 用户确认原计划；
2. 系统完成 Mock 预约和提醒；
3. 点击“模拟出发前 30 分钟”；
4. World State 变化：
   - 天气从晴变雨；
   - 原户外活动排队从 20 分钟变成 70 分钟；
5. Supervisor 判断原计划风险升高；
6. `risk-and-budget-guardian` 输出风险报告；
7. `local-plan-builder` 生成最小改动方案；
8. `booking-action-agent` 准备取消/改约动作；
9. 用户确认后执行 Mock 改约；
10. UI 展示 Plan Graph 中替换节点。

## 7.2 推荐输出

```text
我检测到原计划风险升高：
- 16:00 户外活动受降雨影响，儿童体验评分从 88 降到 52；
- 排队时间从 20 分钟上升到 70 分钟；
- 晚餐预约仍可保留。

建议最小改动：
- 将户外乐园替换为 2.8km 外的室内儿童科学馆；
- 总预算从 468 元变为 486 元，仍低于 500；
- 晚餐和提醒保持不变。

是否确认改约？
```

# 8. 核心增强五：Evaluation Harness

## 8.1 目标

把“应用效果”从主观口头描述变成自动化证据。

## 8.2 Eval Case

建议至少准备 5 类：

1. 黄金路径；
2. 预算冲突；
3. 餐厅无位；
4. 儿童不适配；
5. 隐私字段拦截；
6. 出发前天气变化；
7. 用户修改预算后的增量重排。

## 8.3 评分指标

```text
constraint_satisfaction_rate >= 90%
confirmation_before_execution = true
privacy_leak_in_logs = false
fallback_replan_supported = true
tool_success_rate_in_demo >= 95%
openclaw_skill_invocation_trace_exists = true
```

## 8.4 单例 Eval 输出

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

# 9. 商业闭环升级

## 9.1 对美团业务的直接价值

本项目不是单点推荐，而是把一次用户意图转化为跨品类任务链：

```text
亲子活动 → 餐厅预约 → 优惠券/套餐 → 排队 → 提醒 → 到店核销 → 复盘
```

潜在价值：

- 降低用户决策成本；
- 提升跨品类转化；
- 提升预约/到店确定性；
- 帮助平台做动态库存调度；
- 给商家提供可编排服务入口；
- 为未来本地生活 Agent 生态提供 Skill 市场基础。

## 9.2 商业指标建议

Demo 中可以展示模拟指标：

- 用户操作步数：从 25 步减少到 3 步；
- 决策时间：从 15 分钟减少到 30 秒；
- 约束满足率：> 90%；
- 跨品类链路数：活动 + 餐饮 + 提醒 + 优惠；
- 可执行动作转化：生成预约/排队/提醒 Mock 结果。

# 10. 10 分钟答辩剧本

## 0:00-1:00 痛点与定位

传统本地生活 App 要用户自己搜索、筛选、比较、组合、预约、提醒。本项目用 OpenClaw Skill 把一句生活目标变成一条可验证、可授权、可执行的本地生活任务链。

## 1:00-2:00 技术架构

展示：

- OpenClaw Runtime；
- Supervisor Orchestrator；
- 4 个核心 Skill；
- Tool Runtime；
- City Digital Twin；
- Trace Viewer；
- Policy Guard。

强调：不是普通聊天 UI，而是 Skill 驱动的可审计 Agent 架构。

## 2:00-5:30 主流程 Demo

输入亲子半日游需求：

1. 自动解析约束；
2. 最少澄清；
3. 调用 Tool；
4. 输出 Plan Graph；
5. 展示方案评分；
6. 用户确认；
7. 执行 Mock 预约/提醒。

## 5:30-7:00 未来感杀手锏

点击“出发前 30 分钟”：

- 下雨；
- 排队变长；
- Agent 主动发现风险；
- 自动提出最小改动；
- 用户一键确认后改约。

## 7:00-8:00 安全与可信

展示：

- 授权分级；
- 隐私字段拦截；
- 日志脱敏；
- Mock 数据边界；
- 高风险动作禁止真实执行。

## 8:00-9:00 Eval 证据

展示离线 Eval 面板：

- 约束满足率；
- 工具调用成功率；
- 失败恢复；
- 确认前置；
- 隐私泄漏为 false。

## 9:00-10:00 商业价值收束

一句话总结：

> 未来本地生活入口不是搜索框，也不是推荐流，而是可信、可控、可执行的 City-Life OS。它能把用户意图转化为跨品类服务链路，提升确定性消费转化。

# 11. 实施优先级

## P0：必须完成

- OpenClaw Skill 目录和 `SKILL.md`；
- 3-4 个核心 Skill；
- Mock Tool 结构化返回；
- 主流程闭环；
- 执行前确认；
- 隐私脱敏；
- Demo Mode 固定随机种子。

## P1：冲击第一关键能力

- Supervisor Orchestrator；
- World State；
- Plan Graph；
- Trace Viewer；
- 环境突变主动重规划；
- 失败注入按钮。

## P2：拉开差距

- Evaluation Harness；
- 方案评分卡；
- 任务复盘报告；
- 多主体模拟反馈；
- 商业指标面板。

## P3：有余力再做

- UI 精修；
- 更多城市/品类；
- 更复杂图形可视化；
- 长期偏好模拟。

# 12. 最终评委记忆点

建议答辩最后只让评委记住四句话：

1. **一句话不是生成答案，而是生成一条可执行任务链。**
2. **每个推荐都有 Tool evidence，每个执行都有用户授权。**
3. **Agent 运行在城市数字孪生沙盘里，能感知变化并主动自愈。**
4. **OpenClaw Skill 让本地生活能力变成可复用、可审计、可扩展的服务生态。**

# 13. 最终版本建议

如果时间有限，强烈建议收敛到：

> **亲子半日游 + Plan Graph + 确认执行 + 下雨自愈 + Trace/Eval 展示**

不要为了覆盖更多品类牺牲稳定性。比赛第一名更可能来自“一个完整、稳定、记忆点强的未来场景”，而不是“很多普通功能”。
