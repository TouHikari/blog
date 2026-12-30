<script setup lang="ts">
type Section = 'archive' | 'category' | 'tags' | 'about' | 'article'
type Paint = (context: CanvasRenderingContext2D, width: number, height: number, elapsed: number) => void

const props = defineProps<{ kind: Section }>()
const route = useRoute()
const canvas = ref<HTMLCanvasElement>()

async function loadPrint(kind: Section, path: string): Promise<Paint> {
  if (kind === 'article') {
    const { drawArticle } = await import('~/art/sectionArticle.js')
    const seed = Array.from(path).reduce((v, char) => (v * 31 + char.codePointAt(0)!) % 1009, 7) / 1009
    return (ctx, width, height, elapsed) => drawArticle(ctx, width, height, elapsed, seed)
  }
  const { drawSection } = await import('~/art/sectionIndex.js')
  return (ctx, width, height, elapsed) => drawSection(ctx, width, height, elapsed, kind)
}

watch([canvas, () => props.kind, () => route.path], ([node, kind, path], _, cleanup) => {
  if (!node) return
  const ctx = node.getContext('2d')
  if (!ctx) return

  const root = document.documentElement
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  const interval = kind === 'article' ? 40 : 45
  let disposed = false
  let visible = false
  let pending = false
  let painter: Paint | undefined
  let width = 0
  let height = 0
  let scale = 1
  let elapsed = 0
  let last = 0
  let frame = 0

  const enabled = () => !disposed && visible && !document.hidden && !root.classList.contains('no-art')

  function paint() {
    if (!painter || !ctx) return
    ctx.setTransform(scale, 0, 0, scale, 0, 0)
    ctx.clearRect(0, 0, width, height)
    painter(ctx, width, height, elapsed)
  }

  function tick(now: number) {
    frame = 0
    if (!enabled() || reduce.matches) return
    if (now - last >= interval) {
      if (last) elapsed += Math.min(kind === 'article' ? 75 : 90, now - last) / 1000
      last = now
      paint()
    }
    frame = requestAnimationFrame(tick)
  }

  function refresh() {
    cancelAnimationFrame(frame)
    last = 0
    if (!node || !enabled()) return
    const bounds = node.getBoundingClientRect()
    width = bounds.width
    height = bounds.height
    if (!width || !height) return
    if (!painter) {
      if (!pending) {
        pending = true
        loadPrint(kind, path).then(draw => {
          if (disposed) return
          painter = draw
          refresh()
        }).catch(() => { pending = false })
      }
      return
    }
    scale = Math.min(2, window.devicePixelRatio || 1)
    if (node.width !== Math.ceil(width * scale)) node.width = Math.ceil(width * scale)
    if (node.height !== Math.ceil(height * scale)) node.height = Math.ceil(height * scale)
    if (reduce.matches) elapsed = 0
    paint()
    if (!reduce.matches) frame = requestAnimationFrame(tick)
  }

  const size = new ResizeObserver(refresh)
  const visibility = new IntersectionObserver(([entry]) => {
    visible = !!entry?.isIntersecting
    refresh()
  })
  const preference = new MutationObserver(refresh)
  size.observe(node)
  visibility.observe(node)
  preference.observe(root, { attributes: true, attributeFilter: ['class'] })
  document.addEventListener('visibilitychange', refresh)
  reduce.addEventListener('change', refresh)
  cleanup(() => {
    disposed = true
    cancelAnimationFrame(frame)
    size.disconnect()
    visibility.disconnect()
    preference.disconnect()
    document.removeEventListener('visibilitychange', refresh)
    reduce.removeEventListener('change', refresh)
    ctx.clearRect(0, 0, node.width, node.height)
  })
}, { flush: 'post' })
</script>

<template>
  <canvas ref="canvas" class="section-print" aria-hidden="true" />
</template>

<style scoped>
.section-print { pointer-events: none; }
html.no-art .section-print { display: none; }
</style>
