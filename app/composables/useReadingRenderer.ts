import { ContentRenderer } from '#components'
import '~/styles/_reader.scss'

const MathContent = defineAsyncComponent(() => import('~/components/blog/MathContent.vue'))

function hasFormula(node: unknown): boolean {
  if (!Array.isArray(node)) return false
  if (node[0] === 'span' && node[1]?.className?.includes('katex')) return true
  return node.some(hasFormula)
}

export function useReadingRenderer(nodes: () => unknown) {
  provide('articleNotes', true)
  return computed(() => hasFormula(nodes()) ? MathContent : ContentRenderer)
}
