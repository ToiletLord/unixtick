# UT-002 M1 Core 开工与正确性底座

## 状态

Ready。由 UnixTick 开发负责人执行。

## 目标

在不改变产品范围和现有原型的前提下，安全建立项目级 Git、`web/` 的最小 Vanilla TypeScript + Vite 静态工程，以及无 DOM 的 M1 Core 和自动化测试。

## 必读输入

- [`../PROJECT-BRIEF.md`](../PROJECT-BRIEF.md)
- [`../STATUS.md`](../STATUS.md)
- [`../DECISIONS.md`](../DECISIONS.md)，D-002 至 D-011、D-015 至 D-017
- [`../docs/timestamp-converter-technical-decisions-v1.md`](../docs/timestamp-converter-technical-decisions-v1.md)，ADR-001 至 ADR-011、测试策略和 Milestone A
- [`../docs/timestamp-converter-mvp-prd-v1.md`](../docs/timestamp-converter-mvp-prd-v1.md)，基础转换、Auto、错误输入和发布门槛
- [`UT-001-formal-implementation-audit.md`](UT-001-formal-implementation-audit.md)

## 执行顺序

### 1. 补齐可复验证据

在开始修改前记录：

- Node 与包管理器版本；
- UT-001 中 8/8 冒烟、2/2 壳测试和 lint 失败的精确命令、运行环境与结果位置；
- 历史嵌套仓库的 HEAD、分支、remote 和脏工作树状态。

这些记录可追加到 UT-001 的“验证证据附录”，不得伪造无法复现的历史命令。

### 2. 安全建立项目级 Git

1. 先创建项目根 `.gitignore`；
2. 必须精确包含 `/timestamp-converter-prototype/`，不得使用 `timestamp-converter-*` 一类宽泛规则；
3. 同时忽略 `node_modules/`、`dist/`、缓存、coverage、Playwright 报告和 `*.tsbuildinfo`；
4. 再在 `timestamp-converter-project/` 初始化 `main`；不得在上级 `网站/` 初始化；
5. 验证 Git 根路径、旧目录 ignore 命中和完整待提交清单；
6. 建立当前治理文档与有效原型的基线提交；
7. 从 `main` 创建 `feature/m1-core`。

不得删除、移动、清理、强制添加或修改嵌套历史仓库，不创建 remote，不 push。

### 3. 建立最小 `web/` 工程

- Vanilla TypeScript + Vite；
- 锁定 Node、包管理器、lockfile、Vite、TypeScript、单元测试和 lint 工具版本；
- 生产构建只产生静态 HTML/CSS/JavaScript/资源；
- TypeScript/Vite target 至少支持原生 BigInt；不得用 `Number` 兼容或降级 BigInt；
- `index.html` 先建立最小静态入口，不在本任务迁移完整产品 UI；
- M1 仅创建实际使用的 `core/`、入口和测试，不提前建立大量空目录；
- 不引入 React、Next、Vinext、Worker、数据库、认证、远程 API、Temporal Polyfill 或分析服务。

如安装依赖需要网络或额外权限，在开发对话中按工具要求申请；不得绕过批准机制。

### 4. 实现 M1 Core

核心模块必须无 DOM、无时区、无网络副作用，至少包含：

- 严格十进制整数解析；
- `BigInt` 纳秒内部模型；
- s/ms/µs/ns 单位换算；
- 负数亚秒 floor division；
- Auto 单位识别、置信度与手动覆盖契约；
- 0001–9999 支持范围校验；
- 确定性 UTC/ISO 格式化；
- 稳定 error code，不把最终英文 UI 文案写进 Core。

### 5. 测试与构建

至少覆盖：

- `0`、`1`、`-1` 以及 epoch 前后；
- `-1 ns`、负数亚秒和 floor division；
- 秒、毫秒、微秒、纳秒及 9 位小数保留；
- Auto 的 10/11、13/14、16/17 位边界和低置信情况；
- 公元 0001、0099、1970、9999 与越界；
- parse/format 和单位换算往返；
- 非整数、空输入、符号中间态和超范围输入。

完成前运行并记录：

- typecheck；
- lint；
- 单元测试；
- 生产构建；
- `dist/` 纯静态文件检查；
- 构建后 `index.html` 存在且不依赖服务器启动。

## 非范围

- Temporal Polyfill、IANA 时区、Date to Timestamp 和 DST；
- 正式 UI、完整 SEO 内容、Hash、Copy、Pause/Resume；
- Playwright 全套 E2E、Safari/iOS 真机；
- 归档或删除历史实验；
- 创建 GitHub 仓库、remote、push、部署或发布。

## 验收标准

- Git 根和旧仓库边界验证通过；
- 当前有效成果形成可识别的基线提交；
- `web/` 是最小、无框架、纯静态 Vite 工程；
- Core 不依赖 DOM、Temporal、Intl 时区或 UI 文案；
- 规定的 M1 测试、typecheck、lint 和生产构建通过；
- 测试命令、环境、结果和 commit 记录可复验；
- `STATUS.md` 更新 M1 进度和验证证据；重大偏差先交项目总控决策。

## 完成回报

开发负责人完成后应报告：

1. 锁定的工具链版本和选择理由；
2. Git 初始化与边界验证结果；
3. 改动文件和模块边界；
4. 测试、构建及静态产物检查结果；
5. 分支、提交和最终工作树状态；
6. 未验证项、残余风险和与 ADR/PRD 的偏差；
7. 是否满足 M1 完成定义，以及建议进入 M2 的条件。
