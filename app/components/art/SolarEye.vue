<script setup lang="ts">
import { createSolarPainter, sampleSolarBlink, solarGaze } from '~/art/solarEye'

const canvas = ref<HTMLCanvasElement>()
let dispose: (() => void) | undefined

onMounted(() => {
  const element = canvas.value
  const context = element?.getContext('2d')
  if (!element || !context) return

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  const root = document.documentElement
  let painter: ReturnType<typeof createSolarPainter> | undefined
  let visible = false
  let frame = 0
  let last = 0
  let time = 0
  let width = 0
  let height = 0
  const active = () => visible && !document.hidden && !root.classList.contains('no-art')
  const paint = (sample: number) => {
    painter ??= createSolarPainter()
    context.clearRect(0, 0, width, height)
    painter(context, width, height, sample)
  }
  const tick = (now: number) => {
    frame = 0
    if (!active() || reduced.matches) return
    if (now - last > 40 || solarGaze(time).active) {
      const previous = time
      if (last) time += Math.min(0.08, (now - last) / 1000)
      last = now
      paint(sampleSolarBlink(previous, time))
    }
    frame = requestAnimationFrame(tick)
  }
  const update = () => {
    cancelAnimationFrame(frame)
    frame = last = 0
    if (!active()) return
    width = element.clientWidth
    height = element.clientHeight
    if (!width || !height) return
    const scale = Math.min(2, window.devicePixelRatio || 1)
    const w = Math.round(width * scale)
    const h = Math.round(height * scale)
    if (element.width !== w) element.width = w
    if (element.height !== h) element.height = h
    context.setTransform(scale, 0, 0, scale, 0, 0)
    if (reduced.matches) time = 0
    paint(time)
    if (!reduced.matches) frame = requestAnimationFrame(tick)
  }
  const resize = new ResizeObserver(update)
  const visibility = new IntersectionObserver(([entry]) => {
    visible = !!entry?.isIntersecting
    update()
  })
  const decoration = new MutationObserver(update)
  resize.observe(element)
  visibility.observe(element)
  decoration.observe(root, { attributes: true, attributeFilter: ['class'] })
  reduced.addEventListener('change', update)
  document.addEventListener('visibilitychange', update)
  dispose = () => {
    visible = false
    cancelAnimationFrame(frame)
    resize.disconnect()
    visibility.disconnect()
    decoration.disconnect()
    reduced.removeEventListener('change', update)
    document.removeEventListener('visibilitychange', update)
    painter = undefined
  }
})
onBeforeUnmount(() => dispose?.())
</script>

<template>
  <div class="solar-eye" aria-hidden="true">
    <canvas ref="canvas" />
  </div>
</template>

<style scoped>
.solar-eye {
  pointer-events: none;
}
canvas {
  display: block;
  width: 100%;
  height: 100%;
}
:global(html.no-art .solar-eye) {
  display: none;
}
</style>
