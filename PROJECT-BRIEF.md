# UnixTick 项目简报

| 项目 | 当前结论 |
|---|---|
| 产品名称 | UnixTick |
| 主域名 | `unixtick.com`，正式发布前仍需完成注册状态、商标及近似产品核验 |
| 产品形态 | 面向全球用户的英文单页 Unix 时间戳转换工具 |
| 当前阶段 | MVP 产品、技术与前端设计基线已形成；准备进入发布级实现与验证 |
| 当前状态入口 | [`STATUS.md`](STATUS.md) |
| 决策索引 | [`DECISIONS.md`](DECISIONS.md) |

## 1. 产品目标

UnixTick 帮助开发者和技术用户快速、准确地完成 Unix 时间戳与日期时间的双向转换，并明确展示单位、时区和精度解释。

核心价值：

- 无需注册，打开即用；
- 转换在浏览器本地完成；
- 支持秒、毫秒、微秒和纳秒输入；
- 支持 UTC、本地时区和可搜索 IANA 时区；
- 对自动单位识别、DST、非法输入和精度边界给出可理解反馈；
- 页面简洁、响应式、可访问，适合全球英文用户。

## 2. MVP 范围

MVP 包含：

- Current Unix Timestamp；
- Timestamp to Date；
- Date to Timestamp；
- 秒、毫秒、微秒、纳秒；
- UTC、本地时区和 IANA 时区；
- Copy、Pause/Resume 和 Hash Share；
- 英文解释内容、基础 SEO、隐私说明；
- 移动端、键盘和基础无障碍支持。

MVP 不包含：

- 简体中文或其他语言版本；
- 用户系统、数据库和服务器转换 API；
- 批量转换、CSV、JWT、Snowflake 等扩展工具；
- 商业化模块；
- 暗色模式。

完整产品范围和验收标准以 [`docs/timestamp-converter-mvp-prd-v1.md`](docs/timestamp-converter-mvp-prd-v1.md) 为准。

## 3. 已锁定的实现边界

- 采用纯静态、客户端本地计算架构；
- 核心精确数值使用 `BigInt` 纳秒模型；
- 任意 IANA 时区和 DST 处理通过 Temporal Adapter 隔离；
- 分享状态仅在用户点击 Share 时写入 URL Hash；
- 不把输入值、日期值或完整 Hash 发送给分析服务；
- 静态 HTML 原型用于设计和交互验证，不等同于发布级正确性实现。

完整技术依据以 [`docs/timestamp-converter-technical-decisions-v1.md`](docs/timestamp-converter-technical-decisions-v1.md) 为准。

## 4. 当前成果身份

| 路径 | 身份 | 是否作为当前 UX/视觉基线 |
|---|---|---:|
| `timestamp-converter-html-prototype/` | 当前正式静态交互原型，承载已确认的信息架构和交互方向 | 是；正式代码实现基线尚未建立 |
| `timestamp-converter-visual-exploration-v1/` | Meridian 视觉探索，保留用于比较品牌表现 | 否，未经产品确认不得迁入正式方案 |
| `timestamp-converter-prototype/` | 较早的 React/Vinext 技术与托管实验，仍含旧品牌和非 MVP 脚手架 | 否，不作为当前开发入口 |

是否移动或归档旧目录需要单独决策。在此之前，不删除、不覆盖，也不从旧原型反向修改产品基线。

## 5. 信息权威来源

| 信息类型 | 权威来源 |
|---|---|
| 工作区执行和交付约束 | [`../AGENTS.md`](../AGENTS.md) |
| 长期协作习惯 | [`../codex-working-agreement.md`](../codex-working-agreement.md) |
| 当前进度、有效成果和下一步 | [`STATUS.md`](STATUS.md) |
| 决策查找入口 | [`DECISIONS.md`](DECISIONS.md) |
| 竞品事实与研究限制 | [`docs/timestamp-competitor-research.md`](docs/timestamp-competitor-research.md) |
| 产品范围、优先级和发布验收 | [`docs/timestamp-converter-mvp-prd-v1.md`](docs/timestamp-converter-mvp-prd-v1.md) |
| 架构、算法和技术约束 | [`docs/timestamp-converter-technical-decisions-v1.md`](docs/timestamp-converter-technical-decisions-v1.md) |
| 当前 UI 与交互规范 | [`docs/timestamp-converter-frontend-design-v1.md`](docs/timestamp-converter-frontend-design-v1.md) 中最新有效章节 |
| 原型问题和整改依据 | [`docs/timestamp-converter-frontend-interaction-review-v1.md`](docs/timestamp-converter-frontend-interaction-review-v1.md) |
| 品牌与域名内部决策 | [`docs/unixtick-brand-domain-decision-v1.md`](docs/unixtick-brand-domain-decision-v1.md) |

当不同文档发生冲突时，先按信息类型寻找上表中的权威来源；仍无法判断时，将冲突记录到 `STATUS.md`，交由项目总控对话决策，不自行扩大或改变产品范围。

## 6. 协作方式

本项目采用轻量混合协作：

- 当前产品经理对话负责目标、范围、优先级、跨方向决策和最终验收；
- 长期、多轮工作使用独立专项对话；
- 一次性、边界明确的并行审查可使用 Sub-agent；
- 只有跨对话、跨天、多人接力、高风险或涉及多份权威文档的任务，才创建 `handoffs/` 交接文件；
- 每个里程碑完成、跨对话暂停或正式成果身份变化时，更新 `STATUS.md`。

新对话接管项目时，先阅读本文件和 `STATUS.md`，再阅读任务相关的专业文档，无需加载全部历史对话。
