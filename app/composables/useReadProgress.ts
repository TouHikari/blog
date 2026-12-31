import type { Ref } from 'vue'

interface Chapter {
  id: string
  title: string
  number: string
}

export function useReadProgress(body: Ref<HTMLElement | undefined>, enabled: Ref<boolean>, rail: Ref<HTMLElement | undefined>) {
  const chapters = shallowRef<Chapter[]>([])
  const active = ref(-1)
  const percent = ref(0)

  onMounted(() => {
    watch([body, enabled], ([element, showToc], _, onCleanup) => {
      if (!element) return
      let frame = 0
      let dirty = true
      let viewportChanged = false
      let headings: NodeListOf<HTMLElement> | undefined
      let positions: number[] = []
      const article = element.closest('article') ?? element
      const wide = window.matchMedia('(min-width:1024px)')
      const header = document.querySelector<HTMLElement>('.header-container')

      function measure(articleTop: number) {
        dirty = false
        if (!showToc) {
          positions = []
          if (chapters.value.length) chapters.value = []
          return
        }
        headings ??= article.querySelectorAll<HTMLElement>('h2[id],h3[id]')
        let counter = 0
        positions = []
        const items = Array.from(headings)
          .filter(h => !h.closest('[hidden], [inert]') && h.getClientRects().length)
          .map(h => {
            positions.push(h.getBoundingClientRect().top - articleTop)
            const footnotes = h.matches('section.footnotes > h2#footnote-label')
            return {
              id: h.id,
              title: footnotes ? '脚注' : h.textContent?.trim() || h.id,
              number: footnotes ? '↳' : h.tagName === 'H2' ? String(++counter).padStart(2, '0') : '',
            }
          })
        // 仅位置变化时保留目录引用，避免触发侧栏重新渲染和滚动定位。
        const previous = chapters.value
        if (viewportChanged || items.length !== previous.length || items.some((item, i) => {
          const old = previous[i]!
          return item.id !== old.id || item.title !== old.title || item.number !== old.number
        })) chapters.value = items
        viewportChanged = false
      }

      function update() {
        frame = 0
        const box = article.getBoundingClientRect()
        if (dirty) measure(box.top)
        const start = header?.offsetHeight || (innerWidth < 768 ? 56 : 64)
        const bottom = innerHeight - (wide.matches ? 0 : rail.value?.offsetHeight ?? 45)
        const end = box.bottom <= bottom + 1
        const fraction = (start - box.top) / Math.max(1, box.height - bottom + start)
        percent.value = end ? 100 : Math.floor(Math.max(0, Math.min(1, fraction)) * 100)
        const boundary = start + 56 - box.top
        let left = 0
        let right = positions.length
        while (left < right) {
          const middle = Math.floor((left + right) / 2)
          if (end || positions[middle]! <= boundary) left = middle + 1
          else right = middle
        }
        active.value = left - 1
      }

      function schedule() {
        if (!frame) frame = requestAnimationFrame(update)
      }
      function invalidate() {
        dirty = true
        schedule()
      }
      function onResize() {
        viewportChanged = true
        invalidate()
      }

      const resize = new ResizeObserver(invalidate)
      resize.observe(article)
      const title = document.querySelector('.page-heading')
      if (title) resize.observe(title)
      const changes = new MutationObserver(records => {
        if (records.some(record => record.type === 'childList' || record.attributeName === 'id')) headings = undefined
        invalidate()
      })
      changes.observe(article, { childList: true, subtree: true, attributeFilter: ['hidden', 'inert', 'id'] })
      document.fonts.addEventListener('loadingdone', invalidate)
      window.addEventListener('scroll', schedule, { passive: true })
      window.addEventListener('resize', onResize)
      schedule()
      onCleanup(() => {
        resize.disconnect()
        changes.disconnect()
        cancelAnimationFrame(frame)
        document.fonts.removeEventListener('loadingdone', invalidate)
        window.removeEventListener('scroll', schedule)
        window.removeEventListener('resize', onResize)
      })
    }, { immediate: true, flush: 'post' })
  })

  return { chapters, active, percent }
}
