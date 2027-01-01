# 样式系统

项目样式基于 SCSS（`sass-embedded` 编译），设计令牌集中在 `app/styles/`。暗色终端界面以酸黄绿和银紫区分操作与辅助信息。页头插画、斜切节号和提示图标采用印刷风格。

## 1. 加载链路

- `nuxt.config.ts` 全局引入 `~/styles/main.scss`。正文由 `ArticlePage` 加载 KaTeX 样式，首页自介和文章简介仅在含公式时加载。
- `main.scss` 加载 `variables`、`font-stacks`、`fonts`、`maple-mono-cn`、`alimama-shuheiti`、`content` 和 `scanlines`。其中 `fonts`、`maple-mono-cn` 与 `alimama-shuheiti` 是字体 CSS 的**唯一注入点**，只允许出现在这里。
- `_content.scss` 引入 `variables` 和 `font-stacks`，处理 Markdown 共用排版。具体控件的状态样式由各自组件维护。
- 组件内按需 `@use`（SCSS 模块系统，变量/字体栈/mixin 可在任意组件复用）：

```scss
@use '@/styles/variables' as *;
@use '@/styles/font-stacks' as *;
@use '@/styles/terminal-glow' as *; // 需要发光/闪烁效果时
```

> ⚠️ 组件**禁止** `@use '@/styles/fonts'`：该文件承载全部 `@font-face` 声明，Sass 的 `@use` 会把它复制进每个组件的 CSS 产物（曾导致每页 HTML 膨胀至 2.6 MB）。

## 2. 文件职责

| 文件 | 职责 |
| --- | --- |
| `_variables.scss` | 全部设计令牌：颜色、间距、字体尺寸/行高/字重、布局、断点、动画、网格与扫描线参数 |
| `_font-stacks.scss` | 组合字体栈等纯 SCSS 变量（零 CSS 输出），供组件 `@use` |
| `_sidebar.scss` | 侧栏标题共用的字号、前缀、边线与间距 |
| `_page-heading.scss` | 标题区、标语、心跳图标与头图定位。绘图逻辑在 `app/art/`，标题与链接保持真实 HTML |
| `_catalog.scss` | 归档、分类、标签的栏目布局和列表样式 |
| `_fonts.scss` | 首屏字体的 `@fontsource` 导入与本地 `@font-face`（Orbitron 自托管、FZG_CN），仅被 `main.scss` 引用 |
| `noto.css` | 正文回退字体 Noto Sans SC 的 400 与 700 全量声明，由 `app.vue` 在客户端异步加载。静态生成时从客户端清单取文件名，给禁用脚本的页面补入 `noscript` 样式链接 |
| `_maple-mono-cn.scss` | Maple Mono CN 的 239 条 `@font-face` 分片声明（自托管 `public/fonts/maple-mono-cn/`，Git LFS），仅被 `main.scss` 引用 |
| `_alimama-shuheiti.scss` | AlimamaShuHeiTi 的 34 条 `@font-face` 分片声明（自托管 `public/fonts/alimama-shuheiti/`，Git LFS），仅被 `main.scss` 引用 |
| `_content.scss` | Markdown 基础排版。正文、文章简介、首页自介与关于页共享行内代码、加粗、删除标记和链接样式 |
| `_reader.scss` | 由 `ArticlePage.vue` 和 `useReadingRenderer` 引入。在 `.reading-prose` 内统一正文、文章简介和首页自介的字号、行高、段距、标题、引文、列表、图片、公式和脚注 |
| `terminal-glow.scss` | 发光/闪烁 mixin（`glow-text-*` / `flicker-effect`），零 CSS 输出 |
| `_scanlines.scss` | 全屏扫描线（`body::before`）与全局关键帧（`flicker`、`blink`） |
| `main.scss` | 全局基础、根节点自定义属性、选区与焦点、`.inner` 版心、分层滚动及减少动态规则 |

## 3. 设计令牌（摘要）

- **页面与正文**使用 `$screen`（#0c0d0c）、`$panel`（#1c1e19）、`$paper`（#fafaf3）、`$ink`（#d4d5ce）与 `$muted`（#a5aaa2）。对应的 CSS 变量同名，如 `var(--ink)`。
- **交互与分隔**使用 `$phosphor` → `--mint`（#d1ff39）、`$amber` → `--hot`（#b9b7ff）和 `$rule` → `--rule` / `--line`。标签底色和前景使用 `--tag`、`--tag-fg`。
- **状态**使用 `--loading`、`--warning`、`--danger`。搜索加载、可用、失败和零结果还需有文字反馈。保留 Shiki 的语法着色、diff 和诊断色，避免全局覆盖代码内部的 `span`。
- **断点**为 `$breakpoint-mobile` 768px、`$breakpoint-tablet` 1024px、`$breakpoint-desktop` 1200px、`$breakpoint-desktop-lg` 1400px。版心规则见第 6 节。
- **过渡**：`$transition-fast` 0.15s / `normal` 0.25s / `slow` 0.35s。

静态颜色定义以 `_variables.scss` 为准。需要在浏览器读取的值由 `main.scss` 的 `:root` 映射，图表主题在 `app/utils/mermaid.ts` 单独维护。

完整变量清单与复用规范见 `.qoder/skills/touhikari-blog-dev/references/style-tokens.md`。

## 4. 字体系统

常规字体栈按**西文 → 中文 → 系统回退**排列。`$font-news` 优先使用中文衬线字体。

| 组合栈 | 用途 |
| --- | --- |
| `$font-sans` | 正文 |
| `$font-mono` | 代码、导航、状态栏（JetBrains Mono + Maple Mono CN 自托管） |
| `$font-cyber` | 终端标题与标识（Orbitron 自托管 + AlimamaShuHeiTi） |
| `$font-news` | 文章标题、章节标题和相邻文章标题等衬线排版，对应 `--news` |
| `$font-pixel` | 预留像素字体栈（Fusion Pixel + FZG_CN），当前组件未使用 |
| `$font-serif` | 衬线场景 |

新增字体的步骤：引入字体文件（`@fontsource/*` 或 `public/fonts/`）→ 在 `_fonts.scss` 声明 `@font-face`/导入（CSS 层）→ 在 `_font-stacks.scss` 更新对应组合栈（变量层）。

## 5. 排版与交互规范（修改时必须保持）

- **正文断行**沿用 `_content.scss` 的两端对齐和短行规则。文章正文默认 17px，窄屏 16px。365px 及以下段落靠起始侧。标题自然换行，二级节号见 `_reader.scss`。
- **文章标签**只由链接绘制悬停背景。`#` 伪元素保持透明，文字和前缀的前景色使用相同的进入和退出过渡。
- **长 URL 和行内代码**允许在必要时断开。保持主栏 `min-width: 0`，独立公式由 `.katex-display` 局部横滚，避免页面整体横滚。
- **宽表格**：由 `ProseTable` 组件的外层滚动容器承载横向滚动，不要另加容器。
- **阅读提示**独立使用 `art/NotePrint.vue`，图画固定在右上角，桌面只为相交的文字行留位。嵌套提示与相邻段落之间保留 13px 间隔，首尾不额外叠加外边距。正文摘要与页尾许可独立排版。选项卡切换和代码展开复用 `useReadTransition`。
- **代码状态**行号或增删符号与整行共用不透明的 `--row` 底色，保证横滚时不透字。状态侧线与行盒同高。
- **Mermaid** 主节点使用酸黄绿，连线使用银紫。检查甘特图任务条和文字对比度。放大视图通过 `Teleport` 移动已有 SVG，窄屏工具栏优先保证控制按钮，标题可省略。

## 6. 响应式

| 断点区间 | 主要变化 |
| --- | --- |
| ≤ 365px | 单栏，两侧各 16px |
| 366 ~ 767px | 单栏，两侧各 20px，窄屏导航 |
| 768 ~ 1023px | 单栏最大宽 760px，两侧至少 20px，显示直达导航 |
| ≥ 1024px | 总宽最多 1200px，两侧至少 40px，扣除栏距后按 5∶2 划分 |

媒体查询统一写作 `@media (max-width: #{$breakpoint-mobile - 1px})` 等形式，直接使用 `_variables.scss` 中的断点变量。

`layouts/home.vue` 和 `components/PageColumns.vue` 复用 `--frame-width` 与 `$page-columns`。桌面栏距 `clamp(42px, 5vw, 76px)`，右栏 `.page-tools` 停靠在顶栏下 32px。窄屏工具栏回到普通文档流，文章阅读工具单独固定在底部，需保留 44px 和设备安全区。顶栏高度在 768px 边界从 56px 切换到 64px。

### 分层滚动与装饰

- `useHeadingDepth` 读取头区高度作为位移上限，向下滚动时对头区补偿 59%，前沿额外前移 18%。在有效行程内滚动 80px，预期头区、前沿和正文分别上移 32.8px、94.4px、80px。头区与内容容器必须相邻，正文保持原生滚动。
- `html.no-art` 和 `prefers-reduced-motion: reduce` 停用分层位移、指针形变和主要过渡。保留阅读操作、焦点、提示与错误信息。指针命中范围见 [Lock Marked](lock-marked-guide.md)。

## 7. 约定

- 组件内**不硬编码色值与字体**，一律复用变量。旧 `data-lock-*` 属性不参与指针配色。
- 需要发光/闪烁时复用 `terminal-glow.scss` 的 mixin，不要在组件内重复定义关键帧。
- 全局性修改（如新增工具类或关键帧）放入 `terminal-glow.scss`；一次性的组件样式留在组件 `<style scoped>` 内。
