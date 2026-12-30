import type { Ref } from 'vue'

export function useFeedProgress(feed: Ref<HTMLElement | undefined>) {
  const path = ref('')
  onMounted(() => {
    const host = feed.value
    if (!host) return

    const heading = document.querySelector('.page-heading')
    const bar = document.querySelector('.header-container')
    let positions: { item: HTMLElement; top: number; end: number; height: number }[] = []
    let active: HTMLElement | undefined
    let offset = 0
    let dirty = true
    let frame = 0

    function measure() {
      if (!host) return
      const scroll = window.scrollY
      offset = bar?.clientHeight ?? 0
      positions = Array.from(host.querySelectorAll<HTMLElement>('.blog-item'), item => {
        const box = item.getBoundingClientRect()
        const height = item.querySelector<HTMLElement>('.blog-header')?.offsetHeight ?? 0
        return { item, top: box.top + scroll, end: box.bottom + scroll, height }
      })
      for (const { item, height } of positions) {
        item.classList.toggle('long-heading', height > Math.min(161, innerHeight * .26))
      }
      dirty = false
    }

    function paint() {
      frame = 0
      if (dirty) measure()
      const y = window.scrollY + offset
      let low = 0
      let high = positions.length
      while (low < high) {
        const i = Math.floor((low + high) / 2)
        if (positions[i]!.top <= y + 38) low = i + 1
        else high = i
      }
      const atBottom = window.scrollY > 0 && window.scrollY + innerHeight >= document.documentElement.scrollHeight - 2
      const current = positions[atBottom ? positions.length - 1 : Math.max(0, low - 1)]
      if (active !== current?.item) {
        active?.classList.remove('is-current', 'pinned')
        active = current?.item
        active?.classList.add('is-current')
        path.value = active?.dataset.path ?? ''
      }
      if (!current) return
      const { item, top, end, height } = current
      const distance = y - top - 12
      const length = Math.max(1, end - top - height - 36)
      item.classList.toggle('pinned', distance >= 0 && distance < length + height)
      item.style.setProperty('--read', Math.max(0, Math.min(100, distance / length * 100)).toFixed(1) + '%')
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(paint)
    }
    function measureNext() {
      dirty = true
      schedule()
    }

    const size = new ResizeObserver(measureNext)
    size.observe(host)
    if (heading) size.observe(heading)
    const changes = new MutationObserver(measureNext)
    changes.observe(host, { childList: true, subtree: true })
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', measureNext)
    document.fonts.addEventListener('loadingdone', measureNext)
    paint()
    onBeforeUnmount(() => {
      cancelAnimationFrame(frame)
      size.disconnect()
      changes.disconnect()
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', measureNext)
      document.fonts.removeEventListener('loadingdone', measureNext)
    })
  })
  return path
}
