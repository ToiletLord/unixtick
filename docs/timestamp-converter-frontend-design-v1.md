# UnixTick 前端页面设计方案

| 项目 | 内容 |
|---|---|
| 文档版本 | V1.6 |
| 文档状态 | 已完成品牌与域名统一，待发布级跨浏览器与真机验证 |
| 更新时间 | 2026-07-20 |
| 页面范围 | 英文单页 MVP |
| 本阶段交付 | 信息架构、布局、组件、状态、视觉规范、英文文案与设计验收 |
| 本阶段不包含 | 其他语言页面、暗色模式、商业化模块、最终图形 Logo 资产 |

相关文档：

- `timestamp-competitor-research.md`
- `timestamp-converter-mvp-prd-v1.md`
- `timestamp-converter-technical-decisions-v1.md`
- `unixtick-brand-domain-decision-v1.md`

## 1. 设计结论

页面采用一个英文单页工具站，核心设计为：

> 桌面端以大尺寸转换器为主、Current Timestamp 为侧卡；移动端改为单列，先露出当前 s/ms，再进入双向转换器。结果紧跟输入，不让说明内容打断任务。

视觉方向：

- 清晰而非功能堆叠；
- 专业而非传统后台；
- 有开发者工具感，但不使用大面积黑色终端风格；
- 通过等宽数字、明确单位、时区标签和稳定对齐建立可信感；
- 使用轻量边框、留白和单一蓝色主色，不依赖装饰图片。

竞品设计取舍：

- 学习 Epoch Converter 的功能完整度，但不复制其高密度布局；
- 学习 EpochUtils 的模块化和简洁输入路径；
- 学习 Current Millis 的打开即用和一键复制；
- 不把广告、教程或长内容插入输入和结果之间；
- 对竞品容易含糊的单位、精度和时区解释做显式展示。

## 2. 设计目标

### 2.1 核心目标

1. 用户进入页面后 5 秒内理解如何转换；
2. 用户粘贴时间戳后无需点击 Convert 即可看到结果；
3. UTC、所选时区、ISO、相对时间和输入单位不会混淆；
4. 19 位及以上整数在桌面和 360px 移动端均可查看、选择和复制；
5. Auto 判断是便利功能，不伪装成绝对正确；
6. DST、范围、非法输入等复杂状态有可操作的解释；
7. 当前时间戳在首屏可见，但不抢占主转换器注意力；
8. 页面下半部分承载 SEO 内容，同时保持工具区高效率。

### 2.2 非目标

- 不设计注册、历史记录、仪表盘；
- 不设计广告位；
- 不设计中文或语言切换器；
- 不设计批量转换、JWT/Snowflake；
- 不通过复杂插画或动画塑造品牌；
- 不在 MVP 设计暗色模式。

## 3. 设计原则

### 3.1 One primary task

页面第一视觉焦点只有转换器。Current Timestamp 是高频辅助模块，内容说明位于工具区之后。

### 3.2 Explain the interpretation

页面不仅给结果，还要告诉用户：

- 输入被解释成什么单位；
- 使用了哪个时区；
- 当前 offset 是多少；
- 结果是否具有真实微秒/纳秒精度；
- Auto 判断是否低置信。

### 3.3 Results stay close to input

结果必须紧跟表单，不通过弹窗或新页面展示。切换单位、时区或日期后，结果原位更新。

### 3.4 Progressive disclosure

首屏突出常用内容：秒、毫秒、UTC、Local/Selected zone。微秒、纳秒、精度说明和技术解释保持可见但降低视觉权重。

### 3.5 Error recovery over error punishment

错误不清空输入，不只写 `Invalid input`，而是说明如何修复。Low confidence 不是红色错误。

### 3.6 Privacy is visible

在工具区底部用一句短文案说明转换在浏览器本地进行，建立信任，不使用打断式隐私弹窗表达核心价值。

## 4. 页面信息架构

```text
Page
├─ Header
│  ├─ Text logo / product name
│  ├─ Converter
│  ├─ Current Time
│  └─ FAQ
├─ Hero
│  ├─ H1 + value proposition
│  └─ Trust line: local, private, accurate
├─ Tool Stage
│  ├─ Converter Card
│  │  ├─ Mode tabs
│  │  ├─ Input panel
│  │  ├─ Inline status / error
│  │  ├─ Results
│  │  └─ Copy / Share / Clear
│  └─ Current Timestamp Card
│     ├─ Seconds
│     ├─ Milliseconds
│     ├─ Microseconds
│     ├─ Nanoseconds
│     └─ Pause / Resume
├─ Format Reference
├─ How Unix Timestamps Work
├─ Accuracy & Privacy
├─ FAQ
└─ Footer
```

页面 Section DOM ID：

- `#converter`
- `#current-time`
- `#formats`
- `#faq`

分享状态独占 URL Hash，例如 `#mode=...`。Header 导航使用页面内 `scrollIntoView` 或等效方式滚动到上述 DOM ID，不改写 URL，也不覆盖现有分享状态。无 JavaScript 时页面内容仍按正常文档顺序可访问。

## 5. 首屏布局

### 5.1 桌面端

最大内容宽度：1120px。Tool Stage 使用约 2:1 网格：

```text
┌──────────────────────────────────────────────────────────────────────┐
│ UnixTick                   Converter  Current Time  FAQ              │
├──────────────────────────────────────────────────────────────────────┤
│ Unix Timestamp Converter                                            │
│ Convert Unix timestamps and dates across time zones — instantly.    │
│ ● Runs locally in your browser  ● No data sent                      │
├──────────────────────────────────────────────────────────────────────┤
│ ┌──────────────────────────────────────┐ ┌─────────────────────────┐ │
│ │ Timestamp to Date | Date to Timestamp│ │ Current Unix Timestamp  │ │
│ │                                      │ │                         │ │
│ │ Timestamp                            │ │ Seconds        [Copy]   │ │
│ │ [ 1704067200...................... ] │ │ 178xxxxxxx              │ │
│ │                                      │ │                         │ │
│ │ Unit                                 │ │ Milliseconds   [Copy]   │ │
│ │ [Auto][s][ms][µs][ns]                │ │ 178xxxxxxxxxx           │ │
│ │                                      │ │                         │ │
│ │ Time zone                            │ │ Microseconds   [Copy]   │ │
│ │ [ Local — Asia/Shanghai, UTC+08 ▾ ]  │ │ ...                     │ │
│ │                                      │ │ Nanoseconds    [Copy]   │ │
│ │ Detected: seconds · High confidence  │ │ ...                     │ │
│ │ ──────────────────────────────────── │ │                         │ │
│ │ UTC                        [Copy]     │ │ Precision: milliseconds │ │
│ │ Jan 1, 2024, 12:00:00 AM             │ │ [Pause]                  │ │
│ │                                      │ └─────────────────────────┘ │
│ │ Asia/Shanghai              [Copy]     │                             │
│ │ Jan 1, 2024, 8:00:00 AM · UTC+08:00  │                             │
│ │                                      │                             │
│ │ ISO 8601                   [Copy]     │                             │
│ │ 2024-01-01T00:00:00Z                 │                             │
│ │                                      │                             │
│ │ [Share result] [Clear]                │                             │
│ └──────────────────────────────────────┘                             │
└──────────────────────────────────────────────────────────────────────┘
```

建议宽度：

- Converter Card：约 736px；
- Current Card：约 352px；
- 栏间距：32px；
- 卡片内部 padding：桌面 28–32px。

### 5.2 平板端

在 768–1023px 范围内：

- Tool Stage 改成单列；
- Converter 在前，Current Timestamp 在后；
- Current 卡片四个单位使用 2×2 网格；
- 内容区保持 24px 边距；
- 结果区仍使用双列 Primary Result Card。

### 5.3 移动端

360–767px 使用单列：

```text
┌──────────────────────────────┐
│ UnixTick                [☰]  │
├──────────────────────────────┤
│ Unix Timestamp Converter     │
│ Fast, accurate and private.  │
│                              │
│ Current Unix Time     [Pause]│
│ Seconds                 Copy │
│ 178xxxxxxxxx                 │
│ Milliseconds            Copy │
│ 178xxxxxxxxxxxx              │
│ µs / ns as secondary rows    │
│                              │
│ ┌──────────────────────────┐ │
│ │ Timestamp → Date        │ │
│ │ Date → Timestamp        │ │
│ ├──────────────────────────┤ │
│ │ Timestamp                │ │
│ │ [1704067200............] │ │
│ │                          │ │
│ │ [Auto][s][ms][µs][ns]    │ │
│ │                          │ │
│ │ Time zone                │ │
│ │ [Asia/Shanghai....... ▾] │ │
│ │                          │ │
│ │ UTC                 Copy │ │
│ │ Jan 1, 2024...           │ │
│ │                          │ │
│ │ Asia/Shanghai       Copy │ │
│ │ Jan 1, 2024...           │ │
│ │                          │ │
│ │ ISO 8601            Copy │ │
│ │ 2024-01-01T...           │ │
│ │                          │ │
│ │ [Share result] [Clear]   │ │
│ └──────────────────────────┘ │
└──────────────────────────────┘
```

移动端决策：

- Current Timestamp 放在转换器上方，但视觉高度控制在约 176–216px；
- s/ms 使用较大数字，µs/ns 使用较小字号和紧凑行；
- H1 与副标题压缩到 2–3 行内；
- Converter Tabs 允许两行文字，不使用缩写到不可理解的程度；
- 单位 Segmented Control 保持五项同屏，必要时减小水平 padding，但触控高度不低于 44px；
- 结果长字符串采用单行横向滚动容器，Copy 固定在右上角；
- 页面本身不得横向滚动。

## 6. 关键页面设计决策

### 6.1 默认输入为空

主 Timestamp 输入默认为空，placeholder 使用示例：

> e.g. 1704067200

原因：

- Current Timestamp 卡已经提供实时值；
- 预填页面加载时刻会迅速变成“过期的当前时间”，容易误解；
- 空输入更符合粘贴日志时间戳的主要流程；
- Empty State 可提供 `Use current timestamp` 快捷按钮。

### 6.2 默认模式

默认 `Timestamp to Date`。两个模式使用完整文字的 Segmented Tabs：

- Timestamp to Date
- Date to Timestamp

桌面端横向并排；窄屏仍横向并排，文字可以两行。Tab 使用 `role="tablist"` 语义并有清晰选中状态。

### 6.3 Current Timestamp 层级

- 秒和毫秒是 Primary；
- 微秒和纳秒是 Secondary；
- 四项始终存在，不折叠；
- µs/ns 下方显示统一说明：`Derived from a millisecond-precision browser clock.`；
- Pause/Resume 放在卡片标题右侧；
- 数字变化不做翻牌动画，避免视觉噪音。

### 6.4 结果区结构

结果分两层：

1. Primary：UTC、Selected Time Zone；
2. Secondary：ISO 8601、Relative Time、Unit Interpretation。

Primary 使用独立卡片/行，字号较大；Secondary 使用紧凑列表。每个可复制结果都有自己的纯图标 Copy 按钮；按钮必须有 tooltip 和 accessible name。

### 6.5 操作优先级

- Copy：使用图标按钮，位于每个结果旁边，是最高频局部操作；
- Share result：结果区底部的次主按钮；
- Clear：文字按钮；
- 不设置全局大号 Convert 按钮；
- 输入有效后即时更新。

## 7. Header

### 7.1 桌面

- 高度：64px；
- 左侧：文字 Logo `UnixTick`，紧凑标记使用 `UT`；
- 右侧：Converter、Current Time、FAQ；
- Feedback 暂不占据主导航，放 Footer；
- Header 不吸顶，避免长期占用垂直空间；如可用性测试显示长页面返回困难，再改为轻量 sticky。

### 7.2 移动

- 显示产品名和 Menu 按钮；
- Menu 打开后仅列页面锚点，不使用全屏复杂导航；
- 如果三项锚点能在 360px 保持清楚，也可直接省略 Menu，以实际视觉稿为准。

### 7.3 Logo

MVP 使用文本标识，不依赖插画 Logo。可在文字左侧使用一个 24px 简单图形：圆形时钟与 `<>` 的抽象组合，但不是设计启动的阻塞项。

## 8. Hero

建议英文内容：

**Eyebrow（可选）**

> Developer Time Tools

**H1**

> Unix Timestamp Converter

**Subtitle**

> Convert Unix timestamps and dates across time zones — instantly and accurately.

**Trust line**

> Runs locally in your browser. Your values are never uploaded.

Hero 不使用大幅插画。背景允许一层非常轻的蓝色径向光晕或网格纹理，但不得降低文本对比度或拖慢加载。

## 9. Converter Card

### 9.1 容器

- 白色 Surface；
- 1px 中性边框；
- 16px 圆角；
- 柔和阴影，仅用于从页面背景中分离；
- 不使用玻璃拟态和大面积渐变；
- 标题、输入、状态、结果之间使用 24px 主间距。

### 9.2 Timestamp 输入

- Label：`Timestamp`；
- 输入高度：56px；
- 等宽字体；
- 桌面字号 18px，移动 16px，避免 iOS 自动缩放；
- 右侧可有 Clear icon，但仅输入非空时出现；
- 输入下方 helper：`Enter a Unix timestamp as a whole number.`；
- 输入错误时边框和 helper 转为 Error；
- 不在输入中插入千位分隔符；
- 允许文本选择和水平滚动。

### 9.3 Unit Segmented Control

Label：`Timestamp unit`

选项：

- Auto
- s
- ms
- µs
- ns

辅助说明通过 tooltip 或下方文本提供完整名称，不让缩写成为唯一解释。Auto 选中时显示：

```text
Detected: seconds · High confidence
```

Low confidence 使用 amber callout：

> This timestamp may use a different unit. Check the detected unit.

Callout 内提供 `Choose a unit` 文本引导，但不弹窗。

### 9.4 Time Zone Combobox

Label：`Display time zone`

Collapsed 示例：

> Local — Asia/Shanghai · UTC+08:00

下拉层结构：

```text
┌──────────────────────────────────┐
│ Search time zones...             │
├──────────────────────────────────┤
│ UTC                              │
│ Local                            │
│ Asia/Shanghai        UTC+08:00   │
│ America/New_York     UTC−04:00   │
│ ...                              │
└──────────────────────────────────┘
```

规则：

- 搜索框在浮层顶部；
- UTC 和 Local 固定在常规列表前；
- 时区名为主文本，offset 为右侧次文本；
- Selected 使用 check icon，不只依赖颜色；
- Keyboard：Arrow、Enter、Escape；
- 无结果：`No time zones found. Try an IANA name such as Europe/London.`；
- 移动端使用底部 Sheet 或近全屏 Dialog，避免窄浮层难操作；
- 移动端打开时自动聚焦搜索，但不得导致页面布局跳动。

## 10. Date to Timestamp 模式

### 10.1 字段布局

桌面：

```text
Date (2fr)          Time (2fr)       Milliseconds (1fr)
[ 2024-01-01 ]      [ 08:00:00 ]     [ 123 ]

Time zone
[ Local — Asia/Shanghai · UTC+08:00                  ]
```

移动：

- Date 独占一行；
- Time 与 Milliseconds 在同一行，Time 占约 2/3；
- Time zone 独占一行；
- `Use current date and time` 作为次按钮，替代含义不够明确的单词 `Now`。

### 10.2 精度提示

表单下方固定显示轻量说明：

> Input precision: milliseconds. Microsecond and nanosecond results are zero-padded.

### 10.3 输出

输出四个 Unix 值：

- Seconds；
- Milliseconds；
- Microseconds；
- Nanoseconds。

Seconds 和 Milliseconds 为 Primary，µs/ns 为 Secondary。每项提供 Copy，不使用千位分隔符。

## 11. DST 状态设计

### 11.1 Nonexistent time

使用红色 Inline Alert，位于日期字段下方、结果区之前：

**Title**

> This local time does not exist.

**Body**

> Clocks move forward in America/New_York at this time. Choose a time before 2:00 AM or after 3:00 AM.

不自动修改用户时间。

### 11.2 Ambiguous time

使用 amber Inline Panel，不作为错误：

> This local time occurs twice. Choose the UTC offset you mean.

显示两个 Radio Card：

```text
( ) Earlier occurrence
    UTC−04:00 · 2024-11-03T05:30:00Z

( ) Later occurrence
    UTC−05:00 · 2024-11-03T06:30:00Z
```

用户选择后再显示最终结果。不能通过颜色区分 earlier/later。

## 12. Results 组件

### 12.1 Primary Result

结构：

```text
UTC                                           [Copy]
January 1, 2024 at 12:00:00 AM
UTC+00:00
```

Selected Zone：

```text
Asia/Shanghai                                 [Copy]
January 1, 2024 at 8:00:00 AM
UTC+08:00 · China Standard Time
```

### 12.2 Secondary Result Rows

```text
ISO 8601              2024-01-01T00:00:00Z           [Copy icon]
Relative time         2 years ago
Interpreted as        1,704,067,200 seconds
```

说明：`Interpreted as` 是解释文本，可包含易读分隔符；复制 Unix 整数时不包含分隔符。

### 12.3 长值处理

- 值容器使用等宽字体；
- 默认单行；
- 内容超过宽度时值区域横向滚动；
- Copy 按钮位于不滚动的区域；
- 桌面可显示淡入渐隐边缘提示可滚动；
- 点击值区域不自动改写内容；
- 可以提供 `Select value` 行为作为 Clipboard 失败回退。

### 12.4 Empty State

输入为空时，不显示大面积空白结果卡。显示紧凑说明：

> Enter a timestamp to see UTC, local time and ISO 8601 results.

操作：

- `Use current timestamp`
- `Try an example`

Example 使用固定 `1704067200`，保证文档和测试稳定。

## 13. Current Timestamp Card

### 13.1 内容层级

```text
Current Unix Timestamp                         [Pause]

SECONDS                                        [Copy]
178xxxxxxxxx

MILLISECONDS                                   [Copy]
178xxxxxxxxxxxx

MICROSECONDS                                   [Copy]
178xxxxxxxxxxxxxxx

NANOSECONDS                                    [Copy]
178xxxxxxxxxxxxxxxxxx

Derived from a millisecond-precision browser clock.
```

### 13.2 更新行为

- 数字直接替换，不添加位移动画；
- Copy 复制屏幕当前快照；
- Pause 后标题旁显示 `Paused` 状态点；
- Resume 立即生成新快照；
- 页面不可见时无需在 UI 中展示额外状态；
- Current 数值区域不使用 `aria-live`。

### 13.3 视觉权重

- Seconds：20–24px；
- Milliseconds：18–20px；
- µs/ns：15–16px；
- Label：11–12px uppercase + letter spacing；
- Copy 使用图标 + 可见 tooltip，移动端可只显示短文字 `Copy`。

## 14. Copy、Share 与反馈

### 14.1 Copy

- 默认按钮：仅显示 Copy icon，并提供 `Copy` tooltip 与 accessible name；
- 成功：按钮内短暂切换 check + `Copied`，约 1.5 秒；
- 同时在页面级 polite live region 通知一次；
- 失败：在该值下方显示：`Could not copy. Select the value and copy it manually.`；
- 不使用遮挡内容的全屏 Toast。

### 14.2 Share

按钮：`Share result`

点击后：

- 生成包含当前转换状态的 Hash；
- 复制链接；
- 显示 `Share link copied`；
- 首次使用可在按钮下方显示一句：`The link contains the current timestamp, unit and time zone.`；
- 不打开社交平台菜单。

### 14.3 Invalid Share State

页面顶部工具区内显示可关闭的非阻断 Notice：

> Some values in this shared link were invalid and have been reset.

保留能够安全恢复的字段。

## 15. 全状态设计矩阵

| 状态 | 视觉表现 | 用户可执行动作 |
|---|---|---|
| Initial | Helper + Empty result state | 输入、Use current、Try example |
| Typing | 保留上一有效结果或显示轻量处理中状态；不闪红 | 继续输入 |
| Loading timezone engine | 时区/日期区局部 spinner + `Loading time zone support...` | 可继续修改输入，不锁全页 |
| Valid | 完整结果、Copy、Share | 复制、换单位/时区、分享 |
| Invalid integer | 输入红边 + 具体 helper | 修改或 Clear |
| Low confidence | Amber callout，不阻断结果 | 手动选择单位 |
| Out of range | 红色 Inline Alert，不显示伪造日期 | 检查单位或输入 |
| Invalid date | 字段级错误 | 修正日期/时间 |
| Invalid time zone | 时区字段错误 + 回退说明 | 重新选择 |
| DST nonexistent | 红色 DST Alert | 修改当地时间 |
| DST ambiguous | Amber Panel + two Radio Cards | 选择 earlier/later |
| Timezone empty search | 空列表说明 | 修改搜索、选择 UTC/Local |
| Copy success | 按钮内 `Copied` | 无需额外动作 |
| Copy failure | 值下方错误 + 可选择文本 | 手动复制 |
| Invalid share state | 顶部非阻断 Notice | 关闭、继续使用 |
| Current running | 数值更新，Pause 可用 | Copy/Pause |
| Current paused | `Paused` 状态，Resume 可用 | Copy/Resume |
| Mobile long value | 值区域横向滚动，Copy 固定 | 滚动、复制 |

Typing 状态建议：输入变为暂时不完整（如只有 `-`）时，结果降为 60% opacity 并标注 `Waiting for a complete number`，不要立即清除所有上下文或显示强错误；停止输入后再显示正式错误。

## 16. 视觉设计系统

### 16.1 颜色

建议浅色主题 Token：

| Token | 建议值 | 用途 |
|---|---|---|
| `bg-page` | `#F6F8FB` | 页面背景 |
| `bg-surface` | `#FFFFFF` | 卡片、输入 |
| `bg-subtle` | `#F0F4F8` | 次级区域 |
| `text-primary` | `#0F172A` | 主文字 |
| `text-secondary` | `#475569` | 次文字 |
| `text-muted` | `#64748B` | 辅助说明 |
| `border-default` | `#D7DEE8` | 卡片与输入边框 |
| `primary` | `#2563EB` | 选中、链接、主操作 |
| `primary-hover` | `#1D4ED8` | Hover |
| `focus-ring` | `#60A5FA` | 键盘焦点 |
| `success` | `#0F766E` | Copy 成功、正常状态 |
| `warning` | `#B45309` | Low confidence、DST ambiguous |
| `warning-bg` | `#FFF7ED` | Warning 背景 |
| `error` | `#B42318` | 错误 |
| `error-bg` | `#FEF3F2` | Error 背景 |

颜色必须在实际字号和背景上验证 WCAG AA。状态除颜色外必须有 icon、标题或文本。

### 16.2 字体

不加载第三方 Web Font，降低隐私、性能和维护成本。

Sans：

```css
system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif
```

Mono：

```css
ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace
```

### 16.3 字号

| 用途 | 桌面 | 移动 |
|---|---:|---:|
| H1 | 42/48 | 32/38 |
| Section title | 28/36 | 24/32 |
| Card title | 20/28 | 18/26 |
| Primary value | 20/28 | 18/26 |
| Body | 16/24 | 16/24 |
| Helper | 14/20 | 14/20 |
| Label | 14/20, medium | 14/20, medium |
| Overline | 12/16 | 12/16 |

### 16.4 间距

采用 4px 基础网格：

- 4：icon/text 微间距；
- 8：相关内容；
- 12：输入内部；
- 16：字段组；
- 24：卡片区块；
- 32：主要模块；
- 48/64/80：页面 Section。

### 16.5 圆角与阴影

- 主卡片：16px；
- 输入/按钮：10px；
- Tag/状态 Chip：999px；
- Popup：12px；
- 阴影保持轻：`0 8px 30px rgba(15, 23, 42, 0.06)`；
- 输入 focus 使用 ring，不通过加重阴影模拟。

### 16.6 图标

- 使用统一 1.75–2px stroke 的 SVG 线性图标；
- 主要包括 Copy、Check、Share、Pause、Play、Chevron、Search、Warning、Error、Info、Close；
- 图标不得通过外部图片请求加载；
- 单独图标按钮必须有 tooltip 与 accessible name。

## 17. 按钮层级

| 类型 | 示例 | 样式 |
|---|---|---|
| Primary | Share result | 蓝色填充，但避免与高频 Copy 争抢 |
| Secondary | Use current timestamp | 白底边框 |
| Tertiary | Clear | 文字按钮 |
| Utility | Copy、Pause | Copy 为纯图标 Ghost；Pause 可保留图标和文字 |
| Destructive | 本产品 MVP 无 | 不预留红色主按钮 |

按钮最小高度 44px；紧凑 Copy 图标按钮也保持至少 40–44px 的触控区域。

## 18. 响应式规范

建议断点：

- `< 768px`：移动单列；
- `768–1023px`：平板单列、结果可双列；
- `>= 1024px`：Converter + Current 双列；
- 最大宽度 1120px，不随超宽屏无限拉伸。

响应式行为：

| 组件 | 桌面 | 移动 |
|---|---|---|
| Header nav | 横向锚点 | 紧凑 nav 或 Menu |
| Tool Stage | 2:1 双列 | Current + Converter 单列 |
| Current values | 单列四行 | s/ms 主行，µs/ns 次行 |
| Result primary | 两列或宽行 | 单列 |
| Date fields | Date/Time/ms 同行 | Date 单行，Time/ms 同行 |
| Timezone list | Anchored popup | Bottom sheet / dialog |
| Actions | 横向 | Share 全宽或优先，Clear 次级 |
| Long numbers | 行内滚动 | 行内滚动，Copy 固定 |

## 19. 动效规范

- 普通 hover/focus：120–160ms；
- Tab 切换：150–200ms 淡入，不做大位移；
- Copy 成功：图标/文字切换，不弹跳；
- Error/Warning：直接出现或轻微淡入，不抖动表单；
- Current Timestamp：无数字滚动动画；
- Timezone Sheet：200ms 左右；
- 支持 `prefers-reduced-motion`，关闭非必要过渡。

## 20. 可访问性设计

- 页面使用一个 H1，Section 标题按 H2/H3 层级；
- 所有输入具有始终可见 Label；
- Helper/Error 使用 `aria-describedby` 关联；
- Tabs 支持键盘和正确 ARIA；
- Segmented Unit 推荐使用 Radio Group 语义；
- Timezone 使用可访问 Combobox/Listbox 模式；
- DST earlier/later 使用真正 Radio；
- Copy 状态通过 polite live region，只通知用户主动操作；
- Current Timestamp 不使用 live region；
- Pause/Resume 状态通过按钮文字和可见状态共同表达；
- Modal/Bottom Sheet 有焦点锁定、Escape 和返回焦点；
- Focus ring 不被 overflow 裁切；
- 错误不只依赖红色；
- 所有点击区域至少接近 44×44px；
- 长字符串可通过键盘访问、滚动和选择；
- 200% 文本缩放时不丢失功能。

## 21. 英文界面文案建议

### 21.1 核心标签

| 场景 | 文案 |
|---|---|
| H1 | Unix Timestamp Converter |
| Subtitle | Convert Unix timestamps and dates across time zones — instantly and accurately. |
| Privacy | Runs locally in your browser. Your values are never uploaded. |
| Tab 1 | Timestamp to Date |
| Tab 2 | Date to Timestamp |
| Timestamp label | Timestamp |
| Unit label | Timestamp unit |
| Time zone label | Display time zone / Time zone |
| Current title | Current Unix Timestamp |
| Current shortcut | Use current timestamp |
| Date shortcut | Use current date and time |
| Share | Share result |
| Clear | Clear |

### 21.2 Helper/Error

| 状态 | 文案 |
|---|---|
| Empty | Enter a Unix timestamp as a whole number. |
| Invalid integer | Enter a whole number without decimals, commas or letters. |
| Low confidence | This timestamp may use a different unit. Check the detected unit. |
| Out of range | This value falls outside the supported years 0001–9999. Check the timestamp and unit. |
| Invalid date | Enter a valid calendar date. |
| Invalid timezone | This time zone is not supported in your browser. Choose another time zone. |
| DST nonexistent | This local time does not exist because the clocks move forward. |
| DST ambiguous | This local time occurs twice. Choose the UTC offset you mean. |
| Copy success | Copied |
| Copy failure | Could not copy. Select the value and copy it manually. |
| Share success | Share link copied |
| Invalid share | Some values in this shared link were invalid and have been reset. |
| Timezone loading | Loading time zone support... |

## 22. 下半页内容设计

### 22.1 Format Reference

使用简洁表格或三列卡片，回答格式差异：

| Format | Example | Best for |
|---|---|---|
| Unix seconds | `1704067200` | APIs and databases |
| Unix milliseconds | `1704067200000` | JavaScript and logs |
| ISO 8601 | `2024-01-01T00:00:00Z` | Human-readable data exchange |

不在这里重复完整转换器。

### 22.2 How Unix Timestamps Work

建议内容结构：

- What is a Unix timestamp?
- Seconds vs milliseconds vs microseconds vs nanoseconds
- UTC and local time zones
- Dates before 1970

每段 80–140 英文词，保持可扫描。

### 22.3 Accuracy & Privacy

使用浅色信息卡：

**Accurate integer handling**

> Large timestamps are processed as integers without losing nanosecond digits.

**Private by design**

> Conversions happen in your browser. Values are not sent to a conversion server.

**Time zone aware**

> View results in UTC, your local zone or another supported IANA time zone.

### 22.4 FAQ

使用原生 `<details>` 风格 Accordion，首项可展开：

1. What is the current Unix timestamp?
2. Is a Unix timestamp in seconds or milliseconds?
3. How do I convert a timestamp to a date?
4. Does a Unix timestamp include a time zone?
5. Why can the same local time occur twice?
6. Are microsecond and nanosecond timestamps precise in the browser?
7. Is my timestamp uploaded?

FAQ 的可见文本与结构化数据保持一致。

## 23. Footer

内容：

- 产品名和一句定位；
- Privacy；
- Terms；
- Feedback；
- `All conversions run locally in your browser.`；
- 年份自动生成不影响静态 SEO 内容。

不在 MVP Footer 放置大量工具目录或空的社交账号。

## 24. 技术决策到 UI 的映射

| 技术决策 | UI 表现 |
|---|---|
| BigInt 纳秒核心 | 长整数完整展示；µs/ns 不截断；等宽字体 |
| Temporal Adapter | 日期模式存在局部 Loading；DST 有明确状态 |
| Browser Intl zones | 时区列表标注浏览器支持；无效区安全回退 |
| 0001–9999 范围 | Out-of-range 文案明确给出范围 |
| Auto confidence | High 使用中性/成功 Chip，Low 使用 amber Callout |
| Hash Share | Share 按钮说明链接包含当前状态 |
| Native date/time | 接受操作系统视觉差异；结果区统一英文格式 |
| Millisecond input | 单独数字字段；µs/ns 显示补零说明 |
| Display/copy split | 页面可读日期与稳定 Copy 值分别定义 |
| Static/privacy | 首屏 Trust line；没有登录和服务器等待状态 |

## 25. 前端设计验收清单

### 25.1 核心任务

- [ ] 用户可在首屏找到 Timestamp 输入；
- [ ] 当前 s/ms 在首屏可见；
- [ ] 默认模式明确为 Timestamp to Date；
- [ ] Auto 与手动单位始终可见；
- [ ] UTC 和 Selected Zone 不会混淆；
- [ ] 每个标准结果都有明确 Copy；
- [ ] Share 与 Clear 层级合理；
- [ ] 输入和结果之间没有无关内容。

### 25.2 状态

- [ ] 设计第 15 节所有状态；
- [ ] Low confidence 不表现成阻断错误；
- [ ] DST ambiguous 显示两个 offset；
- [ ] DST nonexistent 不自动改写输入；
- [ ] Copy failure 提供手动复制；
- [ ] Invalid Share State 非阻断；
- [ ] Temporal 加载只影响局部；
- [ ] Current running/paused 清楚区分。

### 25.3 响应式与无障碍

- [ ] 360px 无页面横向滚动；
- [ ] 19 位以上值可完整访问；
- [ ] 移动端时区选择器可用；
- [ ] 所有控件有可见 Label；
- [ ] 键盘焦点清晰；
- [ ] 状态不只靠颜色；
- [ ] Current 数值变化不触发持续朗读；
- [ ] 200% 文本缩放可用；
- [ ] Reduced Motion 下无不必要动效。

### 25.4 内容与 SEO

- [ ] 页面只有一个 H1；
- [ ] H2/H3 层级连续；
- [ ] 工具说明在静态 HTML 可见；
- [ ] FAQ 可见内容与 JSON-LD 一致；
- [ ] 没有虚假的语言切换入口；
- [ ] 隐私文案不夸大浏览器时钟精度。

## 26. 下一步设计工作建议

进入实际前端设计时按以下顺序：

1. 低保真桌面线框：Hero、Converter、Current、结果区；
2. 低保真移动线框：360px 长数字和时区选择；
3. 状态稿：Invalid、Low confidence、DST 两类、Copy、Share；
4. 视觉方向稿：颜色、字体、卡片、结果层级；
5. 高保真桌面与移动关键页面；
6. 可点击原型：两种转换模式、时区选择、DST 选择；
7. 设计 QA：对照第 25 节；
8. 视觉方案确认后再进入前端编码。

## 27. 仍需在视觉稿阶段确认

- 最终图形 Logo 资产；
- Header 是否需要 Menu；
- Hero 是否保留 Eyebrow；
- Converter/Card 的阴影强度；
- Desktop Result Primary 使用双列还是上下排列；
- 首屏 Current Timestamp 卡片的最终高度；
- Feedback 的最终入口；
- 分析工具是否在 MVP 接入。

这些事项不会改变已确认的页面结构、核心流程和技术边界。

初版已采用以下默认项，后续可根据原型反馈调整：

- 正式品牌名使用 `UnixTick`，主域名使用 `unixtick.com`；Header 采用 `UT + UnixTick` 文本 Logo；
- 移动端 Header 不使用抽屉菜单，仅保留品牌和 FAQ 快捷入口；
- Hero 不显示 Eyebrow，直接以 H1 开始；
- 卡片使用轻边框和非常浅的阴影；
- Copy 统一使用纯图标按钮；
- Desktop Primary Results 使用上下排列，避免日期文本拥挤；
- Current Timestamp 卡片按内容自然高度，不强制与 Converter 等高；
- Feedback 在真实入口确定前不进入主导航；
- 秒精度 ISO 不补 `.000`，例如 `2024-01-01T00:00:00Z`；毫秒、微秒、纳秒分别显示 3、6、9 位小数秒；
- MVP 原型不接入分析工具。

## 28. 最终设计方向

本方案推荐将产品呈现为“可靠的现代时间工具”，而不是复杂开发者门户：

- 首屏完成任务；
- 当前时间随手可复制；
- 单位和时区始终透明；
- 高精度有明确边界；
- 错误状态能够恢复；
- 下半页提供有价值的英文解释和 SEO 内容；
- 视觉克制、加载轻、适合全球用户长期使用。

## 29. 设计预览交付格式

本项目的设计预览采用与 `first-website` 一致的标准静态网页格式：

- 交付文件为 `index.html`、`styles.css`、`script.js`；
- 用户直接双击 `index.html` 即可预览并完成核心转换交互；
- 不要求 Node.js、本地开发服务器、登录或在线托管；
- 不使用数据库、用户系统、服务器 API 或必须联网加载的资源；
- 默认仅交付本地 HTML 原型，除非后续明确提出线上发布需求。

当前可交互初版已经实现，位于 `../timestamp-converter-html-prototype/`。

## 30. V1.2 交互评审整改方案

本节回应 `timestamp-converter-frontend-interaction-review-v1.md`。当本节与前文存在冲突时，以本节为准。

### 30.1 评审判断

评审指出的主要问题成立。完整时区、Now 一致性、日期边界、DST、分享恢复与精度说明，均不是新增功能，而是 PRD 和技术决策已经确定、但初版原型没有完整落实的要求。

本轮采用以下处理原则：

- 正确性问题直接采纳，不以“只是原型”为理由保留静默错误路径；
- 交互建议与已确认的首屏目标冲突时，以用户最新反馈为准；
- 继续保持纯静态、本地运行、无数据库、无账号、无服务器 API；
- 正式发布必须完成 Temporal Polyfill 本地打包和跨浏览器验证，不能把手写 DST 试探作为最终实现；
- canonical 与 OG URL 已按 `https://unixtick.com/` 落地；Feedback 等依赖真实入口的内容待入口确定后再增加。

### 30.2 采纳矩阵

| 评审意见 | 决策 | 设计落点 |
|---|---|---|
| 完整 IANA 时区、搜索、Local、动态 offset | 采纳 | 使用浏览器 `Intl.supportedValuesOf("timeZone")`；UTC 与 Local 置顶；无完整列表能力时使用 Local + 小型常用列表 |
| Now 与所选时区保持同一 Instant | 采纳 | 点击时读取单次 `Date.now()` 快照，再按当前选中时区填写日期字段并往返校验 |
| 0001–0099 年边界 | 采纳 | 禁止使用会产生 1900 偏移的 `Date.UTC(year, ...)` 路径；纳入核心回归测试 |
| Temporal Adapter 与 DST reject/earlier/later | 采纳 | UI 只消费 normal、nonexistent、ambiguous；正式站本地打包锁定版本 Polyfill |
| Timestamp 与 Date 双模式分享 | 采纳 | Hash 恢复 mode、原始字段、单位、时区和 earlier/later 选择 |
| µs/ns 真实精度说明 | 采纳 | Current 与 Date 输出常驻说明“毫秒精度派生”；BigInt 输入精度单独说明 |
| Typing 中间态和 200ms 更新延迟 | 采纳 | `+`、`-` 显示等待状态；Enter 立即验证；正式错误不在未完成输入时闪现 |
| Auto 与手动解释文案区分 | 采纳 | Auto 使用 `Detected` 与 confidence；手动使用 `Interpreted as` 与 `Manually selected` |
| Unit Interpretation | 采纳 | 结果区展示标准化整数与最终解释单位；复制值不含分隔符 |
| 移动端完整 Current 卡片前置 | 不采纳 | 用户已明确转换器首屏优先；移动端保持 Converter 在前、Current 在后 |
| 移动端 s/ms 快捷条 | 暂不采纳 | 会重新增加首屏垂直占用；待真实移动端任务数据证明价值后再评估 |
| Copy 失败内联恢复 | 采纳 | 结果附近显示失败提示和 `Select value`；按钮仍保持纯图标外观 |
| Tabs 完整键盘模型 | 采纳 | `aria-controls`、`aria-labelledby`、roving tabindex、方向键、Home/End |
| 44×44 触控目标 | 采纳 | Copy、Pause、Clear、Tab 和单位选项均按最小 44px 设计 |
| FAQ、隐私和精度内容 | 采纳 | 增加浏览器精度、负时间戳、Auto 误判与主动分享 Hash 说明 |

### 30.3 修订后的首屏结构

桌面端：

```text
Compact Header
Compact Hero
┌──────────────────────── Converter ────────────────────────┐  ┌─ Current ─┐
│ Tabs → Input → compact Unit/Time zone → Result            │  │ s/ms/µs/ns │
└────────────────────────────────────────────────────────────┘  └───────────┘
```

平板和移动端：

```text
Compact Header
Compact Hero
Converter
Current Timestamp
Reference / FAQ
```

约束：

- Header 与 Hero 只承担识别和一句价值说明，不挤占主任务；
- 输入、单位、时区、检测状态和结果连续呈现；
- 单位与时区同排时仍保持 44px 触控高度；
- 320–350px 可改为两行，但页面不得横向滚动；
- Current Timestamp 在移动端不抢占转换器首屏。

### 30.4 时区选择器

正式组件采用可搜索 Combobox：

- 输入支持完整 IANA 名称、Region、City 和下划线转空格搜索；
- UTC 和 `Local — {IANA}` 固定置顶；
- 选项显示以当前目标 Instant 计算的动态 offset；
- 无结果显示 `No time zones found`；
- 无效 Hash 时区回退 Local，并使用非阻断 Notice；
- 桌面使用锚定列表框，移动端可使用 Dialog/Bottom Sheet；
- Escape 关闭、方向键移动、Enter 选择、焦点返回触发器；
- 不请求远程时区 API，不自带完整 tzdata。

静态原型使用原生可搜索 `datalist` 验证数据与任务路径；正式发布前仍需以一致的无障碍 Combobox 替换，并完成 iOS Safari、Android Chrome 和屏幕阅读器验证。

### 30.5 日期与 DST 正确性

业务层统一通过 `DateTimeEngine`：

```text
zonedToInstant(local fields, zone, disambiguation)
instantToZoned(epochNanoseconds, zone)
```

UI 状态：

- normal：直接输出；
- nonexistent：不输出结果，不自动跳到下一小时；
- ambiguous：显示 earlier/later 两项，每项同时展示 UTC offset 和 ISO Instant；
- 用户切换时区时保持已输入的当地字段，不暗中改写；
- 点击 Now 才明确以同一点击瞬间重填字段。

正式站策略：原生 Temporal 优先；不可用时加载编译进本地静态资源的锁定版本 Polyfill。当前三文件原型的 `Intl` fallback 只用于交互验证，不构成发布级跨浏览器正确性承诺。

### 30.6 分享与恢复

Timestamp：

```text
#mode=timestamp&value=1704067200&unit=s&tz=UTC
```

Date：

```text
#mode=date&date=2024-11-03&time=01%3A30%3A00&ms=123&tz=America%2FNew_York&dst=later
```

规则：

- 普通输入不修改 URL；仅在 `Share result` 时创建并复制 Hash；
- 恢复 mode、原始字段、unit、tz 和 ambiguous 选择；
- 非法字段分别忽略，合法字段继续恢复；
- 页面显示非阻断 Notice，不因坏 Hash 崩溃；
- Share 常驻说明链接包含当前转换状态；
- 普通复制播报 `Copied to clipboard`，分享播报 `Share link copied`。

### 30.7 输入、错误与反馈

- 输入后 200ms 更新，Enter 立即验证；
- `+`、`-` 属于 Typing，不立即显示红色错误；
- 错误字段设置 `aria-invalid=true`，并通过 `aria-describedby` 关联错误容器；
- Date、Time、Milliseconds 和 Time zone 可识别具体错误字段；
- 有效转换只做一次简短 `Conversion updated` polite announcement；
- Current Timestamp 不进入 live region；
- Copy 失败时在对应值附近显示恢复操作，不只依赖 Toast。

### 30.8 精度与复制契约

- 用户输入的 µs/ns 使用 BigInt 保留原始精度；
- Current µs/ns 是毫秒时钟补零派生；
- Date 模式的 µs/ns 是毫秒输入补零派生；
- 展示字符串可以本地化，复制值使用稳定格式；
- UTC 优先复制 ISO；Selected Zone 同时显示 IANA 名称与 offset；
- 页面不得使用 `CST`、`IST` 等缩写作为唯一时区信息。

### 30.9 发布前剩余门槛

当前静态原型用于交互验证。正式发布前仍必须完成：

1. 把锁定版本 Temporal Polyfill 编译为本地静态资源；
2. 用正式无障碍 Combobox 替换 `datalist` 原型；
3. Chrome、Firefox、Safari 的 DST 与 0001–9999 边界回归；
4. iOS 与 Android 真机完成双向转换、时区搜索、复制和分享；
5. 360px、200% 缩放、仅键盘和屏幕阅读器验证；
6. 基于 `unixtick.com` 复核 canonical、Open Graph，并补 robots、sitemap 与结构化数据；
7. Feedback 地址确定后再增加入口，不放置失效链接。

### 30.10 V1.2 验收基线

- `1704067200123456789 ns` 保留 9 位小数秒；
- `-1 ns` 使用 floor division 得到 `.999999999Z`；
- `0001-01-01` 与 `0099-12-31` 不发生 1900 年偏移；
- New York DST gap 返回 nonexistent，overlap 返回两个稳定候选；
- Local 永远可选，Now 与点击 Instant 一致；
- Timestamp 与 Date 分享后恢复相同可见状态；
- Auto 与手动单位文案不混淆；
- Current 与 Date 派生的 µs/ns 均有常驻精度说明；
- 仅键盘可切换 Tabs、输入、选单位、选择时区、复制和分享；
- 360px 下核心设置同屏，所有核心触控目标至少 44px。

## 31. V1.3 组合输入控件探索与时区修复

### 31.1 变更背景

V1.2 在桌面宽屏已经压缩了标题和设置区，但狭长窗口仍会把 Unit 与 Time zone 堆成两个独立大模块，继续分割 Timestamp 输入与 Conversion result。与此同时，静态原型使用的原生 `datalist` 在不同浏览器中的点击展开、候选展示和移动端表现不稳定，造成“看得到时区值，但无法可靠修改”的问题。

本轮目标是让输入、解释方式和显示时区形成一个连续任务单元，同时恢复可预测的时区选择交互。

### 31.2 组合控件结构

宽屏：

```text
Timestamp
┌──────────────────────┬──────────┬────────────────────┐
│ 1704067200           │ UNIT     │ TIME ZONE          │
│                      │ Auto  ▾  │ Asia/Shanghai   ▾  │
└──────────────────────┴──────────┴────────────────────┘
helper / Use current timestamp
```

窄屏：

```text
Timestamp
┌──────────────────────────────────────────────────────┐
│ 1704067200                                           │
├───────────────────┬──────────────────────────────────┤
│ UNIT              │ TIME ZONE                        │
│ Auto           ▾  │ Asia/Shanghai                 ▾  │
└───────────────────┴──────────────────────────────────┘
helper / Use current timestamp
```

设计规则：

- 三项共享外边框，表达“一个输入任务”，不再使用两个独立设置模块；
- 宽屏单行，`767px` 以下仅在组合控件内部折成两行；
- 单位由五段式控件改为原生 Select，收回横向与纵向面积；
- 窄屏的 Unit 与 Time zone 仍并排，结果区紧跟输入区；
- 内部控件保持清晰标签、键盘焦点和不小于约 44px 的可操作区域。

### 31.3 时区选择器修复

静态原型不再使用 `input + datalist`，改为原生 JavaScript 实现的显式 Combobox：

- 点击触发器必定打开站内候选面板；
- 支持按 IANA 名称、Region、City 以及空格化名称搜索；
- `new york`、`new_york` 与 `America/New_York` 可命中同一时区；
- Local 与 UTC 置顶，候选显示当前 offset；
- 搜索结果最多渲染 80 项，降低低端移动设备负担；
- 支持方向键、Home、End、Enter 与 Escape；
- 选中项后再提交，不用临时搜索词覆盖已确认值；
- 移动端候选面板采用 fixed 底部浮层，避免被卡片裁切。

Timestamp to Date 与 Date to Timestamp 使用一个共享的已确认时区。任一模式选择新时区后，两侧同步更新并重新计算；分享链接仍只保存一个 `tz`，与该状态模型一致。

### 31.4 决策取舍

- 单位只有五个稳定枚举，原生 Select 的维护成本和无障碍风险低于自定义分段控件；
- 时区包含数百项且需要搜索，原生 Select 不适合，采用受控 Combobox；
- 候选中的 offset 是“当前 offset”，转换结果中的 offset 必须继续按目标 Instant 计算，二者不可复用；
- 完整时区集优先来自 `Intl.supportedValuesOf('timeZone')`，并保留常用时区 fallback，继续满足纯静态、离线运行约束；
- V1.2 第 30.4 节关于“静态原型使用 datalist”的描述自 V1.3 起废止，以本节为准。

### 31.5 本轮验收信号

- 点击两个模式中的 Time zone 都能展开候选并完成选择；
- 选择后两个模式显示同一时区；
- 搜索 `new york` 可以选中 `America/New_York`；
- Escape 关闭面板且不更改已确认时区；
- 360–600px 宽窗口中 Unit 与 Time zone 不再分别占据整行；
- Timestamp、Unit、Time zone 与结果区之间不存在额外的大块空白或独立设置卡片。

## 32. V1.4 Timestamp 标题行整合

### 32.1 调整结论

V1.3 将 Timestamp、Unit 与 Time zone 组合在同一个带边框输入组件内，虽然减少了独立模块，但在狭长窗口下设置项仍占据输入框下方一整行。V1.4 进一步把 Unit 与 Time zone 移到 `Timestamp` 小标题所在行，并统一右对齐：

```text
Timestamp                         UNIT Auto ▾   TIME ZONE Local · Asia/Shanghai ▾
┌───────────────────────────────────────────────────────────────────────────────┐
│ e.g. 1704067200                                                             │
└───────────────────────────────────────────────────────────────────────────────┘
helper                                                     Use current timestamp
```

### 32.2 响应式规则

- 标题固定左对齐，设置组固定右对齐；
- Unit 使用较窄列，Time zone 获得剩余空间；
- 控件高度压缩为 40px 级别，但完整控件边界仍可点击；
- 480px 以下隐藏 Unit 与 Time zone 的视觉辅助标签，保留可访问名称；
- 长时区名称使用省略号，不允许撑破卡片或把设置组推到下一行；
- 时区候选面板、搜索、键盘操作及双模式状态同步逻辑保持不变。

### 32.3 替代关系

本节替代 V1.3 第 31.2 节中“窄屏时 Unit 与 Time zone 位于输入框内部第二行”的布局规则。V1.3 的时区选择器修复与共享状态决策继续有效。

## 33. V1.5 初始空状态精简

### 33.1 决策

删除 Timestamp 模式初始状态中的大型 `Ready when you are / Try an example` 模块。时间戳为空时，结果容器完全隐藏；用户开始输入并形成有效值后，转换结果立即出现。

### 33.2 决策依据

- 输入框 placeholder 已提供示例格式；
- 输入框下方文案已说明只接受整数；
- `Use current timestamp` 已提供更真实的一键体验路径；
- `Try an example` 与上述入口功能重叠；
- 大型空状态占据首屏高度，并把输入区与真正结果区拉开；
- 主要用户任务是转换已知时间戳，不需要额外确认步骤。

### 33.3 初始使用路径

```text
选择转换方向 → 输入时间戳 → 必要时调整单位/时区 → 立即查看结果
```

初始页面仅保留输入提示和 `Use current timestamp`。错误、检测置信度和结果区域继续按输入状态出现，不使用空白占位卡片。

## 34. V1.6 UnixTick 品牌与域名落地

### 34.1 品牌层级

- 品牌名：`UnixTick`；
- 主域名：`unixtick.com`；
- 紧凑品牌标记：`UT`；
- 页面 H1：`Unix Timestamp Converter`；
- HTML Title：`Unix Timestamp Converter | UnixTick`。

品牌名负责形成记忆，H1 负责明确功能和承接搜索意图。页面不得用品牌名替代核心功能说明。

### 34.2 正式原型改动边界

品牌落地以此前定稿的 `timestamp-converter-html-prototype/` 为基线，仅修改：

- Header 品牌文字和紧凑标记；
- Footer 品牌与域名；
- description、canonical 和 Open Graph 元信息；
- 浏览器页面 Title。

不迁移 Meridian 探索稿的配色、深色 Current Unix time 卡、刻度轨道、高对比结果卡或版式。探索稿继续保存在独立目录，仅同步品牌文字，直到用户明确批准视觉替换。

### 34.3 一致性要求

- 正文标准写法始终为 `UnixTick`；
- 域名标准写法始终为 `unixtick.com`，完整 URL 使用 `https://unixtick.com/`；
- 不混用 `Unixtick`、`Unix Tick` 或旧工作名作为品牌；
- 其他语言页面不翻译品牌名；
- 正式发布前仍需核验域名注册、商标和近似产品风险。
