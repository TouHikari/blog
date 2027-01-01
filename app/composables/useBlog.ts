import type { Article } from '~/types'

// 兼容 tags 字段的两种历史存放位置（顶层 tags / meta.tags）
export const articleTags = (article: Article): string[] => {
  const tags = article.tags || article.meta?.tags || []
  return Array.isArray(tags) ? [...new Set(tags.filter(tag => typeof tag === 'string' && tag.trim()))] : []
}

type Excerpts = Record<string, Record<string, unknown>>

const visible = (article: { draft?: boolean }) => import.meta.dev || article.draft !== true
const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value)

function validArticle(value: unknown): value is Article {
  return isRecord(value) && typeof value.path === 'string' && value.path.startsWith('/blog/')
    && typeof value.title === 'string' && typeof value.date === 'string'
    && (value.description == null || typeof value.description === 'string')
    && (value.category == null || typeof value.category === 'string')
    && Array.isArray(value.tags) && value.tags.every(tag => typeof tag === 'string')
    && !('meta' in value || 'body' in value || 'excerptContent' in value || 'draft' in value)
}

// 静态站缓存缺失或手动重试时复用预渲染页面，避免客户端查询下载整库。
const staticClient = () => import.meta.client && !import.meta.dev && !!useNuxtApp().payload.prerenderedAt

export const useBlog = () => {
  const { data: articles, refresh, status, error } = useAsyncData('blog-articles', async (): Promise<Article[]> => {
    if (staticClient()) {
      const data: unknown = (await loadPayload('/blog', { fresh: true }))?.data?.['blog-articles']
      if (!Array.isArray(data) || !data.every(validArticle)) throw new Error('Invalid blog articles payload')
      return data
    }

    const allBlogArticles = await queryCollection('blog')
      .select('title', 'path', 'date', 'description', 'tags', 'category', 'draft', 'meta')
      .all()

    const processedArticles = allBlogArticles.filter(visible).map(article => ({
      title: article.title,
      path: article.path,
      date: article.date,
      description: article.description,
      tags: articleTags(article as Article),
      category: article.category
    }))

    return processedArticles.sort((a, b) =>
      new Date(b.date).getTime() - new Date(a.date).getTime()
      || a.path.localeCompare(b.path, 'en')
    )
  })

  return { ...articleViews(articles), refresh, status, error }
}

export const useBlogWithExcerpts = () => {
  const blog = useBlog()
  const excerpts = useAsyncData('blog-excerpts', async (): Promise<Excerpts> => {
    if (staticClient()) {
      const data: unknown = (await loadPayload('/categories', { fresh: true }))?.data?.['blog-excerpts']
      if (!isRecord(data) || !Object.entries(data).every(([path, excerpt]) =>
        path.startsWith('/blog/') && isRecord(excerpt) && Array.isArray(excerpt.value)
      )) throw new Error('Invalid blog excerpts payload')
      return data as Excerpts
    }

    const rows = await queryCollection('blog').select('path', 'meta', 'draft').all()
    const result: Excerpts = {}
    for (const row of rows.filter(visible)) {
      const excerpt = row.meta?.excerpt
      if (isRecord(excerpt)) result[row.path] = excerpt
    }
    return result
  })

  const status = computed(() => {
    const states = [blog.status.value, excerpts.status.value]
    if (states.includes('error')) return 'error'
    return states.every(state => state === 'success') ? 'success' : 'pending'
  })
  const error = computed(() => blog.error.value ?? excerpts.error.value)
  const articles = computed(() => {
    const byPath = excerpts.data.value
    // 页头搜索在 SSR 时会再次请求共享列表，已有数据仍可用于渲染首页。
    if (!byPath) return
    return blog.articles.value?.map(article => ({
      ...article,
      excerptContent: byPath[article.path] ?? null
    }))
  })
  const refresh = async () => {
    const queries = [blog, excerpts]
    const failed = queries.filter(query => query.status.value === 'error')
    await Promise.all((failed.length ? failed : queries).map(query => query.refresh()))
  }
  return { ...articleViews(articles), refresh, status, error }
}

function articleViews(articles: Readonly<Ref<Article[] | undefined>>) {
  const recentArticles = computed(() => {
    return articles.value ? articles.value.slice(0, 5) : []
  })

  const tags = computed(() => {
    if (!articles.value) return []
    const tagCounts: Record<string, number> = Object.create(null)
    articles.value.forEach((article) => {
      articleTags(article).forEach((tag) => {
        tagCounts[tag] = (tagCounts[tag] || 0) + 1
      })
    })
    return Object.entries(tagCounts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
  })

  const categories = computed(() => {
    if (!articles.value) return []
    const categoryCounts: Record<string, number> = Object.create(null)
    articles.value.forEach((article) => {
      if (article.category) {
        categoryCounts[article.category] = (categoryCounts[article.category] || 0) + 1
      }
    })
    return Object.entries(categoryCounts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
  })

  const articlesByTag = (tag: string) =>
    (articles.value ?? []).filter((article) => articleTags(article).includes(tag))

  const articlesByCategory = (category: string) =>
    (articles.value ?? []).filter((article) => article.category === category)

  return {
    articles,
    recentArticles,
    tags,
    categories,
    articlesByTag,
    articlesByCategory
  }
}
