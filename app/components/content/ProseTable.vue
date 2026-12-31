<script setup lang="ts">
import type { PropType, StyleValue } from 'vue';

const viewport = ref<HTMLElement>();
const table = ref<HTMLTableElement>();
const left = ref(false);
const right = ref(false);
let observer: ResizeObserver | undefined;

function measure() {
  const el = viewport.value;
  if (!el) return;
  const { scrollLeft, scrollWidth, clientWidth } = el;
  left.value = scrollLeft > 1;
  right.value = scrollWidth - clientWidth - scrollLeft > 1;
}

onMounted(() => {
  const el = viewport.value;
  if (!el?.closest('.reading-prose') || !table.value) return;
  el.style.setProperty('--table-rows', String(table.value.rows.length));
  // 等表格首次参与布局再读滚动范围，避免挂载时提前排版屏外内容。
  let ready = false;
  observer = new ResizeObserver(entries => {
    if (!ready) ready = entries.some(entry => entry.target === table.value);
    if (!ready) return;
    measure();
  });
  observer.observe(el);
  observer.observe(table.value);
  el.addEventListener('scroll', measure, { passive: true });
});

onBeforeUnmount(() => {
  observer?.disconnect();
  viewport.value?.removeEventListener('scroll', measure);
});

defineProps({
  class: {
    type: [String, Object, Array] as PropType<string | Record<string, unknown> | unknown[]>,
    default: null
  },
  style: {
    type: [String, Object, Array] as PropType<StyleValue>,
    default: null
  }
});
</script>

<script lang="ts">
export default {
  inheritAttrs: false
};
</script>

<template>
  <div v-if="left || right" class="table-direction" aria-hidden="true">
    {{ left ? '← ' : '' }}横向滚动{{ right ? ' →' : '' }}
  </div>
  <div
    ref="viewport" class="prose-table-scroll" :class="{ left, right }"
    role="region" :aria-label="left || right ? '表格，可横向滚动' : '表格'" tabindex="0">
    <table ref="table" :class="$props.class" :style="$props.style">
      <slot />
    </table>
  </div>
</template>

<style scoped lang="scss">
@use '@/styles/variables' as *;

.prose-table-scroll {
  position: relative;
  max-width: 100%;
  margin: 1rem 0;
  overflow-x: auto;
  box-sizing: border-box;
  border-top: 3px solid var(--mint);
  border-radius: 4px;
  scrollbar-color: var(--muted) var(--panel);
  overscroll-behavior-x: contain;
  -webkit-overflow-scrolling: touch;

  /* 横向滚动条 */
  &::-webkit-scrollbar {
    height: 6px;
  }

  &::-webkit-scrollbar-track {
    background: var(--panel);
  }

  &::-webkit-scrollbar-thumb {
    background: var(--muted);
    transition: background-color 0.15s;
  }

  &::-webkit-scrollbar-thumb:hover {
    background: var(--mint);
  }
}

.table-direction {
  margin: 1rem 0 8px;
  color: var(--mint);
  text-align: end;
  font: 13px/1.5 var(--mono);
}

.reading-prose .prose-table-scroll {
  border: 0;
  border-radius: 0;
  scrollbar-width: thin;
  scrollbar-color: var(--muted) var(--screen);

  &.left { --fade-left: transparent; }
  &.right { --fade-right: transparent; }
  &:is(.left, .right) {
    mask-image: linear-gradient(to right, var(--fade-left, currentColor), currentColor 26px,
      currentColor calc(100% - 26px), var(--fade-right, currentColor));
  }

  table {
    background: var(--panel);
    min-width: 100%;
    width: max-content;
    font: 14px/1.5 var(--mono);
  }
  :deep(:is(td, th)) {
    min-width: 0;
    max-width: min(36em, 76vw);
    overflow-wrap: anywhere;
    border: 0;
    border-bottom: 1px solid var(--rule);
  }
  :deep(:is(td, th):not([align], [style*="text-align"], :first-child)) { text-align: right; }
  :deep(:is(td, th):first-child:not([align], [style*="text-align"])) { text-align: start; }
  :deep(thead th) {
    font: 600 15px/1.5 var(--sans);
    color: var(--screen);
    background: var(--mint);
    border: 0;
  }
  :deep(tbody tr > :first-child) {
    color: var(--mint);
    font: 600 15px/1.5 var(--sans);
  }
  :deep(tbody tr:nth-child(even):not(:hover)) { background: transparent; }
}

.table-direction + .prose-table-scroll { margin-top: 0; }

@media print {
  .table-direction { display: none; }
  .reading-prose .prose-table-scroll:is(.left, .right) { mask: none; }
  .reading-prose .prose-table-scroll table { width: 100%; }
}
</style>
