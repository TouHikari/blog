import { queryCollection } from '@nuxt/content/nitro'
import { articleSummary } from '../../shared/utils/articleSummary'

function escapeXml(value: string): string {
  return value
    .replace(/[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

export default defineEventHandler(async (event) => {
  const { public: { siteUrl } } = useRuntimeConfig(event)
  const articles = await queryCollection(event, 'blog')
    .select('path', 'title', 'date', 'draft', 'description', 'meta', 'body')
    .all()

  const items = articles
    .filter(article => article.draft !== true)
    .map(article => {
      const time = new Date(article.date).getTime()
      return { article, time: Number.isFinite(time) ? time : -Infinity }
    })
    .sort((a, b) => b.time - a.time || a.article.path.localeCompare(b.article.path, 'en'))
    .map(({ article, time }) => {
      const link = escapeXml(new URL(article.path, siteUrl).href)
      return [
        '    <item>',
        `      <title>${escapeXml(article.title)}</title>`,
        `      <link>${link}</link>`,
        `      <guid isPermaLink="true">${link}</guid>`,
        `      <description>${escapeXml(articleSummary(article))}</description>`,
        ...(Number.isFinite(time) ? [`      <pubDate>${new Date(time).toUTCString()}</pubDate>`] : []),
        '    </item>'
      ].join('\n')
    })

  setHeader(event, 'content-type', 'application/rss+xml; charset=utf-8')
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    '  <channel>',
    '    <title>TouHikari.top</title>',
    `    <link>${escapeXml(new URL('/', siteUrl).href)}</link>`,
    `    <atom:link href="${escapeXml(new URL('/rss.xml', siteUrl).href)}" rel="self" type="application/rss+xml"/>`,
    '    <description>TouHikari 的个人技术博客</description>',
    '    <language>zh-CN</language>',
    ...items,
    '  </channel>',
    '</rss>',
    ''
  ].join('\n')
})
