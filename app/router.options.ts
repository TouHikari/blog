import type { RouterConfig } from 'nuxt/schema'
import { START_LOCATION } from 'vue-router'
import { useNuxtApp } from '#app'
import { readingBookmark } from '~/composables/useReadingHistory'
import { normalizeRoutePath } from '~/utils/routePath'

type Position = { left: number, top: number }
let cancelRestore: (() => void) | undefined

// 数据和图表可能在 Nuxt 的页面加载事件之后才撑开长文。
function restoreReading(path: string, hash: string, saved: Position | null, fullPath: string) {
  const bookmarkedTop = saved && readingBookmark(fullPath)
  const controller = new AbortController()
  const { signal } = controller
  let frame = 0
  const observer = new ResizeObserver(schedule)
  let timeout = 0
  function onVisibility() {
    clearTimeout(timeout)
    if (document.hidden) return
    timeout = window.setTimeout(stop, 5000)
    schedule()
  }
  function stop() {
    controller.abort()
    cancelAnimationFrame(frame)
    clearTimeout(timeout)
    observer.disconnect()
    if (cancelRestore === stop) cancelRestore = undefined
  }
  function align() {
    frame = 0
    const body = document.querySelector<HTMLElement>('[data-article-body]')
    if (body?.dataset.articleBody !== path) return
    // 历史导航不一定匹配 :target。先恢复可变高度的排版，再读取或还原坐标。
    if (hash || saved?.top) body.toggleAttribute('data-positioned', true)
    let top = bookmarkedTop?.(body) ?? saved?.top
    if (top === undefined) {
      const el = document.getElementById(hash.slice(1))
      if (!el) return
      const padding = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0
      const margin = parseFloat(getComputedStyle(el).scrollMarginTop) || 0
      top = window.scrollY + el.getBoundingClientRect().top - padding - margin
    }
    if (Math.abs(window.scrollY - top) > 0.75) {
      window.scrollTo({ left: saved?.left ?? 0, top, behavior: 'instant' })
    }
  }
  function schedule() {
    if (!frame && !signal.aborted) frame = requestAnimationFrame(align)
  }

  for (const action of ['wheel', 'touchstart', 'pointerdown', 'keydown', 'pagehide']) {
    window.addEventListener(action, stop, { signal, passive: true })
  }
  cancelRestore = stop
  observer.observe(document.body)
  document.addEventListener('visibilitychange', onVisibility, { signal })
  document.fonts.ready.then(schedule)
  onVisibility()
}

export default {
  scrollBehavior(to, from, savedPosition) {
    const app = useNuxtApp()
    const path = normalizeRoutePath(to.path)
    const samePage = path === normalizeRoutePath(from.path)
    cancelRestore?.()
    // 读者可能在静态正文出现后、客户端接管前已经滚动。
    if (from === START_LOCATION && !savedPosition && !to.hash) return false

    const blogArticle = path.startsWith('/blog/')
    const reading = blogArticle || path.startsWith('/test/')
    if (reading && (to.hash || savedPosition)) {
      const initialAnchor = from === START_LOCATION && !!to.hash
      restoreReading(path, to.hash, initialAnchor ? null : savedPosition, to.fullPath)
      return false
    }

    function destination() {
      if (savedPosition) return { ...savedPosition, behavior: 'instant' as const }
      if (to.hash) {
        const target = document.getElementById(to.hash.slice(1))
        if (target) {
          const padding = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0
          const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0
          return { el: target, top: padding + margin, behavior: 'instant' as const }
        }
      }
      // 匹配段落由正文就绪后的定位器处理，避免二次滚动。
      if (blogArticle && typeof to.query.find === 'string' && to.query.find.trim()) return false
      if (samePage && !from.hash && !blogArticle) return false
      return { top: 0, left: 0, behavior: 'instant' as const }
    }

    if (samePage || from === START_LOCATION) return destination()
    return new Promise<ReturnType<typeof destination>>((resolve) => {
      app.hooks.hookOnce('page:loading:end', () => {
        requestAnimationFrame(() => resolve(destination()))
      })
    })
  }
} satisfies RouterConfig
