<script setup lang="ts">
const props = defineProps<{ svg: string; title: string }>()
const dialog = ref<HTMLDialogElement>()
const trigger = ref<HTMLButtonElement>()
const stage = ref<HTMLElement>()
const scale = ref(1)
const maxScale = ref(6)
const x = ref(0)
const y = ref(0)
const open = ref(false)
let drag: { pointer: number; x: number; y: number } | undefined

function zoom(delta: number) {
  const next = Math.max(1, Math.min(maxScale.value, scale.value + delta))
  x.value *= next / scale.value
  y.value *= next / scale.value
  scale.value = next
  if (next === 1) x.value = y.value = 0
}
function reset() {
  zoom(-maxScale.value)
  drag = undefined
}
function show() {
  reset()
  const button = trigger.value
  if (!button || !stage.value) return
  const box = button.querySelector<SVGSVGElement>('.drawing svg')?.viewBox.baseVal
  button.style.height = button.offsetHeight + 'px'
  dialog.value?.showModal()
  open.value = true
  if (!box?.width || !box.height || !button.closest('.reading-prose')) return

  const { clientWidth: width, clientHeight: height } = stage.value
  const fit = Math.min(width / box.width, height / box.height)
  if (!fit) return
  // 以 SVG 自身字号为基准，长图从顶端、宽图从左端开始阅读。
  scale.value = Math.max(1, Math.ceil(4 / fit) / 4)
  maxScale.value = Math.max(6, scale.value * 2)
  x.value = Math.max(0, (box.width * fit * scale.value - width) / 2)
  y.value = Math.max(0, (box.height * fit * scale.value - height) / 2)
}
async function restore() {
  open.value = false
  reset()
  await nextTick()
  trigger.value?.style.removeProperty('height')
  trigger.value?.focus({ preventScroll: true })
}
function grab(event: PointerEvent) {
  if (event.button !== 0 || !event.isPrimary) return
  stage.value?.setPointerCapture(event.pointerId)
  drag = { pointer: event.pointerId, x: event.clientX - x.value, y: event.clientY - y.value }
}
function pan(event: PointerEvent) {
  if (event.pointerId !== drag?.pointer) return
  x.value = event.clientX - drag.x
  y.value = event.clientY - drag.y
}
function key(event: KeyboardEvent) {
  if (event.ctrlKey || event.metaKey || event.altKey) return
  switch (event.key) {
    case '+': case '=': zoom(.5); break
    case '-': zoom(-.5); break
    case '0': reset(); break
    case 'ArrowUp': y.value -= 32; break
    case 'ArrowDown': y.value += 32; break
    case 'ArrowLeft': x.value -= 32; break
    case 'ArrowRight': x.value += 32; break
    default: return
  }
  event.preventDefault()
}
onBeforeUnmount(() => dialog.value?.close())
</script>

<template>
  <button
    ref="trigger" type="button" class="thumbnail" :aria-label="'放大图表 ' + props.title"
    aria-haspopup="dialog" @click="show">
    <span class="zoom-hint" aria-hidden="true">
      <span class="diagram-label">{{ props.title }}</span>
      <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
        <circle cx="8" cy="8" r="6" />
        <path d="M8 5.5v5M5.5 8h5M13 13l5 5" />
      </svg>
      放大
    </span>
    <Teleport :to="stage || 'body'" :disabled="!open">
      <span
        class="drawing" :class="{ enlarged: open }"
        :style="open ? { transform: 'translate(' + x + 'px,' + y + 'px) scale(' + scale + ')' } : undefined"
        v-html="props.svg" />
    </Teleport>
  </button>
  <dialog ref="dialog" class="reader-diagram" aria-label="图表放大视图" @close="restore" @keydown="key" @click.self="dialog?.close()">
    <div class="controls">
      <span>{{ props.title }}</span>
      <button type="button" aria-label="缩小" :disabled="scale <= 1" @click="zoom(-.5)">−</button>
      <button type="button" title="还原" :aria-label="'还原缩放，当前 ' + scale * 100 + '%'" @click="reset">{{ scale * 100 }}%</button>
      <button type="button" aria-label="放大" :disabled="scale >= maxScale" @click="zoom(.5)">+</button>
      <button type="button" autofocus @click="dialog?.close()">关闭</button>
    </div>
    <div
      ref="stage" class="stage" tabindex="0" aria-label="方向键移动，加减号缩放，0 还原"
      @pointerdown="grab" @pointermove="pan" @lostpointercapture="drag = undefined"
      @wheel.prevent="zoom(-Math.sign($event.deltaY) * .25)" />
  </dialog>
</template>

<style scoped lang="scss">
.thumbnail {
  display: block;
  width: 100%;
  background: transparent;
  border: 0;
  padding: 0;
  cursor: zoom-in;

  .zoom-hint {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 5px;
    width: fit-content;
    margin: 0 0 8px auto;
    padding: 4px 8px;
    font: 500 13px/1.4 var(--sans);
    color: var(--mint);
    border: 1px solid var(--line);
    border-radius: 4px;
  }

  &:is(:hover, :focus-visible) .zoom-hint {
    background: var(--mint);
    color: var(--screen);
  }
}

.diagram-label { display: none; }

.reading-prose .thumbnail {
  .zoom-hint {
    width: auto;
    margin: 0;
    border: 0;
    padding: 0 12px 0 0;
    white-space: nowrap;
    font: 600 15px/1.5 var(--sans);
    color: var(--mint);
    background: transparent;
    svg { flex: none; }
  }
  &:is(:hover, :focus-visible) .zoom-hint { color: var(--paper); }
  .diagram-label {
    display: block;
    margin-right: auto;
    padding: 6px 23px 6px 10px;
    background: var(--mint);
    color: var(--screen);
    font-weight: 800;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    html:not(.no-art) & { clip-path: polygon(0 0, 100% 0, calc(100% - 13px) 100%, 0 100%); }
  }
  .drawing {
    padding-block: 16px;
    html:not(.no-art) & {
      background: radial-gradient(circle, color-mix(in srgb, var(--muted) 21%, transparent) 1px, transparent 1.2px) 0 0 / 7px 7px;
    }
    :deep(svg) { max-width: min(100%, 552px) !important; }
  }
}

.drawing {
  display: block;
  pointer-events: none;

  :deep(svg) {
    display: block;
    margin: auto;
    max-width: 100%;
    height: auto;
  }
  &.enlarged {
    width: 100%;
    height: 100%;
    :deep(svg) {
      width: 100%;
      height: 100%;
      max-width: none !important;
    }
  }
}

dialog {
  width: min(96vw, 1440px);
  max-width: 96vw;
  height: 92dvh;
  max-height: 96dvh;
  padding: 0;
  margin: auto;
  overflow: hidden;
  background: var(--screen);
  color: var(--ink);
  border: 1px solid var(--rule);
  &::backdrop { background: color-mix(in srgb, var(--screen) 86%, transparent); }
  &[open] { display: grid; grid-template-columns: minmax(0, 1fr); grid-template-rows: auto minmax(0, 1fr); }
}

.controls {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 4px;
  background: var(--panel);
  border-bottom: 1px solid var(--rule);
  font: 14px var(--mono);
  text-align: start;

  span {
    flex: 1;
    min-width: 0;
    padding-left: 8px;
    border-left: 3px solid var(--mint);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  button {
    min-width: 44px;
    min-height: 44px;
    white-space: nowrap;
    cursor: pointer;
    font: inherit;
    color: var(--mint);
    border: 0;
    background: transparent;
    &:disabled { opacity: .45; cursor: default; }
    &:enabled:hover { color: var(--screen); background: var(--mint); }
  }
}

.stage {
  overflow: hidden;
  touch-action: none;
  cursor: grab;
  user-select: none;
  &:active { cursor: grabbing; }
}
</style>
