# UnixTick 技术决策记录与实现基线

| 项目 | 内容 |
|---|---|
| 文档版本 | V1.2 |
| 状态 | Accepted，作为 MVP 技术基线 |
| 决策日期 | 2026-07-19 |
| 更新时间 | 2026-07-20 |
| 适用范围 | UnixTick MVP |
| 品牌与域名 | UnixTick / `unixtick.com` |
| 相关文档 | `timestamp-competitor-research.md`、`timestamp-converter-mvp-prd-v1.md`、`unixtick-brand-domain-decision-v1.md` |

## 1. 文档目的

本文记录 UnixTick MVP 从竞品调研、产品需求到技术评审过程中形成的关键技术决策，包括背景、备选方案、取舍、实现后果和未来重新评估条件。

本文用于：

- 作为前端设计和技术实现的共同输入；
- 防止后续维护者只看到代码，不理解为什么采用当前方案；
- 在浏览器能力、依赖和产品范围变化时，判断哪些决策需要重新评估；
- 避免竞品的实现方式被误认为经过验证的最佳实践。

如果本文与 PRD 的旧技术示例冲突，以本文和 PRD 当前最新有效版本为准。

## 2. 背景与约束

### 2.1 产品目标

产品是一个面向全球用户的英文在线时间戳转换工具。MVP 包含：

- 当前时间戳；
- 时间戳转日期；
- 日期转时间戳；
- 秒、毫秒、微秒、纳秒；
- UTC、浏览器本地时区和可搜索 IANA 时区；
- 复制与分享；
- 静态 SEO 内容。

### 2.2 已锁定的产品边界

- 单页英文网站；
- 所有转换在浏览器本地完成；
- 不需要账号、数据库或转换 API；
- 自动识别单位，但始终允许手动覆盖；
- MVP 不包含批量转换、JWT/Snowflake、商业化和其他语言版本；
- 后续语种以独立本地化内页发展。

### 2.3 技术决策目标

技术方案按以下顺序权衡：

1. 时间与时区结果正确；
2. 用户输入不上传；
3. 个人或小团队能够长期维护；
4. 静态部署、低运维成本；
5. 首屏性能和 SEO；
6. 为未来功能扩展保留清晰边界。

## 3. 竞品证据与启示

### 3.1 已确认的竞品做法

| 网站 | 实现线索 | 可借鉴点 | 不采用或需要改进的点 |
|---|---|---|---|
| Epoch Converter | 浏览器端转换；按数量级识别 s/ms/µs/ns；使用 JavaScript `Number`；支持多种格式 | 功能覆盖和输出丰富 | 19 位纳秒存在精度风险；页面和逻辑较复杂 |
| EpochUtils | 静态前端；按阈值判断 s/ms；`toLocaleString()` 输出 UTC/本地；Query 分享 | 操作路径短、本地转换、可分享 | 主要覆盖 UTC/本地；Query 有日志/Referer 暴露可能；格式跨浏览器不稳定 |
| Six01 | 原生 `Date`、`parseInt`、ISO/UTC/本地输出；每秒更新当前时间 | 实现轻、打开即用 | 宽松解析接受无效尾缀；单位边界可能误判；无完整 IANA/DST 方案 |

### 3.2 从竞品得到的判断

- 纯静态实现已经被竞品验证，可满足核心转换需求；
- 自动单位识别有用户价值，但只能作为便利功能；
- 原生 `Date` 足够处理简单 UTC/本地显示，不足以覆盖 PRD 的任意 IANA 时区和 DST 歧义；
- 使用 `Number` 处理纳秒不符合本产品的准确性定位；
- Query 分享方便，但不符合本产品更严格的隐私目标；
- `toLocaleString()` 适合展示，不适合作为稳定复制格式。

## 4. 技术架构决策总览

| 编号 | 决策 | 状态 | 实现难度 | 长期维护 |
|---|---|---|---:|---:|
| ADR-001 | 纯静态前端与 CDN 托管 | Accepted | 低 | 低 |
| ADR-002 | `epochNanoseconds: bigint` 作为核心时间模型 | Accepted | 中 | 低 |
| ADR-003 | Temporal 适配层，原生优先、Polyfill 按需加载 | Accepted | 中 | 低 |
| ADR-004 | 使用浏览器 `Intl` 时区数据，不打包完整 tzdata | Accepted | 中 | 低 |
| ADR-005 | 手动日期范围 0001–9999，Auto 使用置信度模型 | Accepted | 低 | 低 |
| ADR-006 | 分享状态使用 URL Hash | Accepted | 低 | 低 |
| ADR-007 | 原生日期/时间控件 + 独立毫秒字段 | Accepted | 低 | 低 |
| ADR-008 | 展示格式与复制格式分离 | Accepted | 中 | 低 |
| ADR-009 | 隐私型事件白名单，转换值禁止上报 | Accepted | 低 | 低 |
| ADR-010 | 静态 HTML 承载 SEO 内容，转换器客户端增强 | Accepted | 低 | 低 |
| ADR-011 | `web/` + Vanilla TypeScript + Vite；项目级 Git 边界 | Accepted with conditions | 低 | 低 |

## 5. ADR-001：纯静态架构

### 背景

核心转换、时区格式化、剪贴板、URL 状态和本地偏好都可以在浏览器执行。产品不需要账号和跨设备数据同步。

### 决策

MVP 使用纯静态前端：

```text
Static Hosting / CDN
├─ HTML
├─ CSS
├─ JavaScript bundles
├─ robots.txt
├─ sitemap.xml
└─ static assets
          ↓
Browser
├─ BigInt conversion
├─ Temporal / Intl
├─ URL Hash state
├─ Clipboard
└─ localStorage preferences
```

运行时不依赖：

- 数据库；
- 用户系统；
- 自建应用服务器；
- 时间转换 API；
- 时区查询 API。

npm 依赖在构建时进入静态资源，不代表运行时需要服务器。

### 备选方案

- 服务端转换 API：准确性不会因此自动提高，反而增加成本、延迟、隐私和故障点；不采用。
- 服务端渲染应用：单页静态内容足以满足当前 SEO；暂不采用。

### 后果

- 可以使用 Cloudflare Pages、GitHub Pages、Netlify、Vercel 静态部署或对象存储 + CDN；
- 流量增长不需要扩容转换服务；
- 安全头由静态托管平台配置；
- 分析、反馈和错误监控必须是可选外部服务，故障不得影响转换。

### 重评条件

出现账号同步、公共 API、服务端批量处理或需要隐藏的商业逻辑时重新评估。

## 6. ADR-002：BigInt 纳秒核心模型

### 背景

JavaScript `Number` 无法精确保存常见 19 位纳秒时间戳。竞品 Epoch Converter 的数量级识别值得参考，但其 `Number` 路线不能满足本产品的精度目标。

### 决策

转换核心使用：

```ts
type TimestampUnit = "s" | "ms" | "us" | "ns";

interface TimestampValue {
  epochNanoseconds: bigint;
  sourceUnit: TimestampUnit;
  sourcePrecision: TimestampUnit;
}
```

单位常量：

```ts
const NS_PER_SECOND = 1_000_000_000n;
const NS_PER_MILLISECOND = 1_000_000n;
const NS_PER_MICROSECOND = 1_000n;
```

UI、URL 和输入解析都不得先把完整整数转换为 `Number`。

### 负数规则

必须使用 floor division，使余数始终位于 `0 <= remainder < divisor`。例如：

```text
-1 ns → 1969-12-31T23:59:59.999999999Z
```

### 备选方案

- 只支持秒/毫秒并使用 `Number`：开发最简单，但失去差异化；不采用。
- 使用十进制字符串拼接所有逻辑：依赖少，但算术和负数更难维护；不采用。

### 后果

- 核心转换可写成无副作用纯函数；
- 微秒/纳秒输入可以完整往返；
- 只有进入浏览器日期显示适配层时，才允许使用经过范围检查的毫秒 `Number`；
- 当前时钟与日期输入只有毫秒精度，µs/ns 结果需要明确标记为补零派生。

### 重评条件

无。`BigInt` 是核心数据契约，除非未来完全取消微秒/纳秒支持。

## 7. ADR-003：Temporal 适配层

### 背景

原生 `Date` 无法直接、清晰地处理任意 IANA 时区的当地时间、DST 不存在时间和 DST 重复时间。Temporal 已成为标准方向，但截至决策日仍未在所有目标浏览器中普遍可用。

参考：

- [TC39 Temporal Stage 4 Draft](https://tc39.es/proposal-temporal/)
- [MDN Temporal.ZonedDateTime](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Temporal/ZonedDateTime)
- [temporal-polyfill](https://www.npmjs.com/package/temporal-polyfill)

### 决策

业务代码只调用项目自己的适配接口：

```ts
interface DateTimeEngine {
  instantToZoned(
    epochNanoseconds: bigint,
    timeZone: string,
  ): ZonedDateResult;

  zonedToInstant(
    input: LocalDateTimeInput,
    timeZone: string,
    disambiguation: "reject" | "earlier" | "later",
  ): ZonedConversionResult;
}
```

运行策略：

1. 浏览器存在原生 Temporal 时使用原生实现；
2. 否则动态加载 `temporal-polyfill`；
3. Polyfill 不挂载为业务代码可直接访问的全局对象；
4. 日期/时区功能首次使用时加载，不阻塞纯时间戳首屏；
5. 依赖版本写入锁文件，升级必须运行时区回归测试。

### 备选方案

- 手写 `Date` + offset 试探：初始依赖少，但 DST 正确性和维护成本最高；不采用。
- `@date-fns/tz`：体积小，适合一般时区运算，但产品内部模型与 Temporal 标准方向不一致，且 DST 歧义仍需额外设计；本期不采用。
- 直接全局使用 Polyfill：耦合强，未来删除困难；不采用。

### 后果

- UI 不理解时区算法，只处理 normal、nonexistent、ambiguous 三类结果；
- DST 不存在时间使用 reject；
- DST 重复时间生成 earlier/later 两个候选，由用户选择；
- 将来原生 Temporal 覆盖目标浏览器时，可以移除 Polyfill，不改业务模型。

### 重评条件

- 目标浏览器全部稳定支持 Temporal；
- Polyfill 停止维护或出现严重体积/性能问题；
- 产品开始要求固定、跨设备完全一致的历史时区数据。

## 8. ADR-004：时区列表与数据来源

### 背景

自行打包完整 IANA tzdata 会增加包体积，并要求持续跟进各国时区政策。浏览器 `Intl` 已提供目标环境所需的时区能力。

参考：[MDN Intl.supportedValuesOf](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/supportedValuesOf)

### 决策

- 使用 `Intl.supportedValuesOf("timeZone")` 获取浏览器支持的 IANA 时区；
- 不打包完整 tzdata；
- 搜索匹配完整 IANA 名称、区域、城市段和下划线转空格形式；
- MVP 不维护跨语言城市别名库；
- UTC 固定置顶；
- 浏览器本地时区标记 Local；
- offset 根据正在转换的 Instant/当地时间计算，不保存为时区静态属性；
- 缺少 `Intl.supportedValuesOf` 时回退到 UTC、本地时区和一份小型常用时区列表。

### 备选方案

- 项目自带完整时区数据库：结果更可控，但长期维护和体积成本较高；不采用。
- 调用服务器时区 API：破坏离线、本地和静态架构；不采用。

### 接受的限制

- 不同设备的浏览器/操作系统可能使用不同版本的时区数据库；
- 极老设备的历史时区结果可能与新设备不同；
- MVP 对目标浏览器最近两个主要版本负责，不为过旧运行环境打包完整兼容层。

### 重评条件

出现监管、金融或审计场景，要求所有设备基于同一 tzdata 版本得到完全相同结果时重评。

## 9. ADR-005：日期范围与自动识别

### 背景

不存在仅凭数字就能绝对判断单位的通用算法。竞品使用位数或阈值，简单有效，但边界输入会误判。

### 决策

#### 支持范围

- 手动指定单位的日期显示范围：`0001-01-01T00:00:00` 至 `9999-12-31T23:59:59.999999999`；
- Date to Timestamp 使用相同范围；
- 不支持公元前日期；
- 超出范围保留输入并显示错误，不输出伪造日期。

#### Auto 初步规则

| 有效位数 | 默认单位 |
|---:|---|
| 1–10 | Seconds |
| 11–13 | Milliseconds |
| 14–16 | Microseconds |
| 17+ | Nanoseconds |

#### 置信度

- 转换结果位于 2000–2100：High；
- 转换结果位于支持范围内但不在 2000–2100：Low；
- 超出 0001–9999：Out of range；
- Auto 始终显示检测单位；
- Low 显示检查单位提示；
- 用户手动选择单位后，手动选择拥有最终解释权。

### 备选方案

- 不提供 Auto：准确但降低常见任务效率；不采用。
- 基于当前时间选择“最近结果”：行为难解释、会随日期变化；不采用。
- 尝试识别所有可能单位并让用户每次选择：交互负担过高；不采用。

### 重评条件

上线数据表明 `unit_override` 比例持续较高时，根据匿名统计调整阈值或默认策略。

## 10. ADR-006：Hash 分享状态

### 背景

EpochUtils 使用 Query 分享，PRD 初稿也采用了 Query 示例。技术评审发现 Query 可能进入 CDN/服务器日志、浏览器历史、Referer、分析和错误监控。

### 决策

使用 Hash：

```text
/#mode=timestamp&value=1704067200&unit=s&tz=UTC
/#mode=date&date=2024-01-01&time=08%3A00%3A00&ms=123&tz=Asia%2FShanghai
```

规则：

- 用户普通输入时不修改 URL；
- 点击 Share 时才生成并复制链接；
- 使用 `URLSearchParams` 编解码 Hash；
- 字段和长度使用白名单；
- 无效状态安全回退；
- 分析和错误监控不得读取完整地址；
- canonical 固定指向无状态主页 `https://unixtick.com/`；
- 配置 `Referrer-Policy`。

### 接受的限制

Hash 仍会保存在用户主动分享的链接和本地浏览器历史中，因此 UI 应让用户明确知道分享链接包含当前转换状态。

### 重评条件

如果未来需要服务端生成可撤销短链接，再设计单独的主动保存流程，不能静默上传当前输入。

## 11. ADR-007：日期输入精度

### 背景

自己开发日期选择器维护成本较高，原生控件在移动端体验更好，但显示形式由操作系统区域设置决定。

### 决策

使用：

```text
Date          <input type="date">
Time          <input type="time" step="1">
Milliseconds  <input type="number" min="0" max="999">
Time zone     searchable IANA selector
```

规则：

- Date 底层值使用 `YYYY-MM-DD`；
- Time 精确到秒；
- Milliseconds 默认为 0，固定 0–999；
- 不允许日期侧直接输入微秒/纳秒；
- µs/ns 输出由毫秒补零，并显示 `Input precision: milliseconds`；
- 不强制原生控件在所有操作系统上以相同视觉顺序显示；
- 结果区和复制格式保持一致。

### 备选方案

- 自定义日期选择器：格式可控但开发、无障碍和移动端维护成本高；不采用。
- 单个日期字符串输入：开发简单但解析歧义和错误提示成本高；不采用。
- 直接输入九位小数秒：超出实际输入精度和主要用户需求；不采用。

### 重评条件

用户明确需要微秒/纳秒日期输入，或原生控件产生不可接受的一致性问题时重评。

## 12. ADR-008：展示与复制格式分离

### 背景

竞品常使用 `toISOString()`、`toUTCString()` 和 `toLocaleString()`。前两者覆盖范围有限，后者输出会随浏览器和系统变化。

### 决策

#### 展示格式

使用 `Intl.DateTimeFormat` 生成英文可读结果，允许不同浏览器在标点和空格上有轻微差异。

#### 复制格式

核心层生成确定性字符串：

| 名称 | 示例 |
|---|---|
| ISO UTC | `2024-01-01T00:00:00.123456789Z` |
| UTC readable | `2024-01-01 00:00:00.123456789 UTC` |
| Zoned | `2024-01-01T08:00:00.123+08:00[Asia/Shanghai]` |
| Unix | 完整十进制整数 |

规则：

- ISO 小数秒位数根据来源精度确定：秒不显示小数部分，毫秒、微秒、纳秒分别为 3、6、9 位；
- 本地化字符串不得作为测试接口或稳定复制契约；
- Relative time 仅用于展示，不作为标准复制格式。

### 重评条件

增加其他语言不会改变复制格式，只会改变展示格式。

## 13. ADR-009：隐私和分析边界

### 决策

- 转换值不离开浏览器；
- 只允许事件白名单；
- 禁止上报时间戳、日期、完整时区值、完整 URL、剪贴板内容和自由文本；
- `conversion_success` 只记录 mode、unit_source、unit、device_type 等枚举；
- 错误监控在发送前清洗 URL 和用户输入；
- 分析服务故障不得影响转换；
- 如果暂时无法证明第三方工具不会采集完整地址，MVP 不接入该工具。

### 重评条件

任何新增外部脚本都必须重新进行隐私和 CSP 审查。

## 14. ADR-010：静态 SEO 与客户端增强

### 决策

- H1、产品说明、格式说明和 FAQ 在构建后的 HTML 中可见；
- 转换器在客户端加载和运行；
- 页面不依赖客户端 API 请求获取 SEO 正文；
- Hash 状态不产生新的可索引页面；
- canonical 指向 `https://unixtick.com/`；
- 其他语种上线前不生成无效 `hreflang`；
- 后续语种内页共享转换核心，但拥有独立内容、关键词和示例。

### 重评条件

未来增加大量内容内页时，可引入静态站点生成或混合构建，但仍不要求转换后端。

## 15. 推荐模块边界

```text
UI Components
├─ ConverterTabs
├─ TimestampInput
├─ DateTimeInput
├─ TimeZonePicker
├─ ConversionResults
├─ CurrentTimestamp
└─ CopyShareActions
          ↓
Application State
├─ Converter state
├─ Hash share state
├─ localStorage preferences
└─ current clock snapshot
          ↓
Domain Core
├─ strict integer parser
├─ unit detection
├─ BigInt conversion
├─ range validation
├─ deterministic formatter
└─ error codes
          ↓
DateTime Adapter
├─ native Temporal
└─ lazy temporal-polyfill
          ↓
Browser Adapters
├─ Intl/time zones
├─ Clipboard
├─ Visibility
├─ Analytics
└─ Storage
```

约束：

- Domain Core 必须是纯函数；
- Domain Core 不读取 DOM、系统时区、当前时间或 localStorage；
- UI 不直接调用 Temporal；
- 当前时间通过 Clock Adapter 注入；
- 输出错误使用稳定 error code，文案由 UI 映射。

## 16. 错误和状态契约

技术层至少提供以下状态：

```ts
type ConversionErrorCode =
  | "EMPTY_INPUT"
  | "INVALID_INTEGER"
  | "OUT_OF_SUPPORTED_RANGE"
  | "INVALID_DATE"
  | "INVALID_TIME_ZONE"
  | "DST_NONEXISTENT"
  | "DST_AMBIGUOUS"
  | "INVALID_SHARE_STATE"
  | "CLIPBOARD_UNAVAILABLE";
```

说明：

- `EMPTY_INPUT` 是初始状态，不显示为红色错误；
- `DST_AMBIGUOUS` 必须返回 earlier/later 两个候选的 offset 和 Instant；
- `INVALID_SHARE_STATE` 不阻塞页面，其余合法字段仍可恢复；
- UI 文案与技术 error code 分离。

## 17. 测试策略

### 17.1 单元测试

- s/ms/µs/ns 双向换算；
- 严格整数解析；
- 正数、0、负数和前导零；
- floor division 和负数亚秒；
- 自动识别和置信度；
- 日期范围；
- ISO/UTC/Zoned 确定性格式；
- Hash 序列化、校验和恢复。

### 17.2 时区回归

至少覆盖：

- `UTC`；
- `Asia/Shanghai`；
- `America/New_York`；
- `Europe/London`；
- `Asia/Kathmandu`；
- `Australia/Lord_Howe`；
- `Pacific/Apia`。

覆盖正常时间、DST 不存在、DST 重复、30/45 分钟 offset、闰年和跨年。

### 17.3 属性与往返测试

- `epochNanoseconds → ISO → epochNanoseconds`；
- `Instant → Zoned → Instant`；
- 单位换算不改变所表示的 Instant；
- 同一快照生成的 s/ms/µs/ns 保持数学一致。

### 17.4 浏览器与隐私测试

- Chrome、Edge、Firefox、Safari 最近两个主要版本；
- iOS Safari、Android Chrome；
- 360px、768px、1280px；
- 键盘和屏幕阅读器；
- Network 检查确认没有转换值外发；
- 日志和分析载荷不包含 Hash 或输入。

## 18. 实施顺序

### Milestone A：Core

- 严格解析；
- `BigInt` 模型；
- 单位换算；
- Auto + confidence；
- 支持范围；
- 确定性 UTC/ISO 格式；
- 单元测试。

### Milestone B：Timezone

- Temporal Adapter；
- 原生/Polyfill 路由；
- 时区列表；
- Date to Timestamp；
- DST nonexistent/ambiguous；
- 时区回归测试。

### Milestone C：Product Shell

- 页面与响应式 UI；
- Current Timestamp；
- Copy、Pause、Hash Share；
- SEO 内容；
- 可访问性；
- 隐私分析和生产检查。

前端视觉设计可以与 Milestone A 的核心接口定义并行，但设计稿必须覆盖第 20 节的状态。

## 19. 维护与依赖策略

- 锁定依赖版本并提交 lockfile；
- Temporal/Polyfill 升级前运行全部时区黄金用例；
- 每季度检查目标浏览器 Temporal 覆盖情况；
- 每半年检查时区列表和依赖维护状态；
- 不因一般版本更新打包完整 tzdata；
- 安全更新优先，功能性大版本升级必须单独评审；
- 依赖封装在 Adapter 后，禁止 UI 形成直接耦合；
- 所有技术决策变更新增 ADR，不静默修改历史原因。

## 20. 前端设计阶段的固定输入

前端设计不得改变以下已锁定规则：

- 单页英文站；
- 默认 `Timestamp to Date`；
- Auto 与手动单位选择始终可见；
- UTC、所选时区、ISO 和单位解释清楚区分；
- Date、Time、Milliseconds、Time zone 为日期转换输入；
- Current Timestamp 支持 Pause/Resume；
- Copy 复制稳定格式；
- Share 明确提示链接包含当前转换状态；
- µs/ns 当前值和日期输出需要显示实际精度说明；
- 长整数在 360px 下可完整查看和复制；
- 动态时钟不得持续打扰屏幕阅读器。

设计稿必须覆盖：

1. Initial；
2. Typing；
3. Valid；
4. Invalid integer；
5. Low-confidence unit；
6. Out of range；
7. Invalid date；
8. DST nonexistent；
9. DST ambiguous + offset selection；
10. Timezone search empty；
11. Copy success/failure；
12. Invalid share state；
13. Current timestamp running/paused；
14. Mobile long-value layout。

## 21. 前端设计阶段仍可决定的事项

- 最终图形 Logo、颜色和字体；品牌名已确定为 `UnixTick`；
- Hero 与 Current Timestamp 的具体首屏比例；
- Converter 使用 Tab、Segmented Control 或同等可访问模式；
- 结果使用卡片、表格或列表；
- 长时间戳采用横向滚动、断行还是两者结合；
- Copy 成功提示的位置和动画；
- 时区选择器的桌面/移动端展开方式；
- FAQ、Format Reference 和说明内容的视觉层级；
- 是否在首屏只突出 s/ms，同时保留 µs/ns；
- 默认空输入还是预填当前秒时间戳。

以上属于前端体验决策，不改变时间模型和技术架构。

## 22. 已知限制

- 当前时钟由浏览器墙上时钟提供，µs/ns 是毫秒值的确定性扩展，不是真实纳秒测量；
- 时区规则由浏览器/操作系统数据提供，不承诺旧设备与最新设备在极端历史日期完全一致；
- Auto 不保证识别用户原始单位，只提供明确、可覆盖的推断；
- 产品支持范围主动限制为 0001–9999；
- 纯静态架构不支持服务端短链接、账号同步和服务端批量任务；
- 用户主动生成的 Hash 分享链接仍会包含转换状态。

## 23. 结论

MVP 技术方案已形成稳定基线：

> 纯静态部署 + TypeScript + BigInt 纳秒核心 + Temporal Adapter + 浏览器 Intl 时区数据 + Hash 分享 + 原生日期输入 + 确定性复制格式。

该方案比直接复刻竞品增加了精度、DST 和隐私保护，同时通过适配层、不自带 tzdata 和静态托管控制长期维护成本。前端信息架构、交互状态和视觉方向已经形成基线，下一阶段进入发布级实现与验证。

## 24. V1.1 品牌与域名补充决策

- 正式品牌名为 `UnixTick`；
- 主域名为 `unixtick.com`；
- canonical 固定为 `https://unixtick.com/`，分享状态继续只存在于 Hash；
- 品牌变更不影响纯静态架构、Domain Core、时区模型和隐私边界；
- 正式部署前仍需完成域名所有权、商标和近似产品外部核验。

详细规则见 `unixtick-brand-domain-decision-v1.md`。

## 25. ADR-011：正式工程、构建方式与 Git 边界

### 背景

当前静态 HTML 原型适合 UX 和视觉验证，但核心逻辑、DOM、Hash、Clipboard 和时区处理集中在单一脚本中，且缺少发布级测试工程。历史 React/Vinext 原型包含 SSR、Worker、数据库与认证等非 MVP 脚手架，不符合当前纯静态边界。

详细审计证据见 `../handoffs/UT-001-formal-implementation-audit.md`。

### 决策

- 正式实现位于项目根下的 `web/`；
- 使用 Vanilla TypeScript + Vite，不引入 React、Next、Vinext 或状态管理框架；
- Vite 只承担开发、TypeScript 转译、依赖打包、测试协同和静态生产构建；
- `vite build` 的 `dist/` 只能包含 HTML、CSS、JavaScript 和静态资源，不包含 SSR、Worker、Node 服务、数据库、认证或转换 API；
- SEO 正文、唯一 H1、主要说明、FAQ 和结构化数据直接存在于构建后的 HTML，JavaScript 只做客户端增强；
- TypeScript/Vite target 至少支持原生 `BigInt`，任何输入、URL 或 UI 数据进入核心前不得先转换为 `Number`；
- Temporal Polyfill 在 M2 选型，必须本地打包、锁定版本并且只通过 Temporal Adapter 使用；发布路径不保留手写 offset 试探作为回退；
- M1 先建立无 DOM 的 `core/` 和测试，不提前创建大量空抽象；Playwright、完整 E2E 和产品壳按后续里程碑引入；
- 正式本地 Git 根为 `timestamp-converter-project/`；初始化前先用项目级 `.gitignore` 精确忽略 `/timestamp-converter-prototype/`；
- 历史 React/Vinext 仓库原地保留、继续拥有独立历史，不作为 submodule、gitlink 或正式实现来源；归档前必须同时保全其已提交历史和未提交工作树；
- 当前阶段不创建远程仓库、不 push、不发布。

### 接受条件

- M1 开工记录锁定 Node、包管理器、lockfile、Vite、TypeScript、测试和 lint 的版本与命令；
- Git 初始化前记录旧仓库 HEAD 和工作树状态，并先检查 `.gitignore`；
- Git 初始化后验证仓库根、旧目录忽略规则和待提交文件清单；
- 生产构建验证 `dist/index.html` 的静态 SEO 内容、资源路径和纯静态产物边界；
- 构建、测试或审计结论必须记录可复现命令、运行环境和结果。

### 重评条件

- 产品出现大量语言或专题内容页，手写单页 HTML 的维护成本显著上升；
- 需要共享服务端状态、账户、短链接或服务端批处理；
- Vite 或当前测试工具链停止维护，或无法满足目标浏览器与静态托管要求；
- 真实 UI 复杂度证明无框架实现的维护成本高于引入框架的成本。
