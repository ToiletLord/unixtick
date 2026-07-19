# UT-001 正式实现目录与构建方式审计交接

| 项目 | 结果 |
|---|---|
| 总控验收 | 2026-07-20 附条件通过 |
| 决策 A | 接受 `web/` + Vanilla TypeScript + Vite |
| 决策 B | 接受项目根本地 Git；必须先精确忽略嵌套旧仓库 |
| 决策 C | 接受历史实验原地保留、待单独可恢复归档 |
| 后续任务 | [`UT-002-m1-core-bootstrap.md`](UT-002-m1-core-bootstrap.md) |

## 目标

让项目总控基于可复核的现状，确认 UnixTick 发布级实现的目录、构建方式、Git 边界与 M1 Core 启动范围。

## 当前结论

建议采用：

> 在 `web/` 建立无框架的 Vanilla TypeScript + Vite 静态工程；以项目根目录作为正式 Git 仓库；保留当前 HTML 原型作为 UX/视觉基线，不延续 React/Vinext 实验。

这里的 Vite 仅承担 TypeScript 转译、依赖打包、静态生产构建与测试协同。产品运行时仍是无需服务器、数据库、账号或转换 API 的纯静态浏览器应用。

该建议已由项目总控在 2026-07-20 附条件接受，正式决策见 `../DECISIONS.md` 的 D-015 至 D-017 和技术基线 ADR-011。具体执行必须遵守 `UT-002-m1-core-bootstrap.md` 的护栏。

## 背景与权威输入

- [`../PROJECT-BRIEF.md`](../PROJECT-BRIEF.md)：产品边界、成果身份与权威来源表；
- [`../STATUS.md`](../STATUS.md)：当前阶段为“发布级实现准备”，唯一优先事项是确定正式实现目录与构建方式；
- [`../DECISIONS.md`](../DECISIONS.md)：D-002 至 D-011 已锁定静态架构、BigInt、Temporal Adapter、Hash 分享与静态 SEO；
- [`../docs/timestamp-converter-mvp-prd-v1.md`](../docs/timestamp-converter-mvp-prd-v1.md)：MVP 范围、验收与发布门槛；
- [`../docs/timestamp-converter-technical-decisions-v1.md`](../docs/timestamp-converter-technical-decisions-v1.md)：技术结论为“纯静态部署 + TypeScript + BigInt 纳秒核心 + Temporal Adapter + 浏览器 Intl + Hash 分享”；
- [`../docs/timestamp-converter-frontend-design-v1.md`](../docs/timestamp-converter-frontend-design-v1.md)：V1.6 设计基线与三套原型身份；
- [`../docs/timestamp-converter-frontend-interaction-review-v1.md`](../docs/timestamp-converter-frontend-interaction-review-v1.md)：原型发布风险与回归要求。

## 审计范围与边界

本次完成了三套原型、构建配置、依赖、测试、构建产物和 Git 状态的只读审计。

本任务不包含：

- 迁移或重写正式代码；
- 初始化项目级 Git 仓库；
- 修改、删除或归档任一原型；
- 安装依赖、重建旧产物或修复旧实验；
- 选择 Temporal Polyfill 的最终版本；
- 发布、绑定远程仓库或部署。

## 现状与证据

### 1. 正式 HTML 交互原型

[`../timestamp-converter-html-prototype/`](../timestamp-converter-html-prototype/) 是当前唯一正式 UX/视觉基线。其三文件可直接打开、无网络依赖，信息架构、英文内容、Hash 分享、时区选择、Copy、Pause/Resume 与多数交互状态均可用于正式实现的行为参考。

但它不是发布级代码基线：

- 约 780 行逻辑集中在单一 [`script.js`](../timestamp-converter-html-prototype/script.js) 中，Domain Core、DOM、Clipboard、Hash、时区与 UI 未隔离；
- 使用 `BigInt`、floor division 与部分 DST 交互，但没有自动化测试工程；
- 检测到原生 Temporal 才使用它；否则回退到 `Intl + Date + offset` 试探。这与 ADR-003 的发布级 Temporal Adapter 要求不一致；
- 未形成正式构建、依赖锁定、`robots.txt`、`sitemap.xml`、结构化数据和跨浏览器验证闭环。

结论：保留 HTML、CSS、文案、可访问结构和已确认交互方向；核心时间算法、Temporal 路径和状态管理应模块化重写，不整体复制 `script.js`。

### 2. Meridian 视觉探索

[`../timestamp-converter-visual-exploration-v1/`](../timestamp-converter-visual-exploration-v1/) 是独立视觉探索，不是正式基线。其脚本只覆盖简化的秒/毫秒转换与少量时区，没有 BigInt、Date to Timestamp、DST、Hash 恢复或测试能力。

结论：完整保留用于品牌比较；不迁移深色 Current 卡、刻度轨道、结果面板或配色，除非产品总控另行批准视觉替换。

### 3. React/Vinext 历史技术实验

[`../timestamp-converter-prototype/`](../timestamp-converter-prototype/) 是唯一现有 Git 仓库，但不适合作为正式入口：

- 依赖 React、Next、Vinext、Cloudflare Worker、Drizzle、ChatGPT Auth、Sites 配置等非 MVP 必需脚手架；
- 预构建产物含 `dist/server/index.js` 和 Worker，`dist/client/` 没有 `index.html`，不构成可直接静态部署的成品；
- 核心组件仍包含硬编码时区、手写 DST 试探、旧品牌和不足的 Hash 恢复；
- 仅有 2 个服务端渲染壳测试，未覆盖时间换算、负数亚秒、0001–0099、DST、Hash 或无障碍；
- `node_modules` 约 713 MB，且 pnpm junction 指向已不存在的旧目录，当前 lint 无法运行；
- 仓库无远程，只有一个提交 `ca74dc1 Build timestamp converter prototype`。

结论：不继续开发、不作为正式代码基线。可将其中的少量 BigInt 写法、英文内容或图片仅作为参考；不直接复制组件或配置。

## 只读验证证据

已完成：

- 两套静态原型的 JavaScript 语法检查通过；
- 正式 HTML 原型的 8 项核心冒烟检查通过：`-1 ns`、9 位纳秒保留、11/14/17 位 Auto 边界、`0001-01-01 UTC`、New York DST gap 与 overlap；
- 历史实验的既有预构建测试通过 2/2，仅证明 SSR 产品壳和元信息可渲染；
- 历史实验 lint 未执行成功，原因是现有 `node_modules` 的 `eslint` 链接目标不存在；
- 未运行构建，以避免只读审计改写旧 `dist/`；
- 未做浏览器、真机、屏幕阅读器或网络验证，不能将本次审计视为发布验收。

## 方案比较

| 方案 | 静态部署 | 测试与类型能力 | 性能/SEO | 维护与迁移 | 结论 |
|---|---|---|---|---|---|
| 继续原生 HTML/CSS/JS | 强 | 需另建工具链；与“TypeScript”基线不完全一致 | 强 | 初期低、单文件继续膨胀 | 不推荐作为发布级源码 |
| Vanilla TypeScript + Vite | 强；产物为 `dist/` 静态文件 | 强；适合 Vitest、Playwright、`tsc --noEmit` | 强；无框架运行时，静态 HTML 承载 SEO | 模块边界清晰，迁移成本低 | 推荐 |
| React/Vite | 可行 | 强 | 可接受 | 对单页工具没有足够收益 | 暂不采用 |
| 延续 React/Vinext/SSR 实验 | 当前不满足纯静态 | 现有测试不足 | 有额外框架/Worker成本 | 迁移和维护成本最高 | 明确不采用 |

如果未来发展出大量英文专题页或本地化内容页，可按 ADR-010 的重评条件引入静态站点生成；这不影响当前转换核心仍保持浏览器本地运行。

## 建议的正式目录与模块边界

```text
timestamp-converter-project/       # 建议的正式 Git 根
├─ docs/
├─ handoffs/
├─ web/                             # 正式 Vite 项目根
│  ├─ index.html                    # 静态 SEO 内容与应用入口
│  ├─ package.json
│  ├─ vite.config.ts
│  ├─ tsconfig.json
│  ├─ src/
│  │  ├─ main.ts
│  │  ├─ core/                      # 严格解析、BigInt、单位、范围、格式、error code
│  │  ├─ datetime/                  # DateTimeEngine 与原生/Polyfill Temporal Adapter
│  │  ├─ application/               # 用例编排与转换状态
│  │  ├─ browser/                   # Intl、Clock、Hash、Clipboard、Storage
│  │  ├─ ui/                        # DOM 组件和技术状态到文案的映射
│  │  └─ styles/
│  ├─ public/                       # robots、sitemap、图标等静态资源
│  ├─ tests/
│  │  ├─ unit/
│  │  ├─ timezone/
│  │  ├─ integration/
│  │  └─ e2e/
│  └─ dist/                         # 忽略，不提交
├─ timestamp-converter-html-prototype/
├─ timestamp-converter-visual-exploration-v1/
└─ timestamp-converter-prototype/   # 暂留的嵌套历史仓库
```

测试分层建议：

- 单元测试：严格整数、秒/ms/µs/ns、负数 floor division、Auto、0001–9999、确定性 ISO；
- 时区测试：Temporal Adapter、UTC、Shanghai、New York、London、Kathmandu、Lord Howe、Apia，以及 DST 两类；
- 集成测试：Hash 序列化/恢复、无效状态回退、Copy 与 Clock 快照；
- 端到端测试：360/768/1280、键盘、长数字、Share、Timezone picker；Playwright 作为跨引擎自动化补充，Safari/iOS 真机仍单独验收。

## Git 建议

建议正式 Git 根为 `timestamp-converter-project/`，这样代码、测试、PRD/ADR、状态与交接文件能处于同一可追溯历史中。

当前 `C:\Users\12587\Documents\网站\.git` 是空目录而非可用仓库；项目根也尚无 Git。历史实验目录内存在独立仓库，且工作区有未提交的 README、预览脚本和 `.vite` 缓存。

确认前的约束：

- 不触碰嵌套 `.git`、未提交 README 或预览脚本；
- 不将历史实验转换为 submodule；
- 不删除旧 `dist/`、`node_modules/` 或缓存。

获确认后的建议顺序：

1. 在项目根初始化新的本地 Git 仓库；
2. 增加项目级 `.gitignore`，忽略依赖、构建、缓存、覆盖率、Playwright 报告与 `*.tsbuildinfo`；
3. 暂时忽略整个嵌套历史仓库，避免误把其作为 Gitlink；
4. 在单独获批后，再以 Git bundle 或可恢复归档方式保存旧历史并处理目录；
5. M1 使用短期分支 `feature/m1-core`；每次提交只聚焦一个可验证目标；不创建远程、不 push。

## 需要项目总控确认的决策

### 决策 A：正式技术入口

是否接受“`web/` + Vanilla TypeScript + Vite”作为正式实现基线？

建议：接受。它满足 D-002 至 D-011，避免把 UX 原型的单文件实现或历史实验的 SSR/Worker 负担带入发布路径。

### 决策 B：Git 仓库边界

是否允许将 `timestamp-converter-project/` 初始化为新的本地 Git 根，并暂时忽略嵌套的历史 Vinext 仓库？

建议：允许。该操作不处理旧仓库历史、不创建远程，先为正式实现建立独立、清晰的版本记录。

### 决策 C：历史实验的后续身份

是否同意将 `timestamp-converter-prototype/` 标为“历史技术实验，待单独归档”，不参与正式实现？

建议：同意。暂时原地保留，待确认可恢复归档方案后再移动或清理。

## 获确认后的下一步规划

### M1 Core：先建立正确性底座

1. 创建 `web/` 工程、锁定依赖和本地 Git 忽略规则；
2. 实现无副作用的 `core/`：严格解析、BigInt 纳秒模型、单位换算、Auto/confidence、范围校验与稳定 error code；
3. 实现 UTC/ISO 确定性格式，包括负数亚秒与 0001–0099；
4. 增加对应单元与属性/往返测试；
5. 运行 typecheck、lint、单元测试、生产构建；
6. 回写 `STATUS.md` 验证证据。

### M2 Timezone：只通过 Adapter 处理 IANA/DST

1. 评估并锁定 Temporal Polyfill 版本；
2. 实现原生优先、按需加载 Polyfill 的 `DateTimeEngine`；
3. 完成 Date to Timestamp、IANA 列表、DST nonexistent/ambiguous 与时区回归；
4. 在 Chrome、Firefox、Safari 进行测试，并记录不确定项。

### M3 Product Shell：迁移已确认体验，而非复制原型算法

1. 将正式 HTML 原型的结构、文案、视觉 token 与无障碍行为迁入 `ui/`；
2. 实现 Copy、Pause/Resume、Hash Share、SEO、Privacy、响应式与无障碍；
3. 通过 E2E、键盘、360px、200% 缩放和网络隐私检查。

### M4 Release：关闭发布门槛

完成生产构建、跨浏览器、iOS/Android 真机、性能、无障碍、Privacy/Terms、robots、sitemap、结构化数据、部署与回滚验证。

## 验收标准

本交接的完成标准：

- 项目总控能区分已接受基线、审计事实与待确认建议；
- 三套原型的身份和不可迁移边界明确；
- 正式技术入口、Git边界与历史实验处理有可执行的决策选项；
- 获确认后，专项开发可按 M1 → M4 顺序启动且无需重新审计；
- 未在确认前改变代码、原型、Git 或部署状态。

## 完成回写

- 本交接已在 `../STATUS.md` 的“最近验证记录”中建立索引；
- 总控确认决策 A/B/C 后：更新 `../DECISIONS.md`，并将 `../STATUS.md` 的正式实现目录与构建方式从“待确定”更新为已确认；
- M1 启动时：更新 `../STATUS.md` 里程碑状态；
- 如果确认改变技术基线，同时更新 `../docs/timestamp-converter-technical-decisions-v1.md`。

## 验证证据附录（UT-002 开工补齐）

记录时间：2026-07-20，Windows PowerShell 5.1。项目路径为
`C:\Users\12587\Documents\网站\timestamp-converter-project`。

### 工具环境

系统 `PATH` 中没有 `node`（`Get-Command node` 返回不存在），因此使用 Codex 随附运行时：

```text
Node: v24.14.0
pnpm: 11.9.0
Node executable:
C:\Users\12587\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe
pnpm executable:
C:\Users\12587\.cache\codex-runtimes\codex-primary-runtime\dependencies\bin\fallback\pnpm.cmd
```

### 8/8 核心冒烟

工作目录：`timestamp-converter-project/`。

实际命令：

```powershell
& 'C:\Users\12587\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe' -e "require('./timestamp-converter-html-prototype/script.js'); const c=globalThis.TimestampConverterCore; const checks=[['neg-ns',c.isoFromNanoseconds(-1n,'ns')==='1969-12-31T23:59:59.999999999Z'],['ns-precision',c.isoFromNanoseconds(1704067200123456789n,'ns')==='2024-01-01T00:00:00.123456789Z'],['auto-11',c.detectUnit('10000000000')==='ms'],['auto-14',c.detectUnit('10000000000000')==='us'],['auto-17',c.detectUnit('10000000000000000')==='ns'],['year-0001',new Date(c.findZonedCandidates('0001-01-01','00:00:00','UTC')[0]).toISOString().startsWith('0001-01-01T00:00:00')],['dst-gap',c.findZonedCandidates('2024-03-10','02:30:00','America/New_York').length===0],['dst-overlap',c.findZonedCandidates('2024-11-03','01:30:00','America/New_York').length===2]]; const failed=checks.filter(([,ok])=>!ok); console.log(JSON.stringify(checks)); if(failed.length) process.exit(1);"
```

结果：退出码 0；8 个检查均为 `true`。该命令只验证原型暴露的临时 Core，不代表发布级实现已经满足技术基线。

### 2/2 历史预构建壳测试

工作目录：`timestamp-converter-project/timestamp-converter-prototype/`。

实际命令：

```powershell
& 'C:\Users\12587\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe' --test 'tests\\rendered-html.test.mjs'
```

结果：2 tests passed，0 failed；测试对象是旧 `dist/` 中的服务端渲染壳和元信息，不覆盖 M1 Core。

### 语法检查

工作目录：`timestamp-converter-project/`。

```powershell
& 'C:\Users\12587\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe' --version
& 'C:\Users\12587\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe' --check 'timestamp-converter-html-prototype\\script.js'
& 'C:\Users\12587\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe' --check 'timestamp-converter-visual-exploration-v1\\script.js'
```

结果：退出码 0。

### Lint 失败记录

历史实验曾执行：

```powershell
& 'C:\Users\12587\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe' 'node_modules\\eslint\\bin\\eslint.js' . --ignore-pattern dist --ignore-pattern .next
```

结果：退出码 1，原因是 `node_modules/eslint` junction 指向已不存在的旧路径；不是已确认的源代码 lint 结果。旧仓库状态仍为 `main`、HEAD `ca74dc10fe058908fbdb94caf1d0b02b5be50bc8`、无 remote，且保留原有 `README.md` 修改、两个 `.vite` 未跟踪文件和两个预览脚本未跟踪文件。
