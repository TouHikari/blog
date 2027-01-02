# 组件体系

组件位于 `app/components/`。根级组件负责全站入口和布局，子目录按内容、阅读、索引、搜索、插画等用途组织。下表均以该目录为基准。

## 1. Markdown 组件（content/）

`app/components/content/` 下的组件会被 MDC 自动映射（文件名 ↔ 组件名，`Alert.vue` ↔ `::alert`），并覆盖 Nuxt Content 的同名内置组件。

| 组件 | MDC 名称 | Props | 说明 |
| --- | --- | --- | --- |
| `Alert.vue` | `::alert` | `type: 'info' \| 'warning' \| 'danger'`（默认 `info`） | 独立提示在右上角显示网印。提示或选项卡内使用斜标。嵌套由组件上下文识别，无需增加 Markdown 参数 |
| `Tabs.vue` | `::tabs` | 命名插槽即标签页 | 默认选中第一项，横向溢出时可滚动。支持左右键、Home、End 切换 |
| `ProsePre.vue` | 覆盖默认 `pre` | `code/language/filename/highlights/meta/class/style` | 行号逻辑见下；`mermaid` 语言拦截交给 `Mermaid.vue` |
| `ProseTable.vue` | 覆盖默认 `table` | 透传 `class/style` | `.prose-table-scroll` 提供可聚焦的横向滚动区域。行数用于估算屏外高度，首次收到表格本身的尺寸通知后才读取滚动范围。继续监听容器和表格，按真实溢出和当前位置更新方向提示 |
| `Mermaid.vue` | 由 ProsePre 内部使用 | `code?: string` | 服务端输出源码，图表距视口上下 480px 内开始渲染，成功后交给 `ReaderDiagram`，失败时提示并保留源码。打印前触发剩余图表，未完成时打印源码 |

### ProsePre 行号与折叠

- 默认**显示**行号；
- 语言为 `diff`（或类名含 `language-diff`）时**不显示**；
- 元信息、文件名或类名含 `no-lines` 时隐藏行号。带有 Shiki 增删标记的行显示加减符号，删除行不递增计数。
- 超过 24 行的普通代码块默认预览 12 行，底部按钮提供展开与收起。挂载后按渲染的 `.line` 校正可见行数。复制使用完整源码，权限受限时展开并选中原文。
- 搜索定位依赖 `.prose-pre-container > pre.folded` 及 `reader:expand` 事件。不要把行号写入代码文本。
- 正文中的屏外代码使用 `content-visibility: auto`。占位按行数、行高及内边距计算，折叠时按 12 行。调整 `ProsePre` 的预览行数或内边距时，同时检查 `_reader.scss` 的占位。无脚本和打印使用正常排版。
- 行高亮 / 聚焦行 / 诊断色 / diff 的写作语法见 `.qoder/skills/touhikari-blog-dev/references/mdc-authoring.md`。

### Markdown 组件语法

```md
::alert{type="warning"}
内容（支持 Markdown 与行内代码）
::
```

````md
::tabs
#C++ 应用层接口

```cpp
// 第一个标签页
```

#FFRT 任务接口

```cpp
// 第二个标签页
```

::
````

- `::tabs` 的 slot 标题必须以 **ASCII 字母开头**（`#C++` 可以，`#中文` 会导致 remark-mdc 解析失败）。
- 嵌套在 `::tabs` 内的 alert 使用三冒号 `:::alert{type="warning"}`；更深层依次递增冒号数。

#### Mermaid 甘特图的时间单位

起止值都是整数时，用小写 `dateFormat x` 统一按毫秒解析。本站使用的 Mermaid 12.0.0 在大写 `dateFormat X` 下会把纯数字起点当作毫秒、终点当作秒，导致任务条挤在轴的左端。

````md
```mermaid
gantt
    dateFormat x
    axisFormat t%Q
    tickInterval 1millisecond

    采集 :a, 0, 3
    处理 :b, after a, 2ms
```
````

上例中，采集从 t0 到 t3，处理在采集结束后开始，持续两格，到 t5 结束。写成 `3, 5` 也会在 t5 结束。写成 `3, 5ms` 则从 t3 起持续五格，到 t8 结束。

| 时间含义 | 起止值写法 | 轴标签 |
| --- | --- | --- |
| 整数逻辑坐标 | 每格借用 1 毫秒，t3 到 t5 写 `3, 5` | `axisFormat t%Q`，只显示数字可用 `axisFormat %Q` |
| 实际毫秒 | 3 ms 到 5 ms 写 `3, 5` | `axisFormat %Q ms` |
| Unix 秒时间戳 | 起点和终点都乘以 1000，`1700000000, 1700000002` 写成 `1700000000000, 1700000002000` | `axisFormat %s` |

`axisFormat` 只控制显示，`%Q` 显示自 Unix 纪元起的总毫秒数，`%s` 显示整秒数。上表的两秒示例配合 `tickInterval 1second`，可避免多个刻度显示同一秒。仅在需要逐格标注的短轴上用 `tickInterval 1millisecond`。跨度较大时可省略 `tickInterval`，让 Mermaid 自动选择刻度间隔。

## 2. 公共组件（根级）

| 组件 | 职责 |
| --- | --- |
| `AppHeader.vue` | 固定顶栏、栏目导航、全站搜索和“减少效果”开关。移动导航使用原生 `dialog`，打开搜索、切页或进入宽屏时关闭。默认显示完整效果，开启“减少效果”时 `artwork` 为 `false`，通过 `useState` 和 `html.no-art` 在站内同步 |
| `AppFooter.vue` | 欢迎语、版权、Powered by、RSS 订阅入口、站点运行时长（基于 `SITE_BIRTHDAY`，`ClientOnly` 防止水合不一致）和备案号 |
| `TypewriterSlogan.client.vue` | 调用 `useTypewriter`，随机选取 `SLOGANS` 且一轮内不重复。默认逐字打印。手动开启“减少效果”立即补全当前句，随后按 `TYPEWRITER_CONFIG.sentenceInterval` 每 7 秒整句切换。系统减少动态优先，保持一句静止 |
| `PageColumns.vue` | 统一内页标题、主列和版权提示。默认插槽承载正文，`#after` 放文末导航，`#aside` 放目录或索引工具 |
| `ArticlePage.vue` | `collection` 默认为 `blog`，测试页传 `test`。文章描述非空才显示摘要，`ContentRenderer` 渲染正文。测试页不展示博客标签和邻文推荐。错误分流见 [页面与布局](pages-and-layouts.md#7-错误页apperrorvue) |
| `SiteEmpty.vue` | 用 `title`、`note` 描述空态。`action` 配 `to` 渲染链接，否则派发 `reset`。可用 `search` 增加搜索按钮 |
| `SiteSearch.vue` | 按钮、Ctrl / Cmd + K 或 `touhikari:search` 事件唤起。使用 `useSearchDialog` 管理查询、输入法组合、键盘选项、预览、重试和焦点，`useSearchLocation` 处理结果落点 |

### 个人头像和署名

| 素材 | 使用位置 | 行为 |
| --- | --- | --- |
| `app/assets/author-avatar.svg` | 首页欢迎语、关于页自我介绍 | 首页头像链接到 `/about`，窄屏与首段并排，后续段落恢复全宽。关于页把头像放在 `user-identity` 中的问候语与姓名旁，作为装饰图片 |
| `app/assets/author-signature.svg` | 公开文章末尾、手机菜单标题 | 文章中只有署名链接到 `/about`，点阵和斜线不响应点击。菜单中只作标识，保留原有关闭按钮与导航顺序 |

两份素材均按原始比例显示。署名放在 `article` 之后、许可说明之前，避免增加 `useReadProgress` 测量的阅读高度。测试页和草稿不显示文末署名。

## 3. blog/

| 组件 | 职责 |
| --- | --- |
| `Title.vue` | 直接渲染完整文章标题、日期和分类，栏目显示中文标题与 `usePageTitle` 提供的标识。插画使用 `ArtSectionPrint` |
| `List.vue` | 首页列表要求传入 `articles`，由首页布局查询。标题、分类、标签和摘要内链接分别可点，日期及空白不跳转 |
| `Excerpt.vue` | 首页、分类和标签结果共用的文章简介。优先渲染 `excerptContent`，其次使用描述，最后显示“暂无摘要”。复用正文的 `.reading-prose` 排版及阅读提示上下文 |
| `MathContent.vue` | 用 `ContentRenderer` 渲染内容并引入 KaTeX 样式。正文直接使用，首页自介与文章简介由 `useReadingRenderer` 按公式节点选择渲染组件 |
| `QueryResult.vue` | 分类与标签选中后的结果列表。标题悬停或聚焦时沿用首页扫色。原生 `details` 包裹 `BlogExcerpt`，按筛选种类、条件和文章路径记住展开状态 |

## 4. 首页与其他功能组件

### home/

| 组件 | 职责 |
| --- | --- |
| `Title.vue` | 首页英文主标题、`bootup` 动画、标语和 `ArtSolarEye` 头图 |
| `RecentPosts.vue` | 展示 `recentArticles` 前五篇，按 `activePath` 标出当前阅读位置 |
| `TagsCloud.vue` | 默认显示九个标签，可展开其余标签。通过 Vue Router 的 `query` 跳转 `/tags?tag=<名字>` |
| `Links.vue` | 相关链接，依次为 GitHub、哔哩哔哩、网易云音乐、友链、RSS 订阅和实验室 |

### 阅读、栏目与装饰组件

| 目录 | 分工 |
| --- | --- |
| `reader/` | `Outline` 读取章节与进度。窄屏键盘展开目录时聚焦当前项，选章后聚焦正文标题，Esc 返回目录按钮。临时 `tabindex` 在失焦后移除。`Neighbors` 先显示邻文再显示相关阅读。`Diagram` 按图形和视口计算打开倍率，支持拖动、键盘移动、还原与关闭回焦 |
| `catalog/` | `Shell` 统一查询标题、排序、标签查找及错误和空态，`Rail` 展示相关导航，`Cover` 为可见的分类卡片绘制静态封面。数据和 URL 同步由 `useCatalog` 负责 |
| `about/` | `pages/about.vue` 从 Markdown 的 minimark 结构提取标题、连接记录与联系入口。`Outline` 使用原始标题 ID 追踪当前位置，`Contacts` 展示完整或紧凑联系链接 |
| `lab/` | `Gallery` 按行协调说明和焦点，`WorkCard` 承载静帧与绘制器，`Note` 提供示意图和原理，`Finder` 定位本页作品。参见[实验室维护说明](lab.md) |
| `search/` | `SearchFeedback`、`SearchPreview`、`SearchHighlight` 和 `SearchArt` 分别负责状态反馈、正文预览、文字高亮和搜索插画。正文匹配使用构建时的 `search-index.json` |
| `art/` | `SolarEye` 绘制首页头图，`FeedPrint` 绘制首页装饰，`SectionPrint` 按需加载栏目或文章绘图模块。动画跟随可见性、系统减少动态偏好和“减少效果”开关 |

## 5. ui/

| 组件 | 职责 |
| --- | --- |
| `Button.vue` | 基础按钮：`type: 'navbar-brand' \| 'nav'`，仅负责外观（导航中与 `NuxtLink` 组合使用） |
| `Tag.vue` | 标签样式：`to` 可选（有则渲染为 `NuxtLink`）；`clickable` 渲染为 `<button>` 并透传 `click`；`active` 表示选中状态。文章列表与侧栏的标签均可跳到筛选页，标签页的选中状态随地址栏同步 |
| `Collapse.vue` | 折叠容器：ResizeObserver 持续测量内容高度，高度过渡始终跟随实际内容（字体加载等引起的晚到高度变化也会被平滑吸收）；展开 0.3s / 收起 0.2s 不对称节奏；`contentKey` 变化时内容重建淡入；展开过渡完成时派发 `expanded` 事件（供调用方在动画结束后执行滚动等依赖最终布局的动作）；闭合时内容保留（随高度收缩）并通过 `inert` 禁用交互 |

## 6. Lock Marked 集成点

实际命中范围以 `app/plugins/mouse-follower.client.ts` 的 `MARKED_SELECTOR` 为准。当前包括顶栏导航链接和按钮、首页“全部归档”及阅读工具按钮。单独添加 `data-lock-marked` 不会扩大吸附范围。

插件仅在支持悬停的精细指针设备上运行。减少动态、开启“减少效果”、打开对话框、拖动或选中文字时避免吸附。正文、标签、文章列表和摘要仍应支持原生选择、复制与点击。

## 7. 组件编写约定

- 组件样式使用 `<style scoped lang="scss">`，通过 `@use` 复用 `variables` / `font-stacks` / `terminal-glow`，不硬编码色值与字体。首屏字体由 `main.scss` 加载，勿在组件重复引入 `fonts`。Noto Sans SC 由 `app.vue` 异步加载，静态生成时另加 `noscript` 样式链接。
- Props 使用 TS 接口 + `withDefaults`（参考 `Alert.vue`、`Button.vue`）。
- 客户端副作用（事件监听、定时器）必须在 `onUnmounted` 中清理（参考 `AppHeader.vue`、`AppFooter.vue`、`blog/Title.vue`）。
- 仅客户端渲染的组件使用 `.client.vue` 后缀（`TypewriterSlogan.client.vue`）。
- 涉及 SSR 水合差异的 UI（如随机图标、时间显示）用 `onMounted` 置位（`isMounted` 模式）或 `ClientOnly` 包裹，避免水合警告。
- 正文排版由 `plugins/typography.client.ts` 在挂载后标记原有元素，配合 `styles/_content.scss` 控制断行。相同主栏复用观察器，新内容按变化范围处理。保留原始文本节点，以免影响 Vue 更新、复制和搜索高亮的 `Range`。
- `useReadProgress` 将章节信息与位置分开维护。标题节点变化时重查列表，尺寸变化时按文章起点测量位置。目录跳转、折叠代码、切换选项卡和跨断点后都要核对当前章与进度。
