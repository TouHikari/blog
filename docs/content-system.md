# 内容系统（@nuxt/content v3）

本项目的所有站点内容均为 `content/` 目录下的 Markdown 文件，由 `@nuxt/content` v3 在构建时建立 SQLite 索引（`.data/content/contents.sqlite`，属于构建产物，不入库），页面通过 `queryCollection` 查询并以 `ContentRenderer` 渲染。

## 1. 集合定义（content.config.ts）

| 集合 | 源文件 | schema | 说明 |
| --- | --- | --- | --- |
| `content` | `content/*.md` | `title?`、`description?` | 首页（`index.md`）与关于页（`about.md`） |
| `blog` | `content/blog/*.md` | `date`（必填）、`draft?`、`tags?`、`category?`、`toc?`（passthrough） | 正式文章 |
| `test` | `content/test/*.md` | `date?`、`draft?`、`toc?`（passthrough） | 渲染测试页 |

- `blog` 与 `test` 使用 `.passthrough()`，额外的 frontmatter 字段（如 `description`）会原样保留并可被查询。
- 修改 schema 前请同步检查查询代码（`useBlog` / `useArticle`）与本文档。

## 2. Frontmatter 字段约定

| 字段 | 适用 | 说明 |
| --- | --- | --- |
| `title` | 全部 | 页面标题（SEO 与标题系统使用） |
| `date` | blog 必填 | 字符串或日期；文章列表按此字段倒序排列 |
| `description` | 全部（可选） | 文章详情独立显示摘要，列表缺少富文本摘要时也会读取该字段。用于 SEO description 与检索 |
| `category` | blog（可选） | 单个字符串，参与分类筛选、关键词匹配与相关推荐 |
| `tags` | blog（可选） | 字符串数组，保留作者大小写。参与标签统计、筛选、检索与相关推荐 |
| `draft` | blog / test（可选） | `true` 时仅本机 dev 环境可见；生产环境不进入渲染输出（列表过滤、详情拦截、不进 sitemap），数据保留在客户端快照（刻意设计，见第 4 节） |
| `toc` | blog / test（可选） | 默认为 `true`。显式设为 `false` 时隐藏章节列表，保留阅读进度和返回顶部功能 |

## 3. 摘要截断标记

在独立一行写 `<!--more-->` 或 `<!-- more -->`。首页、分类和标签页会保留标记前的段落、行内格式、图片和代码块。

- `BlogExcerpt` 通过 `useReadingRenderer` 渲染 `excerptContent`。正文与摘要共享 `.reading-prose`，仅正文使用 `data-article-body` 参与全文定位。
- 没有标记时，列表使用 `description`。省略该字段且以普通段落开篇时，Nuxt Content 会自动提取首段纯文本作为描述。以图片或代码块开篇时，描述可能为空，建议手写简短的纯文本描述。
- 描述缺失或仅含空白时，详情页隐藏摘要栏，列表在没有富文本摘要时显示“暂无摘要”。

## 4. 草稿（draft）语义

| 场景 | 行为 |
| --- | --- |
| 文章列表和富文本摘要 | dev 环境包含全部文章，生产构建均排除 `draft === true` 的文章 |
| `useArticle` 详情 | 生产环境将草稿视为不存在，进入 404 流程，隐藏许可条 |
| 全文检索 | 开发模式索引含 blog 草稿，生产模式按可见路径过滤 |
| 站点地图 | 只列出固定页面与非草稿 blog 文章，不含 test、筛选和搜索临时地址 |
| RSS | 只收录非草稿 blog 文章，以文章规范地址作为永久标识，按发表时间倒序排列 |
| `content` 集合（首页/关于） | 不参与草稿过滤 |

> **数据层说明**　项目刻意保留 Nuxt Content 客户端 SQLite 快照中的草稿数据。即使列表、详情、公开搜索索引与站点地图都已过滤，`__nuxt_content/<collection>/sql_dump.txt` 仍可能包含草稿原文。不要在草稿中保存需要保密的内容。

## 5. 查询与数据流

### useBlog（列表）

- `useAsyncData('blog-articles', …)` 在列表、侧栏、栏目、阅读推荐与搜索间共享数据。读取 `status` 和 `error` 区分加载、失败与成功空列表，查询失败可调用 `refresh()`。
- `articles` 按日期倒序，同日以路径升序打破平局。`recentArticles` 取前五篇。`tags` 和 `categories` 按文章数量降序，分别提供 `articlesByTag` 和 `articlesByCategory` 筛选函数。
- `blog-articles` 只返回 `title`、`path`、`date`、`description`、`tags` 和 `category`。查询时额外读取的 `draft` 和 `meta` 用于过滤草稿和兼容旧标签，均不进入列表数据。
- `articleTags` 优先读取 `article.tags`，兼容旧文章的 `article.meta.tags`，排除空白值和非字符串，单篇内去重。

### useBlogWithExcerpts（富文本摘要）

- 仅首页、分类和标签页在 `setup` 中同步注册 `blog-excerpts` 查询。分类和标签页即使尚未选中筛选条件，预渲染时也会加载摘要。归档、阅读推荐和搜索使用轻量列表即可。
- `useBlogWithExcerpts` 复用 `useBlog` 的可见文章，按 `path` 将 `meta.excerpt` 组合到对应文章的 `excerptContent`，保留列表顺序。页面通过统一的 `status`、`error` 和 `refresh()` 处理加载、失败和重试。

静态站客户端缺少缓存或手动重试时，从 `/blog` 的预渲染数据读取列表，从 `/categories` 的预渲染数据读取摘要，避免为这两项查询下载整个内容库。

### useCatalog（栏目筛选）

`useCatalog` 按年份、分类或标签分组。静态首屏先使用默认列表，挂载后读取路由查询并跟随浏览器前进后退。示例为 `/blog?year=2026&month=06`、`/categories?category=os` 和 `/tags?tag=vue%203`。只有指定年份且月份为两位数 01 到 12 时才使用月份。无效月份通过 `router.replace` 单独清除，保留无关参数和锚点。条件有效但无文章时显示空态。

### useArticle（详情）

- `useAsyncData` 与错误重试共用缓存键 `normalizeRoutePath(route.path)`，去除末尾斜杠，根路径保留 `/`。查询参数和锚点不参与缓存键。
- slug 解析：`route.params.slug` 为数组时以 `/` 拼接，查询路径为 `/${collection}/${slug}`。
- 详情查询成功但没有可见文章时调用 `showError` 进入 404，查询异常进入 500。仅当前路径仍有效时触发，避免晚到的旧请求覆盖新页面。
- 标题与 `route.meta.hideLicense` 使用 `flush: 'sync'` 的监听，供 SSR 和 `PageColumns` 读取。摘要、正文和页尾许可分别渲染。正文根节点的 `data-article-body` 保存文章路径，供搜索定位。
- `useReadProgress` 挂载后读取可见 H2、H3 的真实标题锚点，缓存位置并在布局变化后重测。移动目录和桌面侧栏共用当前章节及进度。
- `ReaderNeighbors` 只用于 blog。上一篇为较旧文章，下一篇为较新文章。共同标签每项 2 分，同分类 1 分，取正分前 3 项。与相邻篇重复时合并标记。

### 页面级查询

| 页面 | key | 查询 |
| --- | --- | --- |
| `pages/index.vue` | `'home-content'` | `queryCollection('content').path('/').first()` |
| `pages/about.vue` | `'about-content'` | `queryCollection('content').path('/about').first()` |

关于页从 Markdown 节点构建分节目录，识别联系列表并传给 `AboutContacts`。无法识别的内容继续交由 `ContentRenderer` 渲染。

### 搜索索引（search-index.json）

- `server/routes/search-index.json.ts` 在预渲染时通过 `queryCollectionSearchSections` 按标题提取全文，忽略 `style` 和 `script` 节点，保留代码块正文。按文章 `path` 聚合为 `{ entries: [{ path, text }] }`，写入 `search-index.json`。
- 服务端先按可见文章路径过滤，再合并各章节标题与正文，连续空白折为单个空格。索引只处理 blog。
- 顶栏 `SiteSearch` 通过 `useSearchDialog` 在打开时调用 `useSearch.loadIndex()`。客户端用 `useState` 共享状态与条目，验证路径、唯一性及正文类型。请求超时 15 秒，失败由用户重试。列表查询失败时先重试列表。
- 元数据匹配标题、描述、分类和带 `#` 的标签，按路径合并正文命中，元数据命中优先。索引加载中或失败时仍可用元数据搜索。只有全文索引就绪且无结果时才显示“没有匹配项”。空查询显示近期文章。
- 标题与 Enter 打开文章路径，正文片段使用 `?find=` 并在历史记录中保存片段上下文。`useSearchLocation` 在对应正文中定位文本范围，支持跨行内标签匹配、展开命中的折叠代码，并用 CSS 高亮或块级样式提示。未挂载的选项卡内容可能无法定位。定位失败回到顶部并提示，主动滚动后停止自动纠偏。
- `app/router.options.ts` 优先恢复历史滚动位置，其次定位显式锚点，再交给命中段落定位。返回搜索来源页时，`searchReturn` 用于恢复查询、选中项、展开状态和列表、预览滚动位置。

## 6. SEO

- `nuxt.config.ts` 的 `app.head` 提供站名、默认描述、分享图片、Person 结构化数据和 `/rss.xml` 订阅入口。
- 全站 Open Graph 和 Twitter Card 共用 `public/og-cover.png`（1200 × 630），保留页面各自的标题与摘要。分享封面与浏览器图标分开维护。更换封面时同步核对实际尺寸、媒体类型、绝对网址及两处图片替代文字，图片由 Git LFS 跟踪。
- 文章 SEO 描述、分享卡片、BlogPosting 和 RSS 复用 `shared/utils/articleSummary.ts`。手写描述优先，省略时也可使用 Nuxt Content 自动生成的描述。两者均不截断。
- 只有 `description` 缺失或仅含空白时，才依次从富文本摘要、完整正文中提取首个有文字的顶层普通段落，可越过摘要标记。仅此段落回退限制为 160 个字符（含省略号）。找不到段落时使用标题。
- `app/app.vue` 从 `siteUrl` 和当前路径生成 canonical 与 `og:url`，去掉末尾斜杠、查询参数与锚点。页面通过 `useSeoMeta` 覆盖标题和描述。
- `useArticle` 仅为查询到的 blog 文章输出 BlogPosting。test、无文章及开发模式下的草稿使用 `noindex`。正式验收以生成 HTML 的唯一 canonical、分享元数据、爬虫指令和结构化数据为准。

## 7. 新增内容集合的步骤

1. 在 `content.config.ts` 中 `defineCollection` 定义新集合与 schema。
2. 新建对应内容目录（如 `content/notes/`）并写入带 frontmatter 的 Markdown。
3. 新建页面或组合式函数进行查询（参考 `useBlog` / `useArticle` 的同步模式，避免异步 Composable 陷阱）。
4. 同步更新本文档与相关规则文档（`.qoder/rules/`）。
