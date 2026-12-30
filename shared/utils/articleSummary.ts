function inlineText(node: unknown): string {
  if (typeof node === 'string') return node
  if (!Array.isArray(node)) return ''
  const [tag, , ...children] = node
  if (tag === 'br') return ' '
  if (tag === 'script' || tag === 'style' || tag === 'pre') return ''
  return children.map(inlineText).join('')
}

function firstParagraph(tree: unknown): string {
  if (!tree || typeof tree !== 'object' || !('value' in tree) || !Array.isArray(tree.value)) return ''
  for (const node of tree.value) {
    if (!Array.isArray(node) || node[0] !== 'p') continue
    const text = inlineText(node).replace(/\s+/g, ' ').trim()
    if (!text) continue
    const chars = Array.from(text)
    return chars.length > 160 ? chars.slice(0, 159).join('').trimEnd() + '…' : text
  }
  return ''
}

export function articleSummary(article: {
  description?: string | null
  title?: string | null
  meta?: unknown
  body?: unknown
}): string {
  const description = article.description?.trim()
  if (description) return description
  const { meta } = article
  const excerpt = meta && typeof meta === 'object' && 'excerpt' in meta ? meta.excerpt : undefined
  return firstParagraph(excerpt) || firstParagraph(article.body) || article.title?.trim() || ''
}
