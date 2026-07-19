# UnixTick 决策索引

本文件用于快速查找已确认决策，不替代 PRD、ADR、设计或品牌决策正文。需要理解背景、备选方案、后果和重评条件时，应打开“权威来源”。

| ID | 决策 | 状态 | 日期 | 权威来源 |
|---|---|---|---|---|
| D-001 | MVP 仅上线英文单页，其他语种后续建设独立本地化内页 | Accepted | 2026-07-19 | [`docs/timestamp-converter-mvp-prd-v1.md`](docs/timestamp-converter-mvp-prd-v1.md) |
| D-002 | MVP 采用纯静态架构，不依赖数据库、用户系统或服务器转换 API | Accepted | 2026-07-19 | [`docs/timestamp-converter-technical-decisions-v1.md`](docs/timestamp-converter-technical-decisions-v1.md)，ADR-001 |
| D-003 | 核心精确数值使用 `BigInt` 纳秒模型 | Accepted | 2026-07-19 | 同上，ADR-002 |
| D-004 | 任意 IANA 时区和 DST 使用 Temporal Adapter，隔离原生与 Polyfill | Accepted | 2026-07-19 | 同上，ADR-003 |
| D-005 | 时区列表优先使用浏览器能力，不随项目打包完整 tzdata | Accepted | 2026-07-19 | 同上，ADR-004 |
| D-006 | 支持 Auto 单位识别并显示检测单位和置信度；范围与边界严格限制 | Accepted | 2026-07-19 | 同上，ADR-005；PRD 7.3 |
| D-007 | 只有用户点击 Share 时才将转换状态写入 URL Hash | Accepted | 2026-07-19 | 同上，ADR-006；PRD 7.7 |
| D-008 | 日期输入使用原生 Date、Time 与独立 Milliseconds 字段 | Accepted | 2026-07-19 | 同上，ADR-007 |
| D-009 | 页面展示格式与复制格式分离，复制值必须确定且不被视觉省略 | Accepted | 2026-07-19 | 同上，ADR-008 |
| D-010 | 分析事件不得包含输入值、日期值或完整 Hash | Accepted | 2026-07-19 | 同上，ADR-009；PRD 11 |
| D-011 | 使用静态 SEO 内容和客户端渐进增强，Hash 状态不生成索引页面 | Accepted | 2026-07-19 | 同上，ADR-010 |
| D-012 | 品牌采用 UnixTick，主域名按 `unixtick.com` 规划 | Accepted，外部核验未完成 | 2026-07-20 | [`docs/unixtick-brand-domain-decision-v1.md`](docs/unixtick-brand-domain-decision-v1.md) |
| D-013 | `timestamp-converter-html-prototype/` 是当前正式交互基线；Meridian 仅为视觉探索 | Accepted | 2026-07-20 | [`docs/timestamp-converter-frontend-design-v1.md`](docs/timestamp-converter-frontend-design-v1.md)，第 29、34 节 |
| D-014 | 项目采用轻量混合协作：三个总控入口、专项对话按需、handoff 按触发条件创建 | Accepted | 2026-07-20 | 本文件；[`PROJECT-BRIEF.md`](PROJECT-BRIEF.md) 第 6 节 |
| D-015 | 正式实现位于 `web/`，采用 Vanilla TypeScript + Vite；生产运行时保持纯静态 | Accepted with conditions | 2026-07-20 | [`docs/timestamp-converter-technical-decisions-v1.md`](docs/timestamp-converter-technical-decisions-v1.md)，ADR-011；[`handoffs/UT-001-formal-implementation-audit.md`](handoffs/UT-001-formal-implementation-audit.md) |
| D-016 | `timestamp-converter-project/` 作为新的本地 Git 根；初始化前精确忽略嵌套历史仓库 | Accepted with conditions | 2026-07-20 | 同上，ADR-011 |
| D-017 | React/Vinext 原型保留为历史技术实验，不参与正式实现，后续单独做可恢复归档 | Accepted | 2026-07-20 | 同上，ADR-011 |

## 决策状态说明

- `Proposed`：已提出，尚未确认；
- `Accepted`：当前执行基线；
- `Accepted with conditions`：方向已确认，执行时必须满足权威来源列出的护栏；
- `Superseded`：已被新决策替代，保留历史原因；
- `Rejected`：已评估但不采用；
- `Needs review`：重评条件已出现，需要重新决策。

## 维护规则

- 本索引只写一句决策摘要和权威来源，不复制详细论证；
- 产品范围变化写入 PRD，技术变化新增或更新 ADR，视觉与交互变化写入当前设计规范；
- 重大决策变更不得静默覆盖旧原因，应新增决策记录并把旧项标为 `Superseded`；
- 决策一旦影响当前阶段、下一步或发布门槛，同时更新 `STATUS.md`。
