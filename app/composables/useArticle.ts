import type { Article } from '~/types'
import { toIsoDate } from '~/utils/date'
import { normalizeRoutePath } from '~/utils/routePath'
import { articleSummary } from '#shared/utils/articleSummary'

// 文章可见性规则（生产环境下草稿视为不存在）的唯一定义，避免多处判断漂移
const queryVisibleArticle = async (collection: 'blog' | 'test', path: string): Promise<Article | null> => {
  const result = await queryCollection(collection).path(path).first()

  if (result && !import.meta.dev && result.draft === true) {
    return null
  }

  return result as Article | null
}

export const useArticle = (collection: 'blog' | 'test' = 'blog') => {
  const route = useRoute()
  const { setTitle } = usePageTitle()
  const app = useNuxtApp()
  const path = normalizeRoutePath(route.path)
  const { public: { siteUrl } } = useRuntimeConfig()

  const { data: article, error, status } = useAsyncData(path, async () => {
    const slug = Array.isArray(route.params.slug) ? route.params.slug.join('/') : route.params.slug
    if (!slug) return null
    
    try {
      return await queryVisibleArticle(collection, normalizeRoutePath(`/${collection}/${slug}`))
    } catch (e) {
      console.error('Error in queryCollection:', e)
      throw e
    }
  })

  const title = computed(() => article.value?.title || 'Blog Article')
  const description = computed(() => article.value ? articleSummary(article.value) : undefined)
  useSeoMeta({
    title,
    description,
    ogTitle: title,
    ogDescription: description,
    ogType: collection === 'blog' ? 'article' : 'website',
    twitterTitle: title,
    twitterDescription: description,
    robots: () => collection === 'test' || !article.value || article.value.draft ? 'noindex' : 'index, follow'
  })

  useHead({
    script: () => {
      const value = article.value
      if (!value || collection !== 'blog') return []
      return [
        {
          type: 'application/ld+json',
          innerHTML: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'BlogPosting',
            headline: value.title,
            description: description.value,
            datePublished: toIsoDate(value.date),
            author: { '@type': 'Person', name: 'TouHikari', url: siteUrl },
            mainEntityOfPage: `${siteUrl}${value.path}`
          }).replace(/</g, '\\u003c')
        }
      ]
    }
  })

  // 文章不存在或为生产草稿时，PageColumns 不显示许可信息。
  // 必须 flush: 'sync' —— SSR 下非 sync 的 watch 不建立 effect，异步数据 resolve 后不会触发；
  // sync 在 SSR 中注册的真实 effect 能在数据 resolve 时同步刷新 meta，保证预渲染 HTML 判定正确
  watch(article, (value) => {
    route.meta.hideLicense = !value
  }, { immediate: true, flush: 'sync' })

  watch(() => article.value?.title, (title) => {
    if (title) setTitle(title)
  }, { immediate: true, flush: 'sync' })

  watch(status, (state) => {
    if (normalizeRoutePath(route.path) !== path) return
    if (state === 'error' || (state === 'success' && !article.value)) {
      const statusCode = state === 'error' ? 500 : 404
      app.runWithContext(() => showError({ statusCode, fatal: true }))
    }
  }, { immediate: true, flush: 'sync' })

  return {
    article,
    status,
    error
  }
}
