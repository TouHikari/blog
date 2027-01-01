<script setup lang="ts">
import { labWorks } from '~/utils/labWorks'

const props = defineProps<{ reduced: boolean }>()
const gallery = ref<HTMLElement>()
const mounted = ref(false)
const expanded = reactive(new Set<string>())
type Entry = {
  id: string
  article: HTMLElement
  button: HTMLButtonElement
  panel: HTMLElement
  animation?: Animation
  scroll?: { from: number; to: number }
}
const entries = new Map<string, Entry>()
let observer: ResizeObserver | undefined

function dismiss(entry: Entry) {
  entry.animation?.cancel()
  entry.animation = undefined
  entry.scroll = undefined
  entry.panel.hidden = true
  expanded.delete(entry.id)
}

function place() {
  const grid = gallery.value
  if (!grid) return
  const columns = getComputedStyle(grid).gridTemplateColumns.split(' ').length
  const left = grid.getBoundingClientRect().left
  let row = 0
  let column = 0
  // 只改变网格顺序，移动画布节点会中断焦点和指针捕获。
  for (const { article, panel } of entries.values()) {
    const wide = article.classList.contains('glow')
    if (wide && column) row++
    article.style.order = String(row * 2)
    panel.style.order = String(row * 2 + 1)
    column = wide ? columns : column + 1
    if (column >= columns) {
      row++
      column = 0
    }
  }
  const rows = new Set<string>()
  for (const id of [...expanded].reverse()) {
    const entry = entries.get(id)
    if (!entry) continue
    const order = entry.panel.style.order
    if (rows.has(order)) dismiss(entry)
    rows.add(order)
  }
  const markers = [...entries.values()].map(({ panel, article }) => ({
    panel, marker: article.getBoundingClientRect().right - left
  }))
  for (const { panel, marker } of markers) {
    panel.style.setProperty('--marker', `${marker}px`)
  }
}

function toggle(id: string) {
  const entry = entries.get(id)
  if (!entry) return
  const { panel, button } = entry
  const open = !expanded.has(id)
  const initialScroll = window.scrollY
  let height = panel.getBoundingClientRect().height
  const opacity = panel.hidden ? 0 : Number(getComputedStyle(panel).opacity)
  entry.animation?.cancel()
  if (open) {
    for (const other of entries.values()) {
      if (other === entry || other.panel.hidden || other.panel.style.order !== panel.style.order) continue
      height = other.panel.getBoundingClientRect().height
      entry.scroll = other.scroll
      dismiss(other)
    }
    expanded.add(id)
    panel.hidden = false
  } else {
    expanded.delete(id)
  }
  const finish = () => {
    entry.animation = undefined
    panel.hidden = !open
    const behavior = props.reduced ? 'instant' : 'smooth'
    if (!open) {
      if (entry.scroll && Math.abs(window.scrollY - entry.scroll.to) < 4) {
        window.scrollTo({ top: entry.scroll.from, behavior })
      }
      entry.scroll = undefined
      return
    }
    if (Math.abs(window.scrollY - initialScroll) > 4) return
    const header = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)
    const distance = panel.getBoundingClientRect().bottom + 18 - window.innerHeight
    const limit = button.getBoundingClientRect().top - header - 3
    const delta = Math.min(distance, limit)
    if (delta > 4) {
      const to = Math.min(window.scrollY + delta, document.documentElement.scrollHeight - window.innerHeight)
      entry.scroll = { from: entry.scroll?.from ?? initialScroll, to }
      window.scrollTo({ top: to, behavior })
    }
  }
  if (props.reduced || !panel.animate) return finish()
  const animation = panel.animate([
    { height: `${height}px`, opacity },
    { height: open ? `${panel.getBoundingClientRect().height}px` : '0px', opacity: open ? 1 : 0 }
  ], { duration: open ? 235 : 185, easing: 'cubic-bezier(.2,.7,.35,1)' })
  entry.animation = animation
  animation.onfinish = () => {
    if (entry.animation === animation) finish()
  }
}

function closeNote() {
  const local = document.activeElement?.closest<HTMLElement>('.work')?.dataset.id
  const id = local && expanded.has(local) ? local : [...expanded].at(-1)
  if (!id) return false
  toggle(id)
  return true
}

function jump(id: string) {
  const article = entries.get(id)?.article
  article?.querySelector<HTMLElement>('.surface')?.focus({ preventScroll: true })
  article?.scrollIntoView({ behavior: props.reduced ? 'instant' : 'smooth', block: 'center' })
}

defineExpose({ closeNote, jump })

watch(() => props.reduced, (reduced) => {
  if (reduced) for (const entry of entries.values()) entry.animation?.finish()
})

onMounted(async () => {
  mounted.value = true
  await nextTick()
  const root = gallery.value
  if (!root) return
  for (const { id } of labWorks) {
    const article = root.querySelector<HTMLElement>(`#piece-${id}`)
    const button = article?.querySelector<HTMLButtonElement>('.note-toggle')
    const panel = root.querySelector<HTMLElement>(`#details-${id}`)
    if (article && button && panel) entries.set(id, { id, article, button, panel })
  }
  place()
  // 断点切换时版心留白可能晚于窗口 resize 更新，按卡片最终尺寸定位标记。
  observer = new ResizeObserver(place)
  for (const { article } of entries.values()) observer.observe(article)
})

onBeforeUnmount(() => {
  observer?.disconnect()
  for (const entry of entries.values()) entry.animation?.cancel()
  entries.clear()
})
</script>

<template>
  <div ref="gallery" class="gallery">
    <template v-for="(work, index) in labWorks" :key="work.id">
      <LabWorkCard :work="work" :index="index" :reduced="reduced" :expanded="expanded.has(work.id)" @toggle="toggle" />
      <LabNote v-if="mounted" :work="work" :index="index" :reduced="reduced" />
    </template>
  </div>
</template>

<style scoped lang="scss">
.gallery {
  position: relative;
  display: grid;
  align-items: start;
  isolation: isolate;
  overflow-anchor: none;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: clamp(10px, 1.6vh, 27px) 26px;
}
.gallery :deep(.glow:not(.painted) + .notebox .roam-tip) { display: none; }
@media (max-width: 1023px) {
  .gallery { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 20px; }
}
@media (max-width: 767px) {
  .gallery { gap: 14px; }
}
@media (max-width: 365px) {
  .gallery { grid-template-columns: 100%; gap: 16px; }
}
</style>
