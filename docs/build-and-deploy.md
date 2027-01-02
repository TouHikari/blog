# 构建与部署

## 1. 常用命令

本地和云端构建均需 Node.js 22.12.0 或更高版本，以满足 Mermaid 12 的要求。智能体可自行启动、构建、静态生成和预览。依赖的安装与更新仍由用户执行。

| 命令 | 作用 |
| --- | --- |
| `npm install` | 安装依赖；`postinstall` 自动执行 `nuxt prepare` |
| `npm run dev` | 启动开发服务器（`http://localhost:3000`，`--host` 模式） |
| `npm run build` | 生产环境构建 |
| `npm run generate` | 静态生成（部署产物；EdgeOne 云端构建使用同一命令） |
| `npm run preview` | 本地预览生产构建 |

> 仓库托管于 GitHub（`origin`）与 CNB（`cnb`，`cnb.cool/TouHikari/blog`）。`.cnb.yml` 定义了云端 VSCode 工作区（启动命令 `npm install && npm run dev`）；本地开发请保持 npm 单包管理器（以 `package-lock.json` 为准）。

## 2. nuxt.config.ts 要点

| 配置 | 说明 |
| --- | --- |
| `modules` | `@nuxt/content`、`@nuxt/eslint`、`@nuxt/icon` |
| `icon.clientBundle.scan` | 从 `app` 下的 Vue、TypeScript 和 `content` 下的 Markdown 收集图标。使用完整图标名，避免运行时拼接导致离线缺图 |
| `content.build.markdown` | TOC 深度 3；Shiki 高亮主题 `houston` + 语言白名单；`remark-math` + `rehype-katex`（数学公式） |
| `nitro.prerender` | `crawlLinks: true`，额外生成 `/sitemap.xml`、`/rss.xml` 和 `/search-index.json`，忽略 `/preview`、`/secret` 和第 3 节列出的客户端筛选链接 |
| `app.head` | 全站默认标题、描述、关键词、分享卡片、结构化数据和 RSS 链接。页面另设独立的 `canonical` 和 `og:url` |
| `ssr` | `true`（服务端渲染 + 静态生成） |
| `vite.optimizeDeps.include` | Vite 在开发期预构建 `@vue/devtools-core`、`@vue/devtools-kit` 和 `mermaid`。生产页面首次绘图时才执行动态导入 |
| `css` | 全局加载 `~/styles/main.scss`，字体文件独立输出。文章页加载 KaTeX 样式，首页自介和文章简介按公式内容加载 |
| `build:manifest` 与 `prerender:generate` | 用客户端清单中的 `styles/noto.css` 文件名生成无脚本回退链接。改动样式入口或部署路径时，核对每个 HTML 中的 `noscript` 链接与实际发布文件相符 |

## 3. 静态生成与 prerender

- `npm run generate` 会基于 `crawlLinks` 爬取站内链接并预渲染未排除的页面。`sitemap.xml` 由 `server/routes/sitemap.xml.ts` 在构建时生成（prerender 静态化输出，数据与页面查询一致、自动排除草稿），`robots.txt` 为 `public/` 下的静态文件直接提供。
- `useCatalog` 在挂载后读取筛选条件，因此无需重复预渲染 `/blog?year=YYYY`、`/blog?year=YYYY&month=MM`、`/categories?category=非空值` 和 `/tags?tag=非空值`。这些规则保留无参数索引页及其 payload，也不排除带分页或其他额外参数的链接。
- `server/routes/search-index.json.ts` 按路径聚合正文搜索段落。确认生成目录内的 `search-index.json` 可直接读取，仅含公开文章。
- `rss.xml` 由 `server/routes/rss.xml.ts` 生成。部署后核对订阅源的链接集合与站点地图中的公开文章一致。爬虫应能访问 `/_nuxt/` 下的样式与脚本。
- `200.html` 和 `404.html` 作为静态回退入口，均设为 `noindex`。部署后核实不存在的路径返回 HTTP 404 并使用缺页入口。
- 内容（`content/`）在构建期固化，修改文章后需要重新构建部署才会生效。
- 文章页 `description` 等渲染细节见 `docs/content-system.md`。
- `app/assets/author-avatar.svg` 和 `author-signature.svg` 以 `?no-inline` 导入，`build:manifest` 关闭这两份图片的预取。检查生成的首页时，头像应正常加载，关闭的手机菜单不应触发署名图片请求。打开菜单后再检查署名。
- 静态生成时，从客户端清单中查找 `ProsePre.vue` 动态导入的 `mermaid.core`。仅移除没有 `.mermaid-block` 容器的文章对该脚本的预取。升级依赖后，检查普通代码文章和含图文章的 HTML，确认前者没有该预取，后者仍保留。清单或链接格式无法识别时保留原链接。

## 4. 包管理器与 node_modules 卫生

- 全项目统一使用 **npm**（`package-lock.json` 为唯一 lock 文件），不要引入 pnpm。
- 混装症状：`node_modules` 中同时存在 npm 扁平依赖树与 pnpm `.pnpm` 残留，文件数可达 8 万+，Vite/Nuxt 启动时的文件扫描、`realpath` 解析与 HMR 监听因 NTFS 小文件 I/O 与安全软件实时扫描而变得极慢。
- 恢复方法：彻底删除 `node_modules` 与 pnpm 残留（`.pnpm`、`pnpm-lock.yaml`），保留 `package-lock.json`，只用 npm 重新安装。

## 5. .npmrc 二进制镜像纪律（重要）

项目中存在 native 模块（`better-sqlite3`，`@nuxt/content` 构建依赖），其预编译二进制默认从 GitHub Releases 下载，网络受限时需要二进制镜像。当前 `.npmrc` 只配置了**一个经过验证的镜像**：

```ini
better_sqlite3_binary_host=https://registry.npmmirror.com/-/binary/better-sqlite3
```

### 规则

1. 只允许添加**实际验证过存在**（`curl -I` 返回 200/302）的镜像路径。
2. 依赖树引入任何带原生二进制的包（如 sharp）前，先验证镜像路径；**严禁**配置未验证的路径——历史上 npmmirror 的 libvips 路径实测 404，导致过完整构建事故（见下方根因链）。

### 历史事故根因链（2026-09 实测案例，已闭环）

1. `@nuxt/image` 曾被注册在 `modules` 中（现已移除），其运行时依赖会打进 server bundle；
2. `ipx` 是 `@nuxt/image` 的 `optionalDependency`，其传递依赖 `sharp` 需要下载 libvips 原生二进制；
3. `.npmrc` 中错误的 `sharp_libvips_binary_host`（404）把 sharp 的下载改道至死路 → sharp 安装失败 → npm 按 optional 语义**静默跳过** ipx 子树（安装阶段无报错）；
4. 依赖 lock 变化导致 EdgeOne 依赖缓存失效、触发全新安装后，prerender 阶段加载 server 运行时即报 `Cannot find package 'ipx'`。

**闭环处理（2026-09-23）**：`@nuxt/image` 全站零使用，已从 `modules`、依赖与 `.npmrc` 中完整移除，`sharp → libvips` 风险链从源头消除。

结论保留：**错误的镜像比没有镜像更危险**。镜像配置变更后应验证本地安装，并关注云端首次全量构建。

## 6. EdgeOne 部署

- 平台：腾讯云 EdgeOne；构建命令 `npm run generate`（输出静态产物）。
- 依赖缓存与 lock 文件绑定：lock 变化会触发全新安装，是上述依赖问题最容易暴露的窗口。
- 排查顺序（构建失败时）：构建日志定位阶段（install / build / prerender）→ 检查 `.npmrc` 每个镜像路径是否有效（curl HEAD）→ 检查 lock 文件变化 → 本地复现安装。

## 7. 静态资源与 LFS

- `.gitattributes` 将 `public/**` 交给 Git LFS 管理，不要绕过 LFS 直接提交二进制大文件。
- 字体文件：`public/fonts/`（FZG_CN、Orbitron、`maple-mono-cn/` 239 个分片、`alimama-shuheiti/` 34 个分片）均由 LFS 管理；EdgeOne 云端构建可正常拉取（已实测验证）。
- 新增图片建议放入 `public/images/<文章名>/` 目录（现有文章已按此组织）。
- 实验室的五张静帧与标题字形位于 `public/images/lab/`、`public/fonts/lab/`。`build:manifest` 关闭 `art/lab/` 绘图模块的提前预取，进入视口后才动态导入。发布前确认 LFS 资源已经取回，`/lab` 由站内链接爬取生成，站点地图包含该栏目。按[实验室验收说明](lab.md)抽查绘图分包及无脚本回退。

## 8. 变更检查清单

- 修改依赖或 `.npmrc` 后：
  1. 本地 `npm install` 验证安装无缺失；
  2. 本地 `npm run generate` 验证 prerender 通过；
  3. 推送后观察 EdgeOne 首次全量构建日志。
- 修改 `nuxt.config.ts` 的 prerender / modules 配置时：同步检查本文档第 2、5 节与 `.qoder/rules/` 中的相关约束。
