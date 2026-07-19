# UnixTick 项目状态

| 项目 | 当前状态 |
|---|---|
| 状态日期 | 2026-07-20 |
| 当前阶段 | M1 Core 启动准备 |
| 产品状态 | MVP 范围已确认 |
| 技术状态 | `web/` + Vanilla TypeScript + Vite 已附条件接受；发布级核心尚未实现和验证 |
| 设计状态 | 前端设计已迭代至内部 V1.6，正式静态交互原型已形成 |
| 发布状态 | 未达到发布门槛 |
| 当前唯一优先事项 | 执行 UT-002：完成安全 Git 初始化、最小 `web/` 工程和 M1 Core 正确性底座 |

## 1. 当前结论

UnixTick 已完成从竞品研究到 MVP PRD、技术架构、品牌和前端交互设计的主要决策。下一阶段不是继续增加页面功能，而是把已确认的产品和技术要求落实为可测试、可部署的正式实现。

当前 `timestamp-converter-html-prototype/` 是正式 UX/视觉参考，但其中仍存在与发布级技术基线不完全一致的实现，不能直接视为可上线版本。

## 2. 已完成

- [x] 十个时间戳工具站的初步竞品研究；
- [x] 英文单页 MVP 产品范围、P0/P1 和发布门槛；
- [x] 纯静态架构、`BigInt`、Temporal Adapter、IANA 时区、Hash Share 等技术决策；
- [x] UnixTick 品牌名和 `unixtick.com` 内部采用决策；
- [x] 桌面端、移动端、组件、状态、文案和无障碍设计方案；
- [x] 静态三文件交互原型；
- [x] 一轮前端交互评审及 V1.2–V1.6 设计整改；
- [x] 采用轻量混合协作方案，并建立项目总控入口。
- [x] 完成 UT-001 审计并附条件接受正式工程、Git 边界和历史实验身份。

## 3. 尚未完成或尚未验证

### P0：发布正确性

- [ ] 将核心转换实现为独立、可测试的严格解析与 `BigInt` 模块；
- [ ] 实现并验证 Temporal Adapter 的原生/Polyfill 路由；
- [ ] 替换发布路径中的手写 DST offset 试探算法；
- [ ] 完整验证公元 0001–0099、负数亚秒、微秒和纳秒精度；
- [ ] 验证 DST nonexistent/ambiguous 两类当地时间；
- [ ] 验证 Timestamp 与 Date 两种 Hash 分享状态可完整恢复；
- [ ] 确认所有分析和错误监控均不采集转换值或完整 Hash。

### P1：产品与发布质量

- [ ] Chrome、Firefox、Safari 的时区和 DST 回归；
- [ ] iOS Safari 与 Android Chrome 真机端到端检查；
- [ ] 键盘、屏幕阅读器、200% 缩放和触控目标检查；
- [ ] Copy 失败、无效分享状态和长值布局验证；
- [ ] Privacy、Terms、robots.txt、sitemap、canonical 和结构化数据；
- [ ] 性能、可访问性和生产构建验证；
- [ ] 部署、监控与回滚流程。

## 4. 当前有效成果

| 成果 | 当前身份 | 说明 |
|---|---|---|
| `docs/timestamp-competitor-research.md` | 有效研究输入 | 流量数据仍是定性优先级，不是精确流量结论 |
| `docs/timestamp-converter-mvp-prd-v1.md` | 当前产品基线 | 内部版本 V1.3 |
| `docs/timestamp-converter-technical-decisions-v1.md` | 当前技术基线 | Accepted，内部版本 V1.1 |
| `docs/timestamp-converter-frontend-design-v1.md` | 当前设计基线 | 内部版本 V1.6；冲突时以后续修订章节为准 |
| `docs/timestamp-converter-frontend-interaction-review-v1.md` | 整改与回归依据 | 部分已进入设计，发布级实现和验证仍未闭环 |
| `docs/unixtick-brand-domain-decision-v1.md` | 当前品牌决策 | 外部权利和域名状态待核验 |
| `timestamp-converter-html-prototype/` | 当前正式交互原型 | 用于 UX/视觉参考，不代表发布级正确性 |
| `timestamp-converter-visual-exploration-v1/` | 参考探索 | 不用于正式验收，不自动替代当前设计 |
| `timestamp-converter-prototype/` | 历史技术实验 | 不作为当前开发入口；是否归档待单独处理 |

## 5. 近期里程碑

| 里程碑 | 目标 | 状态 | 完成信号 |
|---|---|---|---|
| M0 项目治理 | 建立 C 方案总控入口 | 已完成 | Brief、Status、Decisions 可供新对话接管 |
| M1 Core | 严格解析、`BigInt`、单位换算、UTC/ISO、单元测试 | 启动准备 | 核心测试全部通过且 UI 不直接承载算法 |
| M2 Timezone | Temporal Adapter、IANA、Date to Timestamp、DST | 待开始 | 时区黄金用例和 DST 用例通过 |
| M3 Product Shell | 正式 UI、分享、复制、SEO、隐私、无障碍 | 待开始 | PRD P0 和交互回归清单通过 |
| M4 Release | 生产构建、跨浏览器、真机、部署和监控 | 待开始 | PRD 发布门槛关闭或形成明确风险决策 |

## 6. 阻塞与待确认事项

以下事项目前不阻塞 M1，但会在相应阶段升级为阻塞项：

| 事项 | 当前状态 | 最迟决策点 |
|---|---|---|
| 正式实现目录和构建方式 | 已附条件接受 `web/` + Vanilla TypeScript + Vite；执行护栏见 ADR-011 和 `handoffs/UT-002-m1-core-bootstrap.md` | 已关闭 |
| Temporal Polyfill 最终版本 | 待兼容性试验 | M2 开始前 |
| `unixtick.com` 注册状态、商标和近似产品 | 未完成外部核验 | 公开发布前 |
| 最终 Logo 资产 | 待定 | M3 视觉收口前 |
| Feedback 入口 | 待定 | M3 内容收口前 |
| 分析服务 | 待定，可选择 MVP 不接入 | M3 隐私检查前 |
| Privacy 与 Terms 正式文本 | 待定 | M4 发布前 |

## 7. 最近验证记录

| 日期 | 验证范围 | 结果 | 剩余风险 |
|---|---|---|---|
| 2026-07-20 | 协作文档、专业文档关系和三套原型身份的只读审计 | 已确认权威来源和当前基线；C 方案入口建立 | 尚未对正式原型执行发布级功能、浏览器或真机验收 |
| 2026-07-20 | 正式实现目录、构建方案、测试能力、构建产物与 Git 边界只读审计 | 已形成 `UT-001` 交接；HTML 原型核心冒烟 8/8 通过，历史预构建壳测试 2/2 通过 | 审计时 A/B/C 待确认，现已由下一条总控验收关闭；仍未做构建、浏览器或真机验收 |
| 2026-07-20 | 项目总控与独立架构、Git、产品三向验收 | A/B/C 附条件通过；D-015 至 D-017 Accepted；UT-002 可启动 | UT-001 的冒烟命令和环境仍需在 UT-002 开工记录中补齐；未创建工程或 Git 仓库 |

## 8. 更新规则

在以下时点更新本文件：

- 里程碑开始、完成或被阻塞；
- 跨对话或跨天暂停任务；
- 正式代码、原型或文档基线发生变化；
- 发布门槛获得新的验证证据；
- 待定项被确认、否决或延期。

本文件只记录当前状态和证据索引，不复制 PRD、ADR 或详细设计内容。历史原因写入对应专业文档或 `DECISIONS.md`。
