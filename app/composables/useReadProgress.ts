import type { Ref } from 'vue'

interface Chapter {
  id: string
  title: string
  number: string
  top: number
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
      const article = element.closest('article') ?? element
      const wide = window.matchMedia('(min-width:1024px)')
      const header = document.querySelector<HTMLElement>('.header-container')

      function measure() {
        let counter = 0
        const headings = showToc ? article.querySelectorAll<HTMLElement>('h2[id],h3[id]') : []
        chapters.value = Array.from(headings)
          .filter(h => h.getClientRects().length && !h.closest('[hidden], [inert]'))
          .map(h => {
            const footnotes = h.matches('section.footnotes > h2#footnote-label')
            return {
              id: h.id,
              title: footnotes ? '脚注' : h.textContent?.trim() || h.id,
              number: footnotes ? '↳' : h.tagName === 'H2' ? String(++counter).padStart(2, '0') : '',
              top: h.getBoundingClientRect().top + window.scrollY,
            }
          })
        dirty = false
      }

      function update() {
        frame = 0
        if (dirty) measure()
        const box = article.getBoundingClientRect()
        const start = header?.offsetHeight || (innerWidth < 768 ? 56 : 64)
        const bottom = innerHeight - (wide.matches ? 0 : rail.value?.offsetHeight ?? 45)
        const end = box.bottom <= bottom + 1
        const fraction = (start - box.top) / Math.max(1, box.height - bottom + start)
        percent.value = end ? 100 : Math.floor(Math.max(0, Math.min(1, fraction)) * 100)
        const boundary = window.scrollY + start + 56
        let left = 0
        let right = chapters.value.length
        while (left < right) {
          const middle = Math.floor((left + right) / 2)
          if (end || chapters.value[middle]!.top <= boundary) left = middle + 1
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

      const resize = new ResizeObserver(invalidate)
      resize.observe(article)
      const title = document.querySelector('.page-heading')
      if (title) resize.observe(title)
      const changes = new MutationObserver(invalidate)
      changes.observe(article, { childList: true, subtree: true, attributeFilter: ['hidden', 'inert'] })
      document.fonts.addEventListener('loadingdone', invalidate)
      window.addEventListener('scroll', schedule, { passive: true })
      window.addEventListener('resize', invalidate)
      update()
      onCleanup(() => {
        resize.disconnect()
        changes.disconnect()
        cancelAnimationFrame(frame)
        document.fonts.removeEventListener('loadingdone', invalidate)
        window.removeEventListener('scroll', schedule)
        window.removeEventListener('resize', invalidate)
      })
    }, { immediate: true, flush: 'post' })
  })

  return { chapters, active, percent }
}
