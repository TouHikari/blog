import type { Article } from '~/types'
import { articleTags } from '~/composables/useBlog'

export interface SearchIndexEntry {
  path: string
  text: string
}

export interface SearchResult {
  article: Article
  metaMatched: boolean
  snippet: string | null
}

export interface HighlightSegment {
  text: string
  hit: boolean
}

const SNIPPET_BEFORE = 60
const SNIPPET_AFTER = 142

export const searchTerm = (value: string) => value.trim().replace(/\s+/g, ' ')

function validIndex(entries: unknown): entries is SearchIndexEntry[] {
  if (!Array.isArray(entries)) return false
  const paths = new Set<string>()
  for (const entry of entries) {
    if (typeof entry?.path !== 'string' || !/^\/blog\/[^?#\s]+$/.test(entry.path) ||
      paths.has(entry.path) || typeof entry.text !== 'string') return false
    paths.add(entry.path)
  }
  return true
}

export const highlightSegments = (text: string, keyword: string): HighlightSegment[] => {
  const q = searchTerm(keyword).toLowerCase()
  if (!q) return [{ text, hit: false }]

  const segments: HighlightSegment[] = []
  const lowerText = text.toLowerCase()
  let cursor = 0
  let position = lowerText.indexOf(q)

  while (position !== -1) {
    if (position > cursor) segments.push({ text: text.slice(cursor, position), hit: false })
    segments.push({ text: text.slice(position, position + q.length), hit: true })
    cursor = position + q.length
    position = lowerText.indexOf(q, cursor)
  }
  if (cursor < text.length) segments.push({ text: text.slice(cursor), hit: false })

  return segments
}

const extractSnippet = (text: string, position: number, length: number): string => {
  const start = Math.max(0, position - SNIPPET_BEFORE)
  const end = Math.min(text.length, position + length + SNIPPET_AFTER)
  return `${start > 0 ? '…' : ''}${text.slice(start, end)}${end < text.length ? '…' : ''}`
}

export const useSearch = () => {
  const { articles, recentArticles, status, error, refresh, tags } = useBlog()

  const indexEntries = useState<SearchIndexEntry[] | null>('search-index-entries', () => null)
  const indexStatus = useState<'idle' | 'loading' | 'ready' | 'failed'>('search-index-status', () => 'idle')

  const textByPath = computed(() => {
    const lookup = new Map<string, string>()
    if (!indexEntries.value) return lookup
    const byPath = new Map(articles.value?.map(article => [article.path, article]))
    // Nuxt Content prepends the title and description to the first section, outside the rendered body.
    for (const entry of indexEntries.value) {
      const article = byPath.get(entry.path)
      if (!article) continue
      const prefix = searchTerm([article.title, article.description].join(' '))
      const text = searchTerm(entry.text)
      const body = text === prefix || text.startsWith(prefix + ' ') ? text.slice(prefix.length).trimStart() : text
      lookup.set(entry.path, body)
    }
    return lookup
  })

  // 懒加载构建时索引：会话内只请求一次，失败可重试
  const loadIndex = async () => {
    if (!import.meta.client) return
    // 提前持有 ref，避免 await 之后触碰依赖 Nuxt 上下文的 API（见 docs/nuxt-async-composable-pitfalls.md）
    const status = indexStatus
    const entries = indexEntries
    if (status.value === 'loading' || status.value === 'ready') return

    status.value = 'loading'
    try {
      const data = await $fetch<{ entries: unknown }>('/search-index.json', { retry: 0, timeout: 15000 })
      if (!validIndex(data?.entries)) throw new Error('Unexpected search index payload')
      entries.value = data.entries
      status.value = 'ready'
    } catch (error) {
      console.warn('Failed to load search index:', error)
      status.value = 'failed'
    }
  }

  const search = (keyword: string): SearchResult[] => {
    const q = searchTerm(keyword).toLowerCase()
    if (!q) return []

    const lookup = textByPath.value
    const results: SearchResult[] = []

    for (const article of articles.value ?? []) {
      const metaMatched = [article.title, article.description, article.category, ...articleTags(article).map(tag => '#' + tag)]
        .some(field => field && searchTerm(field).toLowerCase().includes(q))

      const text = lookup.get(article.path)
      let snippet: string | null = null
      if (text) {
        const position = text.toLowerCase().indexOf(q)
        if (position !== -1) snippet = extractSnippet(text, position, q.length)
      }

      if (metaMatched || snippet) results.push({ article, metaMatched, snippet })
    }

    return results.sort((a, b) => Number(b.metaMatched) - Number(a.metaMatched))
  }

  const preview = (path: string) => textByPath.value.get(path)?.slice(0, 202)
  return { indexStatus, loadIndex, search, preview, articles, recentArticles, status, error, refresh, tags }
}
