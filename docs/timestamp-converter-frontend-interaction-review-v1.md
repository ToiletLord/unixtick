# UnixTick 前端交互评审与改进建议

| 项目 | 内容 |
|---|---|
| 文档版本 | V1.0 |
| 文档状态 | 部分整改已纳入设计规范；发布级实现与验证待闭环 |
| 评审日期 | 2026-07-19 |
| 评审对象 | `timestamp-converter-html-prototype/` 静态网页原型 |
| 评审范围 | 潜在用户、典型使用场景、交互效率、结果可信度、响应式与无障碍 |

> 品牌在评审完成后确定为 `UnixTick`，主域名为 `unixtick.com`；本文其余评审结论不因此改变。

相关背景文档：

- `timestamp-competitor-research.md`
- `timestamp-converter-mvp-prd-v1.md`
- `timestamp-converter-technical-decisions-v1.md`
- `timestamp-converter-frontend-design-v1.md`

## 1. 评审结论

当前原型的视觉方向和主流程框架成立：核心输入突出、转换结果紧邻输入、支持自动及手动单位、复制操作靠近结果，整体符合“现代、清晰、面向开发者”的产品定位。

但当前版本更适合作为高完成度交互原型，尚不适合直接以“准确、全球时区、可分享”为卖点发布。主要风险不在配色或阴影，而在以下五个方面：

1. 全球时区能力和本地时间解释不完整；
2. 部分日期边界和 DST 转换存在准确性风险；
3. 分享链接不能完整恢复用户任务；
4. 微秒、纳秒显示容易产生虚假精度印象；
5. 输入中间态、键盘操作、动态反馈和移动触控仍未达到 PRD 验收要求。

建议整改顺序：

> 完整时区与 Now 正确性 → 日期边界与 Temporal → 分享闭环 → 精度说明 → 输入中间态 → 无障碍与触控 → 移动端首屏优化。

## 2. 主要用户与场景

| 用户类型 | 高频任务 | 当前方案优势 | 当前主要阻碍 |
|---|---|---|---|
| 软件开发者 | 粘贴 API、数据库时间戳并快速查看日期 | 输入路径短、即时转换、单位可覆盖 | 输入过程可能闪错；手动单位仍显示 `Detected` |
| 测试/运维人员 | 查看日志、定位线上事件时间 | UTC、指定时区、相对时间集中展示 | 时区覆盖严重不足；错误结果可能看起来仍然合理 |
| API 开发者 | 将指定日期和时区转换为测试时间戳 | Date、Time、Milliseconds 分区清楚 | 未列出的本地时区可能使 Now 产生错误瞬间 |
| 数据分析人员 | 核对字段单位和时区 | 支持 s/ms/µs/ns 和手动覆盖 | 缺少清晰的标准化输入解释 |
| 跨国团队成员 | 分享可复现的转换结果 | 已有复制分享链接入口 | Date 模式和转换方向无法完整恢复 |
| 普通技术用户 | 理解一串数字代表的时间 | 空状态、示例和提示较友好 | 单位缩写较专业；自动判断的语义容易被误解 |
| 移动端用户 | 临时复制当前时间或转换日志 | 页面可单列使用 | Current Time 不一定首屏可见，部分触控目标过小 |

## 3. P0：发布前必须解决

### P0-1 完整实现全球时区选择器

#### 当前问题

`script.js` 只硬编码了 UTC 和 6 个 IANA 时区。PRD 要求使用浏览器支持的完整 IANA 列表，并支持搜索、Local 标识和动态 UTC offset。

这会使印度、欧洲大陆、南美及大量其他地区的用户无法选择本地或目标时区，也削弱“面向全球用户”的核心定位。

#### 改进要求

- 使用 `Intl.supportedValuesOf("timeZone")` 获取完整列表；
- UTC 和浏览器 Local 固定置顶；
- 支持搜索完整 IANA 名称、区域和城市段；
- 选项和选中态显示目标瞬间的 offset，例如：
  - `Local — Europe/Berlin · UTC+02:00`
  - `America/New_York · UTC−04:00`
- 缺少完整列表能力时，回退到 UTC、Local 和常用时区，而不是把未知 Local 替换为 UTC；
- 移动端使用适合窄屏的 Dialog 或 Bottom Sheet。

#### 验收标准

- 任意浏览器本地 IANA 时区都可以作为默认 Local；
- 搜索 `kolkata`、`new york`、`Europe/Paris` 能定位对应时区；
- offset 随转换的日期变化，能够反映 DST；
- 无结果、无效 Hash 时区和兼容性回退均有可恢复提示。

### P0-2 修复 Use current date and time 的时区错误

#### 当前问题

当浏览器本地时区不在硬编码列表内时，时区选择器回退 UTC，但日期和时间字段仍使用设备当地时间。该当地表面时间随后被当成 UTC 解释，可能造成数小时偏差。

这是高风险问题，因为界面和结果格式均看起来正常，用户很难察觉错误。

#### 改进要求

- Local 时区必须始终进入选项列表；
- 点击 `Use current date and time` 时，以点击瞬间生成同一个 Instant；
- 表单字段、选中时区和最终时间戳必须能往返还原同一 Instant；
- 切换时区后不要暗中改写用户输入，除非明确提供“保持瞬间”与“保持当地时间”的选择。

#### 验收标准

- 在不属于当前 7 个硬编码时区的设备上，Now 结果仍与 `Date.now()` 一致；
- 允许正常执行延迟，但不得出现整小时偏差；
- UTC、Asia/Kathmandu、Europe/Paris、America/New_York 均通过测试。

### P0-3 修复公元 0001–0099 年转换

#### 当前问题

当前使用 `Date.UTC(year, ...)`。JavaScript 会把 0–99 年解释为 1900–1999，例如年份 1 会成为 1901，与产品宣称的 0001–9999 支持范围冲突。

#### 改进要求

- 使用 Temporal 适配层处理当地时间和年份边界；
- 如果兼容层尚未完成，必须显式修正 0–99 年行为；
- 不得通过缩小输入值、回绕或静默改年来生成结果；
- 如果阶段性无法支持，应同步缩小界面和文档声明的日期范围。

#### 验收标准

- `0001-01-01T00:00:00 UTC` 和 `0099-12-31T23:59:59 UTC` 输出正确；
- `0100-01-01`、`9999-12-31` 边界通过；
- 超出范围保留原始输入并显示可操作错误。

### P0-4 按技术基线替换手写 DST 试探算法

#### 当前问题

原型通过 `Date + offset` 试探寻找当地时间候选，与技术决策中确定的 Temporal 适配层不一致。该方案在历史时区、非整小时 offset、半小时 DST 或浏览器差异场景中存在风险。

交互层已设计 nonexistent 和 ambiguous 两种状态，但如果底层判断不稳定，明确的 UI 反而可能增强用户对错误结果的信任。

#### 改进要求

- 业务层统一调用项目的 DateTimeEngine/Temporal Adapter；
- DST nonexistent 使用 reject，不自动跳到下一小时；
- DST ambiguous 返回 earlier/later 两个候选；
- 候选项同时显示 UTC offset 和 ISO Instant，而不只显示“Earlier/Later”。

#### 验收标准

- `2024-03-10 02:30 America/New_York` 被识别为不存在；
- `2024-11-03 01:30 America/New_York` 显示两个候选；
- 用户选择后结果稳定且可分享恢复；
- 至少在 Chrome、Firefox、Safari 中执行回归测试。

### P0-5 补齐分享与恢复闭环

#### 当前问题

当前分享链接只包含 Timestamp 模式的 `value/unit/tz`，缺少 `mode`；Date 模式没有分享入口，页面恢复时也不会切换模式或恢复日期字段。

#### 改进要求

- Timestamp Hash：`mode=timestamp&value=...&unit=...&tz=...`；
- Date Hash：`mode=date&date=...&time=...&ms=...&tz=...`；
- 页面加载时恢复模式、原始输入、单位、时区和 DST 候选；
- 无效字段安全回退，并显示非阻断 Notice；
- Share 按钮文案使用 `Share result`；
- 首次或常驻说明：`The link contains the current timestamp, unit and time zone.`；
- 复制成功反馈使用 `Share link copied`，与普通 Copy 区分。

#### 验收标准

- 两种模式分享后，在新页面中恢复完全一致的可见状态和结果；
- 无效 unit、时区或超长 value 不导致崩溃；
- 普通输入不修改 URL，只有用户主动 Share 时生成 Hash。

### P0-6 明确当前 µs/ns 的真实精度

#### 当前问题

Current Timestamp 的微秒和纳秒通过毫秒值补零生成，但页面只说明基于设备时钟，没有明确告诉用户浏览器时钟精度仍为毫秒。

#### 改进要求

Current Card 固定显示：

> Microsecond and nanosecond values are derived from a millisecond-precision browser clock.

同时区分：

- 用户输入的 µs/ns：使用 BigInt 保留真实原始精度；
- 当前时钟和 Date 输入派生的 µs/ns：只是在毫秒值后补零。

#### 验收标准

- 页面任何位置都不暗示浏览器提供真实纳秒时钟；
- Copy 仍复制完整整数，但相关说明始终可见；
- FAQ 增加浏览器高精度说明。

## 4. P1：显著改善任务效率和可理解性

### P1-1 为输入过程增加 Typing 中间态

当前每次 `input` 都立即校验。输入 `-`、`+` 或粘贴尚未完成时，会马上出现红色错误并清空结果。

建议：

- 输入后 150–250ms 再更新；
- Enter 立即校验；
- `+`、`-` 等未完成状态显示 `Waiting for a complete number`；
- 暂时保留上一有效结果并降低视觉权重；
- 停止输入后再显示正式错误。

### P1-2 区分 Auto 检测与手动解释

当前 Auto 和手动单位都显示 `Detected`，会让用户怀疑系统是否覆盖了手动选择。

建议文案：

- Auto：`Detected: milliseconds · High confidence`
- 手动：`Interpreted as: milliseconds · Manually selected`

手动模式不需要显示 Auto confidence。

### P1-3 补齐 Unit Interpretation

结果区应展示系统如何标准化和解释原始输入，例如：

> Interpreted as 1,704,067,200 seconds

这对前导零、正号、长整数和单位排查尤其重要。展示值可以有分隔符，复制的整数不得包含分隔符。

### P1-4 优化移动端首屏，而不是简单交换两个大卡片

实际 DOM 中 Converter 在前，Current Card 在后；设计文档则要求移动端 Current Timestamp 在上方。完整四行 Current Card 若直接前置，会把主要转换任务推到首屏下方。

建议折中方案：

- Hero 下方放一个紧凑的 Current s/ms 快捷条；
- s、ms 提供即时 Copy；
- µs、ns 和 Pause 放在后置完整卡片或可展开区域；
- 转换器继续作为首屏主体。

这样同时服务“我要当前值”和“我要转换已有时间戳”两类高频意图。

### P1-5 改进 Copy 失败恢复

当前失败时只显示页面级 Toast，用户仍需自行定位和选择长值。

建议：

- 在对应结果下方显示内联错误；
- 提供 `Select value` 操作并把焦点移到该值；
- 长整数允许键盘选择和横向滚动；
- 成功反馈按钮内显示 Check/Copied，页面级 live region 只播报一次。

### P1-6 让时区和格式结果更易核对

- Selected Zone 结果同时显示 IANA 名称与 offset；
- 避免只使用 `CST`、`IST` 等可能歧义的缩写；
- 可见日期用于阅读，复制格式保持稳定；
- UTC 的复制值建议优先采用明确、稳定的 ISO/RFC 格式。

## 5. P1：无障碍与移动触控整改

### 5.1 Tabs

- Tab 增加 `aria-controls`；
- Panel 增加 `aria-labelledby`；
- 使用 roving `tabindex`；
- 支持 Left/Right、Home/End、Enter/Space；
- 切换后根据策略保持 Tab 焦点或移动到新面板首字段。

### 5.2 输入与错误

- 错误容器通过 `aria-describedby` 与对应字段关联；
- 错误时设置 `aria-invalid="true"`；
- Date、Time、Milliseconds 分别提供字段级错误；
- 有效转换更新使用简短 polite announcement，例如 `Conversion updated`；
- Current Timestamp 数值不得放入 live region。

### 5.3 触控区域

- Copy、Pause、Clear、单位选项等触控目标至少 44×44 CSS px；
- 不应只扩大可见图标而不扩大实际点击区域；
- 360px 下五个单位仍应同屏，并保持可读字号。

### 5.4 长值与缩放

- 19 位及以上值可完整查看、键盘滚动和选择；
- Copy 按钮固定在不滚动区域；
- 200% 文本缩放下不遮挡按钮、不丢失字段；
- 页面本身不得横向滚动。

## 6. P2：内容、信任与发布完整度

- Unit Control 为 `s/ms/µs/ns` 提供完整名称 tooltip 或常驻说明；
- FAQ 增加浏览器时钟精度、1970 年以前负数时间戳、Auto 误判说明；
- Footer 补齐 Privacy、Terms、Feedback；
- 补齐 canonical、Open Graph、FAQPage 与 WebApplication 结构化数据；
- FAQ 可见内容与 JSON-LD 保持一致；
- Privacy 文案明确转换本地执行，但主动分享的 Hash 会包含当前状态。

## 7. 建议实施批次

### 第一批：正确性与可信度

1. 完整时区选择器；
2. Local/Now 一致性；
3. Temporal Adapter 与 DST；
4. 0001–0099 年边界；
5. µs/ns 精度说明。

### 第二批：核心任务闭环

1. Timestamp 与 Date 两种分享状态；
2. 无效分享状态恢复；
3. Auto/Manual 文案区分；
4. Unit Interpretation；
5. Copy 失败恢复。

### 第三批：体验与无障碍

1. Typing 中间态和 debounce；
2. Tabs 键盘模型；
3. 字段级错误关联；
4. 44px 触控目标；
5. 360px、200% 缩放与长值测试；
6. 移动端 Current 快捷条。

### 第四批：发布内容

1. FAQ 与精度说明；
2. Privacy、Terms、Feedback；
3. canonical、OG 与结构化数据；
4. Lighthouse 和真机 QA。

## 8. 回归测试清单

### 时间戳转日期

- `0 s`；
- `1704067200 s`；
- `1704067200000 ms`；
- `1704067200123456 µs`；
- `1704067200123456789 ns`；
- `-1 ns`；
- `+1704067200`；
- 前导零输入；
- 11、14、17 位 Auto 边界；
- 超出 0001–9999 的输入。

### 日期转时间戳

- `0001-01-01 UTC`；
- `0099-12-31 UTC`；
- `2024-01-01 08:00:00 Asia/Shanghai`；
- `2026-02-30`；
- America/New_York DST nonexistent/ambiguous；
- Asia/Kathmandu 非整小时 offset；
- 点击 Now 后与点击瞬间一致。

### 分享

- Timestamp 模式完整恢复；
- Date 模式完整恢复；
- 手动单位、Local/UTC/IANA 时区恢复；
- 无效 mode、unit、tz、date、超长 value；
- 分享链接不触发远程请求。

### 响应式与无障碍

- 360px、768px、1280px；
- 键盘完成模式切换、输入、单位、时区、复制和分享；
- 屏幕阅读器能够读取 Label、错误和操作成功状态；
- Current 更新不持续朗读；
- 200% 文本缩放；
- `prefers-reduced-motion`；
- 19 位以上值无页面级横向溢出。

## 9. 前端开发完成定义

前端整改应同时满足：

- PRD P0 功能完整，不以“原型限制”为理由保留会产生错误结果的路径；
- 正确性测试、DST 测试和分享恢复测试全部通过；
- 不再存在本地时区回退 UTC 导致的静默时间偏差；
- 所有高精度展示都有真实精度说明；
- 360px 和 200% 缩放可完成双向转换；
- 仅键盘可完成全部核心操作；
- 真实移动设备至少完成一次双向转换、时区搜索、复制和分享测试；
- Lighthouse Performance、Accessibility、Best Practices、SEO 各项达到项目门槛。

## 10. 评审限制

本次评审基于 HTML、CSS、JavaScript 与项目文档的代码级交叉检查。由于评审环境的浏览器安全策略阻止直接打开本地 `file://` 页面，本次未完成可视化点击测试。因此以下项目仍需在前端整改后通过浏览器或真机复核：

- 首屏实际折叠位置；
- 360px 下视觉拥挤和横向溢出；
- 原生 Date/Time 控件在 iOS Safari 与 Android Chrome 的表现；
- 时区选择浮层的键盘、触控和焦点管理；
- 200% 缩放、屏幕阅读器和 Copy 失败状态；
- 不同浏览器的 DST 和日期格式差异。
