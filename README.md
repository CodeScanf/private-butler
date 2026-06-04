# 全天候私人管家 Demo

这是一个基于 OpenClaw skills 规范构建的本地生活私人管家演示项目。当前版本聚焦“城市亲子下午出行”这一类任务：从自然语言需求中提取约束，生成候选行程，基于天气、预算、餐厅可用性和隐私规则做风险审查，并在用户明确确认前阻止任何敏感写操作。

项目目标不是接入真实预订平台，而是用可复现、可评测的 Mock 流程，把一个私人管家系统最关键的编排能力展示清楚：`skills` 分工、证据链、候选计划、风险门控、确认分级和执行追踪。

## 当前能力

- 从用户请求中提取时间窗、预算、出发区域、同行人数、儿童年龄、偏好和规避项。
- 为本地生活任务生成多个候选计划，并选择最优方案。
- 根据天气变化、餐厅满位、预算收紧和隐私敏感输入进行重规划。
- 对外分享前自动脱敏手机号、儿童信息和精确上下文。
- 在确认门控通过前，仅允许低风险 Mock 动作继续，其余动作保持阻塞。
- 用 UI 展示计划图、skill 调用链、trace 时间线、执行结果和评测快照。

## 当前场景

项目内置了 5 个确定性场景，全部由 `src/supervisor/fixtures.ts` 提供：

- `family-weekend`：标准亲子周末下午出行规划。
- `rain-replan`：午饭后遇雨，保留可用节点并切换为室内备选。
- `full-restaurant`：首选餐厅满位，自动切换到附近备选方案。
- `tight-budget`：预算压缩到 `¥300`，保留一项孩子有记忆点的活动。
- `privacy-check`：预订和分享同时存在，要求在明确授权前保持敏感信息脱敏。

## 技术结构

- [src/supervisor/protocol.ts](/D:/projectCode/my/private-butler/src/supervisor/protocol.ts) 定义规划、证据、风险、确认分级、执行结果等核心类型。
- [src/supervisor/fixtures.ts](/D:/projectCode/my/private-butler/src/supervisor/fixtures.ts) 提供场景、城市事件、地点夹具和工具证据。
- [src/supervisor/runtime.ts](/D:/projectCode/my/private-butler/src/supervisor/runtime.ts) 执行主管流程，产出候选方案、选中方案、风险报告、动作意图和 trace。
- [src/supervisor/evalHarness.ts](/D:/projectCode/my/private-butler/src/supervisor/evalHarness.ts) 运行评测，检查约束提取、确认门控、技能链完整性、隐私脱敏和场景回退是否达标。
- [src/App.tsx](/D:/projectCode/my/private-butler/src/App.tsx) 渲染交互式演示界面。
- [skills](/D:/projectCode/my/private-butler/skills) 目录存放与 OpenClaw 规范对齐的技能说明。

## Skills 设计

当前 Demo 使用 4 个职责单一的 skills：

- [skills/preference-profiler/SKILL.md](/D:/projectCode/my/private-butler/skills/preference-profiler/SKILL.md)
  负责把自然语言请求转换成 `ConstraintSet`，并在写入 trace 前完成基础脱敏。
- [skills/local-plan-builder/SKILL.md](/D:/projectCode/my/private-butler/skills/local-plan-builder/SKILL.md)
  负责根据约束和世界状态生成候选计划与证据，不执行任何写操作。
- [skills/risk-and-budget-guardian/SKILL.md](/D:/projectCode/my/private-butler/skills/risk-and-budget-guardian/SKILL.md)
  负责预算、隐私、儿童适配性、确认等级和阻断条件审查。
- [skills/booking-action-agent/SKILL.md](/D:/projectCode/my/private-butler/skills/booking-action-agent/SKILL.md)
  负责把已确认的 `ActionIntent` 转为 Mock 执行结果；未确认时必须返回阻塞状态。

对应到当前运行时，界面中可见的 skill 链路是：

1. `preference-profiler`
2. `local-plan-builder`
3. `risk-and-budget-guardian`
4. `consent-risk-gate`
5. `confirmed-mock-executor`

## 运行项目

先安装依赖，再启动本地开发环境：

```powershell
npm install
npm run dev
```

启动后打开终端输出的 Vite 地址即可查看演示界面。

## 评测与构建

运行评测：

```powershell
npm run eval
```

构建生产包：

```powershell
npm run build
```

`npm run eval` 会输出 JSON 结果。每个场景都会检查：

- 是否成功提取约束。
- 是否生成候选计划和有效节点。
- 是否在确认前阻止敏感执行。
- 是否保留日历占位和 trace。
- 是否展示完整且命名规范的 skill 链。
- 是否避免在 trace 中泄露原始手机号。
- 是否对超预算或特殊场景给出正确提示。

当前评测规则要求单场景得分至少达到 `90%` 才算通过。

## 演示边界

这个项目当前是一个安全的、可复现的 Demo，而不是生产管家系统。

- 不接真实支付、真实短信、真实联系人或真实地址服务。
- 预订、提醒、分享等动作均为 Mock 执行。
- 高风险或未确认动作只展示意图，不直接执行。
- 所有“城市上下文”来自本地夹具，而非实时线上数据。

这套边界是有意设计的：它让你可以在比赛或评审环境中清楚展示 OpenClaw skill 编排能力，而不会引入外部依赖和不可控副作用。
