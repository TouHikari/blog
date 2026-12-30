import type { SearchResult } from '~/composables/useSearch'
import { searchTerm, useSearch } from '~/composables/useSearch'

interface SearchReturn {
  from: string
  query: string
  selected: string
  expanded: string
  listTop: number
  previewTop: number
}

export function useSearchDialog(announceOpen: () => void) {
  const router = useRouter()
  const route = useRoute()
  const pageError = useError()
  const { indexStatus, loadIndex, search, preview, articles, recentArticles, status, error, refresh, tags } = useSearch()
  const dialog = ref<HTMLDialogElement>()
  const trigger = ref<HTMLButtonElement>()
  const input = ref<HTMLInputElement>()
  const list = ref<HTMLElement>()
  const pane = ref<HTMLElement>()
  const opened = ref(false)
  const composing = ref(false)
  const query = ref('')
  const term = computed(() => searchTerm(query.value))
  const selected = ref('')
  const expanded = ref('')
  const ready = ref(false)
  const partial = computed(() => indexStatus.value !== 'ready')
  const listFailed = computed(() => status.value === 'error' || !!error.value)
  const listPending = computed(() => status.value === 'idle' || status.value === 'pending')
  const results = computed<SearchResult[]>(() => {
    if (!opened.value || listFailed.value) return []
    if (term.value) return search(term.value)
    return recentArticles.value.map(article => ({ article, metaMatched: false, snippet: null }))
  })
  const index = computed(() => Math.max(0, results.value.findIndex(row => row.article.path === selected.value)))
  const current = computed(() => results.value[index.value])
  const feedback = computed(() => {
    if (listPending.value) return { kind: 'loading', text: '文章列表加载中' } as const
    if (listFailed.value) return { kind: 'failure', text: '文章列表加载失败', action: '重试' } as const
    if (!articles.value?.length) return { kind: 'zero', text: '还没有公开文章' } as const
    if (indexStatus.value === 'failed') return { kind: 'failure', text: '全文索引加载失败', action: '重试' } as const
    if (partial.value) return { kind: 'loading', text: '全文索引加载中' } as const
    if (!results.value.length) return { kind: 'zero', text: '没有匹配项', action: '清空' } as const
    if (ready.value) return { kind: 'ready', text: '全文搜索可用' } as const
    return null
  })
  const summary = computed(() => {
    if (listFailed.value || listPending.value || !articles.value?.length) return ''
    if (!term.value) return '近期文章'
    const scope = partial.value ? '标题与标签' : '匹配文章'
    return scope + ' · ' + results.value.length
  })
  const suggestions = computed(() => tags.value.filter(tag => tag.name.length <= 15).slice(0, 3))
  let readyTimer: ReturnType<typeof setTimeout>
  let origin: HTMLElement | null = null
  let navigating = false
  let restore: SearchReturn | undefined
  let removeHook: (() => void) | undefined

  watch(indexStatus, value => {
    if (!opened.value || value !== 'ready') return
    ready.value = true
    readyTimer = setTimeout(() => { ready.value = false }, 2600)
  })

  function onResults() {
    if (!dialog.value?.open || !opened.value || !results.value.length) return
    if (!restore) {
      selected.value = current.value?.article.path ?? ''
      return
    }
    if (!results.value.some(row => row.article.path === restore?.selected) && partial.value) return
    if (list.value) list.value.scrollTop = restore.listTop
    if (pane.value) pane.value.scrollTop = restore.previewTop
    restore = undefined
  }
  watch(results, onResults, { flush: 'post' })

  function fit() {
    const view = window.visualViewport
    const node = dialog.value
    if (!node || !opened.value) return
    const height = view?.height ?? innerHeight
    node.style.setProperty('--view-height', height + 'px')
    node.style.setProperty('--view-top', (view?.offsetTop ?? 0) + 'px')
    node.classList.toggle('compact', height < 530)
  }

  function open(saved?: SearchReturn) {
    if (!dialog.value?.isConnected) return
    if (opened.value) return input.value?.focus({ preventScroll: true })
    const previous = document.activeElement
    origin = previous instanceof HTMLElement && previous !== document.body && !previous.closest('dialog') ? previous : null
    announceOpen()
    restore = saved
    selected.value = saved?.selected ?? ''
    expanded.value = saved?.expanded ?? ''
    query.value = saved?.query ?? ''
    opened.value = true
    void loadIndex()
    nextTick(() => {
      if (!opened.value || !dialog.value?.isConnected) return
      fit()
      dialog.value.showModal()
      input.value?.focus({ preventScroll: true })
      onResults()
    })
  }
  function close(refocus = true) {
    if (!opened.value) return
    opened.value = false
    composing.value = false
    ready.value = false
    restore = undefined
    clearTimeout(readyTimer)
    dialog.value?.close()
    const target = origin
    origin = null
    if (!refocus) return
    if (target?.isConnected && !target.closest('[hidden],[inert],[aria-hidden=true],dialog')) {
      const box = target.getBoundingClientRect()
      if (box.bottom > 0 && box.top < innerHeight && box.right > 0 && box.left < innerWidth) {
        target.focus({ preventScroll: true })
        if (document.activeElement === target) return
      }
    }
    trigger.value?.focus({ preventScroll: true })
  }
  function change(text: string) {
    restore = undefined
    selected.value = ''
    expanded.value = ''
    query.value = text
    if (list.value) list.value.scrollTop = 0
    if (pane.value) pane.value.scrollTop = 0
    input.value?.focus({ preventScroll: true })
  }
  function retry() {
    input.value?.focus({ preventScroll: true })
    if (listPending.value) return
    if (listFailed.value) return refresh()
    if (indexStatus.value === 'failed') return loadIndex()
    if (!partial.value) change('')
  }
  function select(path: string) {
    restore = undefined
    if (selected.value === path) return
    selected.value = path
    if (pane.value) pane.value.scrollTop = 0
  }
  function togglePreview(path: string) {
    select(path)
    expanded.value = expanded.value === path ? '' : path
  }
  function hover(event: PointerEvent, path: string) {
    if (event.pointerType === 'mouse' && pane.value?.clientWidth && !pane.value.contains(document.activeElement)) select(path)
  }
  function navigate(path: string, snippet?: string | null) {
    if (navigating || !opened.value) return
    const to = { path, query: snippet ? { find: term.value } : undefined }
    if (pageError.value) {
      close(false)
      return clearError({ redirect: router.resolve(to).fullPath })
    }
    const saved: SearchReturn = {
      from: router.currentRoute.value.fullPath, query: query.value, selected: path, expanded: expanded.value,
      listTop: list.value?.scrollTop ?? 0, previewTop: pane.value?.scrollTop ?? 0
    }
    // Keep Vue Router's own position, forward and back fields on the source entry.
    history.replaceState({ ...history.state, searchReturn: saved }, '')
    close(false)
    navigating = true
    return router.push({ ...to, force: true, state: { searchSnippet: snippet ?? null } })
      .finally(() => { navigating = false })
  }
  function activate(event: MouseEvent) {
    if (event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return
    const link = event.target instanceof Element ? event.target.closest('a') : null
    if (!link) return
    const row = results.value.find(item => item.article.path === link.getAttribute('href')?.split('?')[0])
    if (!row) return
    event.preventDefault()
    navigate(row.article.path, link.hasAttribute('data-snippet') ? row.snippet : null)
  }
  function onKey(event: KeyboardEvent) {
    if (event.isComposing || event.keyCode === 229 || composing.value || !current.value) return
    if (event.key === 'Enter') {
      event.preventDefault()
      if (!event.repeat) navigate(current.value.article.path)
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const count = results.value.length
      const next = results.value[(index.value + count + (event.key === 'ArrowUp' ? -1 : 1)) % count]
      if (!next) return
      select(next.article.path)
      nextTick(() => list.value?.children[index.value]?.scrollIntoView({ block: 'nearest' }))
    }
  }
  function shortcut(event: KeyboardEvent) {
    if (event.defaultPrevented || event.isComposing || event.keyCode === 229 || event.altKey) return
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault()
      open()
    }
  }
  const request = () => open()
  function resume() {
    const saved = history.state?.searchReturn as SearchReturn | undefined
    if (saved?.from !== router.currentRoute.value.fullPath || !dialog.value?.isConnected) return
    history.replaceState({ ...history.state, searchReturn: null }, '')
    open(saved)
  }
  watch(() => route.fullPath, resume, { flush: 'post' })
  onMounted(() => {
    document.addEventListener('keydown', shortcut)
    window.addEventListener('touhikari:search', request)
    window.visualViewport?.addEventListener('resize', fit)
    window.visualViewport?.addEventListener('scroll', fit)
    removeHook = router.afterEach((to, from, failure) => {
      if (failure && !navigating) return
      if (!failure) close(false)
      if (failure || to.fullPath === from.fullPath) nextTick(resume)
    })
    resume()
  })
  onBeforeUnmount(() => {
    removeHook?.()
    document.removeEventListener('keydown', shortcut)
    window.removeEventListener('touhikari:search', request)
    window.visualViewport?.removeEventListener('resize', fit)
    window.visualViewport?.removeEventListener('scroll', fit)
    close(false)
  })
  return {
    dialog, trigger, input, list, pane, opened, composing, query, term, expanded, results, current, index, partial,
    feedback, summary, suggestions, preview, open, close, retry, change, togglePreview, hover, activate, onKey
  }
}
