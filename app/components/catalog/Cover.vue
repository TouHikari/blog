<script setup lang="ts">
const props = defineProps<{ index: number }>()
const canvas = ref<HTMLCanvasElement>()
let observer: IntersectionObserver | undefined

function draw(element: HTMLCanvasElement) {
  const ctx = element.getContext('2d')
  if (!ctx) return

  const styles = getComputedStyle(element)
  const palette = ['--mint', '--hot', '--paper', '--cover-shadow'].map(name => styles.getPropertyValue(name).trim())
  const ink = styles.getPropertyValue('--screen').trim()
  const index = props.index % 4
  const line = palette[index]!
  const other = palette[(index + 1) % 4]!
  const tile = document.createElement('canvas')
  tile.width = tile.height = 8
  const pen = tile.getContext('2d')
  if (pen) {
    pen.fillStyle = ink
    for (const at of [2, 6]) {
      pen.beginPath()
      pen.arc(at, at, 2, 0, Math.PI * 2)
      pen.fill()
    }
  }
  const path = new Path2D()
  switch (index) {
    case 0: path.rect(-50, -124, 97, 238); break
    case 1: path.ellipse(0, 0, 99, 64, 0, 0, Math.PI * 2); break
    case 2:
      path.moveTo(-67, 90)
      path.lineTo(0, -96)
      path.lineTo(67, 90)
      path.closePath()
      break
    default: path.roundRect(-76, -73, 150, 144, 39)
  }
  ctx.resetTransform()
  ctx.clearRect(0, 0, element.width, element.height)
  ctx.translate(275, 97)
  ctx.rotate([-.35, .57, -.36, -.84][index]!)
  for (let i = 0; i < 38; i++) {
    ctx.save()
    ctx.translate((i - 18) * 6, 32 * Math.sin(i * .11 + props.index))
    ctx.rotate(i * .032)
    ctx.fillStyle = i === 37 ? other : ink
    ctx.fill(path)
    if (i === 37) {
      ctx.fillStyle = ctx.createPattern(tile, 'repeat') ?? ink
      ctx.fill(path)
    }
    ctx.strokeStyle = i > 21 ? line : other
    ctx.lineWidth = 2
    ctx.stroke(path)
    ctx.restore()
  }
  ctx.fillStyle = line
  ctx.fillRect(-190, -23, 280, 18)
}

onMounted(() => {
  if (!canvas.value) return
  observer = new IntersectionObserver(entries => {
    if (entries.some(entry => entry.isIntersecting) && canvas.value) {
      draw(canvas.value)
      observer?.disconnect()
    }
  })
  observer.observe(canvas.value)
})
onUnmounted(() => observer?.disconnect())
</script>

<template>
  <div class="cover" aria-hidden="true">
    <canvas :key="index" ref="canvas" width="480" height="192" />
  </div>
</template>

<style scoped lang="scss">
.cover {
  --cover-shadow: color-mix(in srgb, var(--hot) 74%, var(--screen));
  position: relative;
  overflow: hidden;
  height: 86px;
  border-bottom: 1px solid var(--line);
  background: var(--screen);

  &::before {
    content: '';
    position: absolute;
    inset: 0;
    background: radial-gradient(var(--ink) 1px, transparent 1.3px) left/6px 6px;
    mask-image: linear-gradient(100deg, #0006, transparent 65%);
  }

  canvas { position: absolute; height: 100%; width: auto; right: 0; }
}

html.no-art .cover { display: none; }
</style>
