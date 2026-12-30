import { searchTerm } from '~/composables/useSearch'

function textRange(block: HTMLElement, term: string, context: string) {
  const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT)
  const nodes: { offset: number, node: Node }[] = []
  let text = ''
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const parent = node.parentElement
    if (!parent || parent.closest('button, [aria-hidden=true], [hidden], script, style')) continue
    nodes.push({ offset: text.length, node })
    text += node.textContent
  }

  // Preserve the DOM offsets across inline markup and whitespace collapsed by the indexer.
  const compact = text.replace(/\s+/g, ' ')
  const lower = compact.toLowerCase()
  const start = lower.indexOf(term)
  if (start < 0) return
  const gaps = Array.from(text.matchAll(/\s+/g))
  function endpoint(index: number) {
    for (const gap of gaps) {
      if (gap.index >= index) break
      index += gap[0].length - 1
    }
    const part = nodes.findLast(n => n.offset <= index)
    if (part && index - part.offset <= (part.node.textContent?.length ?? 0))
      return { node: part.node, offset: index - part.offset }
  }

  for (let i = start; i >= 0; i = lower.indexOf(term, i + term.length)) {
    const from = endpoint(i)
    const to = endpoint(i + term.length)
    if (!from || !to) continue
    const range = new Range()
    range.setStart(from.node, from.offset)
    range.setEnd(to.node, to.offset)
    if (searchTerm(range.toString()).toLowerCase() !== term || !range.getBoundingClientRect().height) continue
    const nearby = lower.slice(Math.max(0, i - 18), i + term.length + 18).trim()
    return { block, range, preferred: !context || context.includes(nearby) }
  }
}

export function locateSearchText(root: HTMLElement, query: string, snippet: string) {
  const term = searchTerm(query).toLowerCase()
  if (!term) return
  const context = searchTerm(snippet).toLowerCase()
  let first: ReturnType<typeof textRange>
  for (const block of root.querySelectorAll<HTMLElement>('p, h1, h2, h3, h4, h5, h6, li, td, th, pre, dt, dd, figcaption, summary')) {
    if (!block.getClientRects().length) continue
    const hit = textRange(block, term, context)
    if (hit?.preferred) return hit
    first ??= hit
  }
  return first
}
