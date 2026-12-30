<script setup lang="ts">
import { createFeedPrint, drawFeedSeam } from '~/art/feedPrint'

const layer = ref<HTMLElement>()
const left = ref<HTMLCanvasElement>()
const right = ref<HTMLCanvasElement>()
const seams = ref<HTMLElement>()
let dispose: (() => void) | undefined

onMounted(() => {
  const main = layer.value?.closest('.main-content')
  const content = main?.querySelector<HTMLElement>('.page-content')
  const feed = content?.querySelector<HTMLElement>('.page-blog')
  const port = left.value
  const starboard = right.value
  const holder = seams.value
  if (!main || !content || !feed || !port || !starboard || !holder) return

  const root = document.documentElement
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const wing = createFeedPrint()
  const visible = new Set<Element>()
  const strips: HTMLCanvasElement[] = []
  const clamp = (x: number) => Math.max(0, Math.min(1, x))
  let width = 0
  let height = 0
  let frame = 0
  let previous = 0
  let lastDraw = 0
  let elapsed = 0
  let lastY = scrollY
  let progress = lastY
  let energy = 0
  let dirty = true
  const enabled = () => !root.classList.contains('no-art') && !document.hidden

  function drawSeparators(y: number) {
    let used = 0
    const bounds = Array.from(visible, article => article.getBoundingClientRect())
    for (const rect of bounds) {
      if (rect.bottom < -25 || rect.bottom > height + 25 || !rect.width) continue
      let strip = strips[used]
      if (!strip) {
        strip = document.createElement('canvas')
        holder!.append(strip)
        strips.push(strip)
      }
      used++
      strip.hidden = false
      strip.style.width = rect.width + 'px'
      strip.style.transform = `translate3d(${rect.left}px, ${rect.bottom - 12}px, 0)`
      const near = reduced.matches ? 0.5 : clamp(1 - (rect.bottom + y - progress) / height)
      drawFeedSeam(strip, rect.width, energy, near)
    }
    for (let i = used; i < strips.length; i++) strips[i]!.hidden = true
  }

  function update(now: number) {
    frame = 0
    if (!enabled() || !height) return
    const y = scrollY
    const dt = previous ? Math.min(60, now - previous) : 16
    const speed = clamp(Math.abs(y - lastY) / Math.max(1, dt) * 0.7)
    previous = now
    lastY = y
    energy = reduced.matches ? 0 : Math.max(speed, energy * Math.exp(-dt / 145))
    progress += (y - progress) * (1 - Math.exp(-dt / 152))
    if (reduced.matches || Math.abs(progress - y) < 0.35) progress = y
    const moving = progress !== y || energy > 0.015
    if (dirty || moving) drawSeparators(y)
    if (width && (dirty && !lastDraw || !reduced.matches && now - lastDraw >= (energy > 0.025 ? 15 : 41))) {
      if (lastDraw) elapsed += Math.min(80, now - lastDraw) / 1000
      lastDraw = now
      const phase = reduced.matches ? 0 : progress / Math.max(485, height * 0.55) * 1.32
      const q = reduced.matches ? 0 : clamp((progress - 45) / 175)
      const entry = q * q * (3 - 2 * q)
      wing(port!, width, height, 0, phase, elapsed, entry)
      wing(starboard!, width, height, 1, phase, elapsed, entry)
    }
    dirty = false
    if (moving || (width && !reduced.matches)) frame = requestAnimationFrame(update)
  }

  function schedule() {
    dirty = true
    if (!frame && enabled()) frame = requestAnimationFrame(update)
  }
  const measure = () => {
    cancelAnimationFrame(frame)
    frame = previous = lastDraw = 0
    if (!enabled()) return
    height = innerHeight
    const rect = content.getBoundingClientRect()
    const gutter = Math.floor(rect.left) - 23
    width = root.clientWidth >= 1024 && gutter > 30 ? gutter : 0
    for (const edge of [port, starboard]) {
      edge.hidden = !width
      edge.style.width = width + 'px'
    }
    if (reduced.matches) elapsed = 0
    schedule()
  }
  const intersection = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) visible.add(entry.target)
      else visible.delete(entry.target)
    }
    schedule()
  }, { rootMargin: '35px 0px' })
  const observeRows = () => {
    intersection.disconnect()
    visible.clear()
    for (const row of feed.querySelectorAll('.blog-item')) intersection.observe(row)
    schedule()
  }
  const resize = new ResizeObserver(measure)
  const rows = new MutationObserver(observeRows)
  const style = new MutationObserver(measure)
  resize.observe(main)
  resize.observe(content)
  resize.observe(feed)
  rows.observe(feed, { childList: true, subtree: true })
  style.observe(root, { attributes: true, attributeFilter: ['class'] })
  window.addEventListener('resize', measure)
  window.addEventListener('scroll', schedule, { passive: true })
  reduced.addEventListener('change', measure)
  document.addEventListener('visibilitychange', measure)
  observeRows()
  measure()
  dispose = () => {
    cancelAnimationFrame(frame)
    intersection.disconnect()
    resize.disconnect()
    rows.disconnect()
    style.disconnect()
    window.removeEventListener('resize', measure)
    window.removeEventListener('scroll', schedule)
    reduced.removeEventListener('change', measure)
    document.removeEventListener('visibilitychange', measure)
  }
})

onBeforeUnmount(() => dispose?.())
</script>

<template>
  <div ref="layer" class="feed-print" aria-hidden="true">
    <canvas ref="left" class="edge port" hidden />
    <canvas ref="right" class="edge starboard" hidden />
    <div ref="seams" class="seams" />
  </div>
</template>

<style scoped lang="scss">
@use '~/styles/variables' as *;

.feed-print {
  position: fixed;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
  user-select: none;
  z-index: 2;
}
.edge {
  position: absolute;
  top: 0;
  height: 100dvh;
  mask-image: linear-gradient(180deg, transparent 0, black min(24%, 265px), black 91%, #0009);
}
.port { left: 0; }
.starboard { right: 0; }
.seams :deep(canvas) {
  position: absolute;
  left: 0;
  top: 0;
  height: 24px;
}
:global(html.no-art .feed-print) { display: none; }
@media (max-width: #{$breakpoint-tablet - 1px}) {
  .edge { display: none; }
}
</style>
