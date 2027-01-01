# 页面与布局

项目使用 Nuxt 4 文件式路由，页面在 `app/pages/`，布局在 `app/layouts/`。

## 1. 路由总览

| 路径 | 页面文件 | 布局 | 状态 |
| --- | --- | --- | --- |
| `/` | `pages/index.vue` | `home` | 已实现（内容来自 `content/index.md`） |
| `/about` | `pages/about.vue` | `default` | 从 `content/about.md` 读取正文、连接记录和联系入口，保留原始标题锚点 |
| `/lab` | `pages/lab.vue` | `default` | [实验室](lab.md)，在站点版心内展示横幅与四联画，支持作品锚点和就地展开原理 |
| `/blog` | `pages/blog/index.vue` | `default` | 按年分组的月份日历和文章列表，可切换时间顺序，支持 `?year=2026&month=06` |
| `/blog/[...slug]` | `pages/blog/[...slug].vue` | `default` | 已实现（文章页；渲染由 `ArticlePage` 承载，`useArticle('blog')`） |
| `/test/[...slug]` | `pages/test/[...slug].vue` | `default` | 已实现（渲染测试页；渲染由 `ArticlePage` 承载，`collection="test"` → `useArticle('test')`） |
| `/categories` | `pages/categories/index.vue` | `default` | 分类封面、篇数和近作，可按篇数或名称排序，支持 `?category=os` |
| `/tags` | `pages/tags/index.vue` | `default` | 按分类分组的标签索引，支持查找标签和 `?tag=vue%203` 等分享链接 |

三个索引页通过 `useCatalog` 复用 `useBlog` 的可见文章，均设置 `definePageMeta({ hideLicense: true })`。静态首屏和水合都先显示默认索引，挂载后读取路由查询并响应前进、后退。分类和标签选中后在同一路径显示匹配文章，每篇摘要可独立展开。排序、标签查找词和摘要展开状态由 `useState` 在站内切页时保留，分享和刷新以 URL 中的筛选条件为准。

归档月份必须为两位数 `01` 至 `12`，并且要带年份。缺年或格式错误时，使用 `router.replace` 仅去除月份，保留其他查询参数和锚点。合法空月份、未知分类或标签保留原条件并给出清除入口。查询失败显示重试，不当作空列表。

## 2. 布局

| 布局 | 适用 | 结构 |
| --- | --- | --- |
| `default.vue` | 默认（文章页、关于页等） | `AppHeader` → `main.main-content` 中的页面插槽 → `AppFooter`。内页通过 `PageColumns` 统一页头和正文网格 |
| `home.vue` | 首页（`definePageMeta({ layout: 'home' })`） | `AppHeader` → `HomeTitle` → 首页 Markdown 和 `BlogList`，右侧最近文章、标签云与链接 → `AppFooter`。低于 1024px 时侧栏移至文末 |
| `clean.vue` | 预留 | 空布局，当前未被任何页面使用 |

正文区与首页共用 `--frame-width` 和 `--column-gap`。宽度达到 1024px 时主列占扣除间距后的 5/7，窄屏改为单列。顶栏的菜单断点独立为 768px。全站搜索由 `AppHeader` 提供，支持按钮及 Ctrl / Cmd + K。

`PageColumns` 先渲染 `BlogTitle`，再将默认插槽置于 `.content-prose` 内。`#after` 在正文及版权提示下方，`#aside` 用于目录或栏目工具列。未设置 `hideLicense` 时，正文末尾显示 CC BY-SA 4.0 版权提示。

实验室直接使用默认布局内的 `.inner`，让作品跨满版心。栏目标题与操作说明在 `pages/lab.vue` 内，使用 `usePageSeo` 登记标题与摘要。入口位于首页相关链接和关于页正文。顶栏搜索仍查文章，查找作品在实验室的「操作说明」内。

文章目录保留可见的二、三级标题和原始锚点。自动生成的脚注标题使用独立标识，不增加章节序号。窄屏进度扣除实际阅读栏高度，页脚为固定栏和设备安全区预留空间。

长文初次打开时，正文屏外代码、表格和块公式由浏览器按需排版。目录跳转、锚点直达或恢复非零历史位置时，`router.options.ts` 为当前正文设置 `data-positioned`，让表格和公式按实测高度排版。不要仅依赖 CSS 的 `:target`，站内返回可能只恢复网址和滚动坐标。定位校正以可见页面为准，用户主动滚动、点击或按键时停止。

`useReadingHistory` 在站内导航离开文章时记录靠近视口上沿的可见正文块及其偏移。浏览器前进或后退时，按历史项编号和完整路径匹配，正文块失效时回退到保存的滚动坐标。记录只保存在当前页面的内存中，最多 50 条。首次打开分享地址仍按原有锚点定位。

回归时检查同一标题在屏幕上的位置及目录当前项。先等首图渲染，再跳到后半篇，进入其他栏目后返回。另测跳过图表、无锚点、连续前进后退、手动打断和缩放。屏外图表尚未渲染时，源码与图表的高度差可能影响按页面总高计算的进度。不能只用 `scrollY` 或整数百分比判断读者是否回到同一段。

版权提示使用 `ContentAlert` 的 `license` 模式，不绘制阅读插画。其后先显示上下篇卡片，再显示去重后的相关阅读。双卡在 768px 以下转为单列，只有一篇时占满主栏。

文章页（`/blog/*`、`/test/*`）通过 `useArticle` 写入 `route.meta.hideLicense`，文章不存在或为生产环境草稿时隐藏版权提示。此处保留 `immediate: true` 和 `flush: 'sync'`，以便 SSR 既能处理 payload 缓存命中，又能跟随异步查询结果更新。避免在导航守卫查询内容，以免提前触发客户端 WASM SQLite 初始化。

页脚贴底：`default` 与 `home` 布局的根容器均为纵向 flex（`min-height: 100dvh`）且 `main` 占满剩余高度——页面内容不足一屏时页脚保持贴住视口底部。

## 3. 页面标题系统（usePageTitle）

`app/composables/usePageTitle.ts` 维护全局标题状态：

1. 优先级：`customTitle`（组件调用 `setTitle` 设置） > `titleMap` 静态映射 > 路径回退。
2. `titleMap` 映射：`/` → Home、`/about` → `[:INIT_USER/TouHikari]`、`/blog` → `[SYS_ARCHIVES]`、`/categories` → `[:METADATA_INDEX]`、`/tags` → `[TAG_CLOUD]`。
3. `/blog/` 前缀的路径回退为 slug 文本；路由变化时仅清除已不属于新路由的 `customTitle`（生产构建下静态缓存命中会使 `setTitle` 先于 `_route` 同步执行，无条件清除会误删刚设置的标题）。
4. `useArticle` 监听文章标题并调用 `setTitle`。`blog/Title.vue` 直接显示完整文章标题，栏目显示中文标题和终端标识。打字效果只用于独立的客户端标语。

新增页面时的做法：在 `titleMap` 中登记路径，或由页面内调用 `setTitle`（数据加载完成后经 `watch` 同步）。

## 4. SEO

- `nuxt.config.ts` 的 `app.head` 提供语言、默认标题、描述、关键词、Open Graph、Twitter Card 和站点 JSON-LD。RSS 链接声明本身不会生成订阅源。
- `app.vue` 在运行时注册 `titleTemplate`。canonical 和 `og:url` 使用 `runtimeConfig.public.siteUrl` 与当前路径，排除查询、锚点和尾斜线。栏目筛选结果共用对应索引页的规范地址。
- `usePageSeo` 将首页、关于页和三个索引页各自的标题与描述同步到分享卡片。首页读取 Markdown 标题和描述，关于页优先使用 Markdown 描述。`useArticle` 响应式更新文章元数据，博客页还输出 `BlogPosting`。测试页、草稿及缺失文章使用 `noindex`。
- 导航、栏目标题、文章缓存和正文定位用 `normalizeRoutePath` 比较路径。尾斜杠不影响匹配，浏览器地址、查询参数和锚点原样保留。

## 5. 预加载（plugins/prefetch.client.ts）

首页相关链接和全站页脚用原生链接打开 `/rss.xml`，保留 `type="application/rss+xml"`。预取插件按类型跳过订阅源，避免为 XML 请求不存在的 Nuxt 页面数据。

其余以 `/` 开头的站内链接按指针类型预取，避免在进入视口时批量抢占首屏带宽。

1. **普通 `<a>` 链接**（本插件）：桌面端 `mouseover` 后 50ms 防抖触发 `preloadRouteComponents` + `preloadPayload`（`Set` 去重；`mouseout` 取消，同一链接内部子元素间移动不重置）；触屏设备（`pointer: coarse`）无 hover 语义，改为 `pointerdown` 后 60ms 预取，期间滚动（`touchmove`）或手势取消（`pointercancel`）则放弃，避免滑动误预取。
2. **`NuxtLink`**：由 `nuxt.config.ts` 的 `experimental.defaults.nuxtLink.prefetchOn = { visibility: false, interaction: true }` 控制——关闭「进入视口即预取」，仅保留 hover / focus 交互预取。

该插件只在客户端运行（`.client.ts`）。

## 6. 新增页面指引

1. 在 `app/pages/` 下创建 `.vue` 文件（目录结构即路由）。
2. 需要特殊布局时使用 `definePageMeta({ layout: 'home' })`。
3. 内容驱动页面在 `<script setup>` 顶层调用 `useAsyncData` 和 `queryCollection`，参考 `pages/index.vue` 与 [Nuxt 异步上下文说明](nuxt-async-composable-pitfalls.md)。内页使用 `PageColumns`，博客索引复用 `CatalogShell` 和 `useCatalog`。
4. 在 `usePageTitle` 的 `titleMap` 中登记标题（可选）。
5. 鼠标吸附仅限明确的控件，检查 `plugins/mouse-follower.client.ts` 的目标选择器。保持正文、摘要、标签和列表空白可自由选取。
6. 完成后验证：SSR 无上下文报错、标题正确、CSS 在全部断点下正常。

## 7. 错误页（app/error.vue）

`app/error.vue` 是 Nuxt 根级错误页（特殊页面），渲染时**完整替换 `app.vue`**（`nuxt-root` 中错误组件与 AppComponent 互斥），遵循以下约定：

- 不使用 `NuxtLayout`（布局渲染链不存在）；页面自行引用 `AppHeader` / `AppFooter`，保持全局导航与页脚信息（备案号、运行时长）完整；
- `app.vue` 的 `titleTemplate` 不生效，错误页自带完整标题（`404 | TouHikari.top`）；
- 错误页设置 `noindex`。`useArticle` 仅对当前路径的查询结果调用 `showError`，查询成功但无文章（含生产环境草稿）为 404，查询异常为 500。错误状态码缺省时按 500 处理。
- 404 提供首页、站内搜索和归档。其他错误可重试，重试期间按钮暂时禁用。先调用 `clearNuxtData(normalizeRoutePath(route.path))` 清除对应文章缓存，再调用 `clearError()`，保留当前地址。重试仍可能失败。
- 恢复导航使用 `clearError({ redirect: '/' })`：成功导航后错误态会被 Nuxt 自动清除（`pages/runtime/plugins/router.js` 的 `afterEach`）；当前 URL 已是 `/` 的重复导航场景（如首页运行时错误）由 `clearError` 自身兜底恢复——这也是恢复入口用 `<button>` 而非 `NuxtLink` 的原因；
- 错误页内的 `NuxtLink`（`AppHeader` / `AppFooter`）可直接使用，导航成功后自动恢复；
- 静态部署时，客户端导航或运行时错误由 Nuxt 处理。浏览器直达不存在的路径由 EdgeOne 的静态文件和 404 规则决定。需另验生产响应状态码与 HTML，不能从客户端错误页推断平台行为。
