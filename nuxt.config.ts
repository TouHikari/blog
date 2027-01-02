// https://nuxt.com/docs/api/configuration/nuxt-config

import { SITE_TITLE } from "./app/utils/constants";

// 站点地址唯一来源：canonical / og / JSON-LD / sitemap 均由此派生
const siteUrl = "https://touhikari.top";
const shareImageUrl = `${siteUrl}/og-cover.png`;
const shareImageAlt =
  "黑色背景上，银紫色星环环绕着一只荧光绿竖瞳眼睛，下方是 TouHikari.top 字样和终端提示符 [TouHikari@localhost ~]$。";
let notoSheet = ""
let mermaidScript = ""

export default defineNuxtConfig({
  compatibilityDate: "2025-07-15",
  devtools: { enabled: false },

  modules: ["@nuxt/content", "@nuxt/eslint", "@nuxt/icon"],

  hooks: {
    "build:manifest"(manifest) {
      // CSS 的客户端构建哈希与 SSR 构建不同，无脚本静态页也要引用真正发布的文件。
      notoSheet = Object.values(manifest).find(asset => asset.src === "styles/noto.css")?.file ?? ""
      mermaidScript = manifest["components/content/ProsePre.vue"]?.dynamicImports
        ?.map(key => manifest[key])
        .find(asset => asset?.isDynamicEntry && asset.name === "mermaid.core")?.file ?? ""
      // 画布进入视口才加载绘图模块，避免静态 HTML 的预取与后续动态导入重复下载。
      for (const asset of Object.values(manifest)) {
        if (asset.src?.startsWith("art/lab/")) asset.prefetch = false
        // 头像和署名交给页面里的 img 加载，避免预取隐藏菜单的署名。
        if (/^author-(avatar|signature)\.[\w-]+\.svg$/.test(asset.file)) asset.prefetch = false
      }
    },
  },

  icon: {
    clientBundle: {
      scan: { globInclude: ["app/**/*.{vue,ts}", "content/**/*.md"] },
    },
  },

  runtimeConfig: {
    public: { siteUrl },
  },

  // NuxtLink 预取策略：关闭默认的「进入视口即预取」（visibility），仅保留 hover/focus 交互预取。
  // 注意：必须显式声明 visibility: false —— defu 会与 Nuxt 默认的 { visibility: true } 深合并。
  experimental: {
    defaults: {
      nuxtLink: {
        prefetchOn: { visibility: false, interaction: true },
      },
    },
  },

  vite: {
    build: {
      assetsInlineLimit(file) {
        if (/\.woff2?$/i.test(file)) return false
      },
    },
    optimizeDeps: {
      include: [
        "@vue/devtools-core",
        "@vue/devtools-kit",
        "mermaid",
      ]
    }
  },

  content: {
    build: {
      markdown: {
        toc: {
          depth: 3, // include h3 headings
        },
        highlight: {
          theme: "houston",
          // Shiki 支持的语言
          langs: [
            "asm",
            "bash",
            "bat",
            "c",
            "cmake",
            "cmd",
            "cpp",
            "css",
            "csv",
            "diff",
            "git-commit",
            "git-rebase",
            "go",
            "html",
            "java",
            "javascript",
            "json",
            "kotlin",
            "lua",
            "make",
            "markdown",
            "mermaid",
            "python",
            "rust",
            "scss",
            "typescript",
            "vue",
            "yaml",
          ],
        },
        remarkPlugins: {
          "remark-math": {},
        },
        rehypePlugins: {
          "rehype-katex": { output: "htmlAndMathml" },
        },
      },
    },
  },

  // 在Nuxt 4中，可以通过app配置来控制加载行为
  nitro: {
    hooks: {
      // 静态回退页没有对应的服务端页面组件，避免索引空壳。
      "prerender:generate"(page) {
        if (!page.fileName?.endsWith(".html") || !page.contents) return
        if (!notoSheet) throw new Error("未在客户端构建清单中找到 Noto Sans SC 样式")
        const fallback = `<noscript><link rel="stylesheet" href="/_nuxt/${notoSheet}"></noscript>`
        page.contents = page.contents.replace("</head>", fallback + "</head>")
        if (mermaidScript && /^\/blog\/[^/?]+/.test(page.route) && !/<div class="mermaid-block[ "]/.test(page.contents)) {
          const prefetch = `<link rel="prefetch" as="script" crossorigin href="/_nuxt/${mermaidScript}">`
          page.contents = page.contents.replace(prefetch, "")
        }
        if (page.route !== "/404.html" && page.route !== "/200.html") return
        page.contents = page.contents.replace(/<meta name="robots"[^>]*>/, '<meta name="robots" content="noindex">')
        if (page.route === "/404.html") {
          page.contents = page.contents.replaceAll(SITE_TITLE, "404 | TouHikari.top")
        }
      },
    },
    prerender: {
      crawlLinks: true,
      routes: ['/sitemap.xml', '/search-index.json', '/rss.xml'],
      ignore: [
        '/preview',
        '/secret',
        /^\/blog\?year=[0-9]{4}(?:&month=[0-9]{2})?$/,
        /^\/categories\?category=[^&]+$/,
        /^\/tags\?tag=[^&]+$/
      ]
    },
  },

  app: {
    head: {
      htmlAttrs: {
        lang: "zh-CN",
      },
      title: SITE_TITLE,
      meta: [
        { charset: "utf-8" },
        { name: "viewport", content: "width=device-width, initial-scale=1" },
        {
          name: "description",
          content:
            "TouHikari 的数字幽灵日志。穿梭于代码与现实的边界，记录那些隐藏在防火墙之后的故事、实验和顿悟。这个网站本身，就是一个正在进行的实验。谨慎访问。",
        },
        {
          name: "keywords",
          content:
            "TouHikari, 黑客, Hacker, 极客, Geek, 网络安全, Cybersecurity, 信息安全, InfoSec, 编程, Coding, 开发, Development, 代码, Code, Linux, 命令行, Command Line, Terminal, 像素字体, Pixel Font, 复古, Retro, Dark Theme, 技术博客, Tech Blog, 个人博客, Personal Blog, 赛博朋克, Cyberpunk, 神秘, 酷, 隐私, Privacy, 加密, Cryptography, Python, C, C++",
        },
        { name: "author", content: "TouHikari" },
        { name: "robots", content: "index, follow" },
        { name: "theme-color", content: "#000000" },
        { name: "apple-mobile-web-app-status-bar-style", content: "black-translucent" },

        // Open Graph
        { property: "og:type", content: "website" },
        { property: "og:site_name", content: "TouHikari.top" },
        { property: "og:title", content: SITE_TITLE },
        {
          property: "og:description",
          content:
            "TouHikari 的数字幽灵日志。穿梭于代码与现实的边界，记录那些隐藏在防火墙之后的故事、实验和顿悟。",
        },
        { property: "og:image", content: shareImageUrl },
        { property: "og:image:type", content: "image/png" },
        { property: "og:image:width", content: "1200" },
        { property: "og:image:height", content: "630" },
        { property: "og:image:alt", content: shareImageAlt },
        { property: "og:locale", content: "zh_CN" },

        // Twitter Card
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: SITE_TITLE },
        {
          name: "twitter:description",
          content:
            "TouHikari 的数字幽灵日志。穿梭于代码与现实的边界，记录那些隐藏在防火墙之后的故事、实验和顿悟。",
        },
        { name: "twitter:image", content: shareImageUrl },
        { name: "twitter:image:alt", content: shareImageAlt },

        // 其他元数据
        { name: "format-detection", content: "telephone=no" },
        { name: "msapplication-TileColor", content: "#000000" },
      ],
      link: [
        { rel: "icon", type: "image/x-icon", sizes: "16x16 32x32 48x48", href: "/favicon.ico?v=prism" },
        { rel: "icon", type: "image/png", sizes: "16x16", href: "/favicon-16x16.png" },
        { rel: "icon", type: "image/png", sizes: "32x32", href: "/favicon-32x32.png" },
        { rel: "icon", type: "image/png", sizes: "48x48", href: "/favicon.png?v=prism" },
        { rel: "icon", type: "image/png", sizes: "192x192", href: "/favicon-192x192.png" },
        { rel: "apple-touch-icon", type: "image/png", sizes: "180x180", href: "/apple-touch-icon.png" },
        {
          rel: "alternate",
          type: "application/rss+xml",
          title: "TouHikari.top RSS Feed",
          href: "/rss.xml",
        },
      ],
      script: [
        {
          type: "application/ld+json",
          innerHTML: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Person",
            name: "TouHikari",
            url: siteUrl,
            sameAs: [
              "https://github.com/touhikari",
              "https://space.bilibili.com/123365221",
            ],
            jobTitle: "Developer",
            description:
              "TouHikari 的数字幽灵日志。穿梭于代码与现实的边界，记录那些隐藏在防火墙之后的故事、实验和顿悟。",
          }),
        },
      ],
    },
  },

  // 或者通过ssr配置来优化加载
  ssr: true,

  css: ["~/styles/main.scss"],
});
