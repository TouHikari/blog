import { normalizeRoutePath } from '~/utils/routePath'

type Bookmark = { fullPath: string, index: number, tag: string, offset: number }
const bookmarks = new Map<number, Bookmark>()

function readingBlocks(root: HTMLElement) {
  // 表格方向提示会随宽度增删，不能计入正文序号。
  return root.firstElementChild?.querySelectorAll(':scope > :not(.table-direction)')
}

export function readingBookmark(fullPath: string) {
  const mark = bookmarks.get(history.state?.position)
  if (mark?.fullPath !== fullPath) return
  let block: Element | undefined
  return (root: HTMLElement) => {
    if (!block || !root.contains(block)) block = readingBlocks(root)?.[mark.index]
    if (block?.tagName === mark.tag && block.getClientRects().length) {
      return window.scrollY + block.getBoundingClientRect().top - mark.offset
    }
  }
}

export function useReadingHistory(body: Ref<HTMLElement | undefined>) {
  const router = useRouter()
  let remove: (() => void) | undefined
  onMounted(() => {
    // popstate 时 history.state 已指向目标项，需提前保留来源项编号。
    let position = history.state?.position
    remove = router.afterEach((_to, from, failure) => {
      if (failure) return
      const previous = position
      position = history.state?.position
      const root = body.value
      if (!root || root.dataset.articleBody !== normalizeRoutePath(from.path) || typeof previous !== 'number') return
      bookmarks.delete(previous)
      const blocks = readingBlocks(root)
      if (!blocks?.length || window.scrollY <= 0 || previous === position) return

      // 只在离开时查找正文顶层块，避开图表和代码块内部的动态节点。
      let low = 0
      let high = blocks.length
      while (low < high) {
        const mid = Math.floor((low + high) / 2)
        if (blocks[mid]!.getBoundingClientRect().top < 0) low = mid + 1
        else high = mid
      }
      const candidates = [low, low - 1]
      let mark: Bookmark | undefined
      for (const index of candidates) {
        const block = blocks[index]
        if (!block) continue
        const { top, bottom } = block.getBoundingClientRect()
        if (bottom <= 0 || top >= innerHeight || (mark && Math.abs(mark.offset) <= Math.abs(top))) continue
        mark = { fullPath: from.fullPath, index, tag: block.tagName, offset: top }
      }
      if (!mark) return
      if (bookmarks.size >= 50) bookmarks.delete(bookmarks.keys().next().value!)
      bookmarks.set(previous, mark)
    })
  })
  onBeforeUnmount(() => remove?.())
}
