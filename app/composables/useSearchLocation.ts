import { locateSearchText } from '~/utils/searchLocation'
import { normalizeRoutePath } from '~/utils/routePath'

export function useSearchLocation() {
  const router = useRouter()
  const missing = ref(false)
  let returning = false
  let stop: (() => void) | undefined
  let removeHook: (() => void) | undefined

  function prepare() {
    stop?.()
    const route = router.currentRoute.value
    const path = normalizeRoutePath(route.path)
    const query = route.query.find
    const move = !returning && !history.state?.searchReturn
    returning = false
    if (!path.startsWith('/blog/') || route.hash || typeof query !== 'string' || !query.trim()) return

    const controller = new AbortController()
    const { signal } = controller
    let active = move
    let frame = 0
    let timeout = 0
    let block: HTMLElement | undefined
    let observer: ResizeObserver | undefined
    const interrupt = () => {
      active = false
      observer?.disconnect()
    }
    for (const key of ['wheel', 'touchstart', 'keydown', 'pointerdown']) {
      window.addEventListener(key, interrupt, { passive: true, signal })
    }
    const started = performance.now()
    async function locate() {
      const root = Array.from(document.querySelectorAll<HTMLElement>('[data-article-body]'))
        .find(el => !el.dataset.articleBody || el.dataset.articleBody === path)
      if (!root?.textContent?.trim() && performance.now() - started < 5000) {
        timeout = window.setTimeout(locate, 80)
        return
      }
      const snippet = history.state?.searchSnippet
      const hit = root && locateSearchText(root, query as string, typeof snippet === 'string' ? snippet : '')
      if (!hit) {
        if (active && root) {
          window.scrollTo({ top: 0, behavior: 'instant' })
          missing.value = true
          timeout = window.setTimeout(() => { missing.value = false }, 5000)
        }
        return
      }
      block = hit.block
      if (CSS.highlights && typeof Highlight !== 'undefined') {
        CSS.highlights.set('article-match', new Highlight(hit.range))
      } else {
        block.classList.add('article-match')
      }
      if (!active) return
      const folded = hit.range.startContainer.parentElement?.closest('.prose-pre-container > pre.folded')
      if (folded) {
        folded.dispatchEvent(new CustomEvent('reader:expand'))
        await nextTick()
        if (!active || !block.isConnected) return
      }
      function place() {
        const rect = hit?.range.getClientRects()[0]
        if (active && rect) {
          window.scrollBy({ top: rect.top - Math.max(104, innerHeight * 0.36), behavior: 'instant' })
        }
      }
      hit.range.startContainer.parentElement?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'instant' })
      place()
      observer = new ResizeObserver(() => {
        cancelAnimationFrame(frame)
        frame = requestAnimationFrame(place)
      })
      observer.observe(document.body)
      timeout = window.setTimeout(interrupt, 2500)
    }
    frame = requestAnimationFrame(() => { frame = requestAnimationFrame(locate) })
    stop = () => {
      controller.abort()
      interrupt()
      cancelAnimationFrame(frame)
      clearTimeout(timeout)
      missing.value = false
      CSS.highlights?.delete('article-match')
      block?.classList.remove('article-match')
    }
  }
  const onPop = () => { returning = true }
  onMounted(() => {
    prepare()
    window.addEventListener('popstate', onPop)
    removeHook = router.afterEach((_to, _from, failure) => {
      if (failure) returning = false
      else prepare()
    })
  })
  onBeforeUnmount(() => {
    stop?.()
    removeHook?.()
    window.removeEventListener('popstate', onPop)
  })
  return missing
}
