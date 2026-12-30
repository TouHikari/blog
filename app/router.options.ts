import type { RouterConfig } from 'nuxt/schema'
import { START_LOCATION } from 'vue-router'
import { useNuxtApp } from '#app'

export default {
  scrollBehavior(to, from, savedPosition) {
    const app = useNuxtApp()
    const samePage = to.path === from.path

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
      if (to.path.startsWith('/blog/') && typeof to.query.find === 'string' && to.query.find.trim()) return false
      if (samePage && !from.hash && !to.path.startsWith('/blog/')) return false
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
