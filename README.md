# TouHikari.top

> TouHikari 的数字幽灵日志。穿梭于代码与现实的边界，记录那些隐藏在防火墙之后的故事、实验和顿悟。
> 这个网站是一个正在进行的实验。谨慎访问。

> 从 2026-09-21 开始，本项目不再纯手搓了，开始引入 Agent coding。

TouHikari 的个人技术博客，采用「暗色终端 + 赛博朋克」视觉风格：黑底、霓虹发光、扫描线、等宽字体，文案大量使用终端与黑客文化梗（如 `[TouHikari@localhost ~]$`）。

线上地址：[touhikari.top](https://touhikari.top)

## 技术栈

| 分类 | 技术 |
| --- | --- |
| 框架 | Nuxt 4 + Vue 3.5 + TypeScript |
| 内容 | `@nuxt/content` v3（Markdown + MDC 自定义组件） |
| 样式 | SCSS（sass-embedded）+ 自定义设计变量与终端特效 |
| 渲染增强 | Shiki 代码高亮、KaTeX 数学公式、Mermaid 图表 |
| 图标 | `@nuxt/icon` |
| 代码质量 | `@nuxt/eslint` |
| 包管理 | npm |
| 部署 | 腾讯云 EdgeOne（静态生成） |

## 功能特性

- 首页保留完整 Markdown 摘要、最近文章、标签云和相关链接。桌面首页与阅读页共享 5∶2 网格。
- 顶栏搜索支持 Ctrl / Cmd + K，加载全文索引时仍可查找文章元数据。点标题从头读，点命中片段可定位原文。
- 文章支持章节目录、阅读进度、相邻与相关文章、MDC 提示及选项卡、代码折叠与复制、Mermaid 图表缩放拖动和 KaTeX 公式。
- 归档、分类与标签支持通过查询参数分享筛选条件。缺页和加载异常分别提供恢复操作。
- 标语打印机、程序插画、分层滚动和指定控件的鼠标吸附支持减少动态及关闭装饰。
- [实验室](docs/lab.md)在同一页展示五件可交互作品。首页相关链接和关于页都能进入，支持触控、键盘、减效和静态回退。
- 站内普通链接悬停 50ms 后预取，触屏按下 60ms 后预取，滚动或取消手势会撤销等待中的预取。
- SEO：Open Graph、Twitter Card、JSON-LD、sitemap、robots

## 快速开始

使用 Node.js 22.12.0 或更高版本，包管理器使用 npm。

```bash
npm install        # 安装依赖（自动执行 nuxt prepare）
npm run dev        # 启动开发服务器 http://localhost:3000
npm run build      # 生产环境构建
npm run generate   # 静态生成（部署产物）
npm run preview    # 本地预览生产构建
```

注意事项：

- 本项目使用 npm 管理依赖（以 `package-lock.json` 为准），不要引入 pnpm 依赖树：`node_modules` 中混装两套依赖会显著拖慢 Nuxt/Vite 的启动与热更新。
- `.npmrc` 中为 native 依赖（better-sqlite3）配置了二进制下载镜像；修改镜像配置前请先阅读 [docs/build-and-deploy.md](docs/build-and-deploy.md)，只允许添加经过验证的镜像路径。

## 目录结构

```text
app/                 前端源码（Nuxt 4 目录结构）
├─ art/              程序插画、页边绘制与指针几何
├─ components/       content / blog / home / reader / catalog / search / art / about / ui
├─ composables/      文章与索引查询、搜索定位、阅读进度、标语和视差
├─ layouts/          default / home / clean
├─ pages/            文件式路由页面
├─ plugins/          mouse-follower / prefetch / typography
├─ styles/           SCSS 变量、字体栈与终端特效
├─ types/ utils/     类型定义与工具（常量、日期、Mermaid 渲染）
content/             Markdown 内容（index.md / about.md / blog/ / test/）
docs/                项目技术文档
public/              静态资源（Git LFS 管理）
content.config.ts    内容集合与 schema 定义
nuxt.config.ts       Nuxt 配置（内容渲染、prerender、SEO、Vite）
```

## 内容写作

- 文章放在 `content/blog/`（正式）或 `content/test/`（测试页），首页与关于页为 `content/index.md`、`content/about.md`。
- 文章 frontmatter 常用字段：`title`、`date`（必填）、`description`、`tags`、`draft`、`toc`。
- 在独立一行写 `<!--more-->` 或 `<!-- more -->`，此前的内容会作为首页、分类和标签列表的富文本摘要。省略标记时列表使用文章描述，详见[摘要规则](docs/content-system.md#3-摘要截断标记)。
- `draft: true` 的文章只在本机开发环境渲染可见；生产环境不进入列表 / 详情 / sitemap（数据保留在客户端快照，属刻意设计，详见 [docs/content-system.md](docs/content-system.md)）。
- Markdown 组件语法（`::alert`、`::tabs`、公式、Mermaid 等）见 [docs/component-system.md](docs/component-system.md)。

## 部署

项目部署于腾讯云 EdgeOne，云端构建命令为 `npm run generate`（静态生成，prerender 开启 `crawlLinks`）。
部署与依赖安装的注意事项（`.npmrc` 镜像纪律与历史事故记录）见 [docs/build-and-deploy.md](docs/build-and-deploy.md)。

## 文档

| 文档 | 内容 |
| --- | --- |
| [AGENTS.md](AGENTS.md) | 面向 AI 智能体的协作约定与硬性约束 |
| [docs/content-system.md](docs/content-system.md) | 内容系统：集合、查询、草稿与摘要、SEO |
| [docs/style-system.md](docs/style-system.md) | 样式系统：SCSS 变量、字体栈、终端特效 |
| [docs/component-system.md](docs/component-system.md) | 组件体系：组件清单与 Markdown 组件语法 |
| [docs/pages-and-layouts.md](docs/pages-and-layouts.md) | 页面与布局：路由、布局、标题系统 |
| [docs/build-and-deploy.md](docs/build-and-deploy.md) | 构建与部署：prerender、EdgeOne、镜像纪律 |
| [docs/lock-marked-guide.md](docs/lock-marked-guide.md) | 鼠标跟随与吸附系统（Lock Marked） |
| [docs/nuxt-async-composable-pitfalls.md](docs/nuxt-async-composable-pitfalls.md) | Nuxt 异步 Composable 陷阱 |

## 许可

- 代码：[GPL-3.0](LICENSE.txt)
- 文章内容：知识共享署名-相同方式共享 4.0 国际许可协议（CC BY-SA 4.0）
