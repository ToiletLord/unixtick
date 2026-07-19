# UnixTick 品牌与域名决策记录

| 项目 | 内容 |
|---|---|
| 文档版本 | V1.0 |
| 决策状态 | Accepted |
| 决策日期 | 2026-07-20 |
| 品牌名 | UnixTick |
| 主域名 | `unixtick.com` |
| 适用范围 | 产品文档、正式原型、视觉探索稿、后续英文站与品牌资产 |

## 1. 决策结论

时间戳转换工具的正式品牌名采用 `UnixTick`，主域名按 `unixtick.com` 记录。

品牌名负责识别，`Unix Timestamp Converter` 继续作为核心功能名称、页面 H1 和主要 SEO 关键词。二者的推荐组合为：

```text
Unix Timestamp Converter | UnixTick
```

## 2. 命名理由

- `Unix` 直接连接目标用户熟悉的 Unix timestamp 概念；
- `Tick` 同时表达时间流逝、刻度和快速操作，适合工具产品；
- 两个部分均为短词，全球用户较容易识别、输入和记忆；
- 名称能够覆盖当前时间戳转换，也可扩展到 Epoch、时区和日期时间工具；
- 与视觉探索中的时间刻度、子午线和实时信号语言自然匹配。

## 3. 统一写法

| 场景 | 写法 |
|---|---|
| 品牌展示 | `UnixTick` |
| 域名展示 | `unixtick.com` |
| 完整 URL | `https://unixtick.com/` |
| HTML Title | `Unix Timestamp Converter \| UnixTick` |
| Logo 文字标 | `UnixTick` |
| 紧凑图形标记 | `UT` |

不使用 `Unixtick`、`UNIXTICK` 或 `Unix Tick` 作为正文中的标准品牌写法。全大写仅允许出现在受视觉系统控制的小型标签中。

## 4. 页面与 SEO 落点

- Header 品牌显示 `UnixTick`；
- H1 保留 `Unix Timestamp Converter`，确保用户一眼理解功能；
- Footer 显示 `UnixTick` 与 `unixtick.com`；
- canonical 指向 `https://unixtick.com/`；
- Open Graph 的 `site_name` 使用 `UnixTick`；
- 分享链接的状态继续保存在 URL Hash 中，canonical 不包含 Hash；
- 后续语言内页使用同一品牌，不翻译 `UnixTick`。

## 5. 技术影响

品牌与域名变更不改变以下技术决策：

- 纯静态部署；
- 浏览器本地转换；
- 无数据库、账号系统和服务器转换 API；
- BigInt 精度模型；
- IANA 时区与 DST 处理；
- Hash 分享状态模型。

正式部署时需要基于 `unixtick.com` 补齐或复核 robots.txt、sitemap.xml、Open Graph 图片、结构化数据、隐私页面和分析服务域名配置。

## 6. 发布前外部核验

本决策表示产品内部采用该名称和域名，不等同于已经完成外部权利确认。正式注册或公开发布前必须核验：

1. `unixtick.com` 的实时注册与所有权状态；
2. 主要目标市场中的商标与近似名称；
3. GitHub、X、LinkedIn 等主要账号名称；
4. 搜索结果中是否存在容易混淆的同类产品；
5. “UNIX” 相关名称使用规范和潜在法律风险。

若外部核验失败，需要重新开启品牌决策，但不得在代码和文档中临时混用多个名称。
