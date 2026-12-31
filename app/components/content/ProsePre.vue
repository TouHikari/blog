<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId } from 'vue';
import type { PropType, StyleValue } from 'vue';
import Mermaid from './Mermaid.vue';
import { useReadTransition } from '~/composables/useReadTransition';

const props = defineProps({
  code: {
    type: String,
    default: ''
  },
  language: {
    type: String,
    default: null
  },
  filename: {
    type: String,
    default: null
  },
  highlights: {
    type: Array as PropType<number[]>,
    default: () => []
  },
  meta: {
    type: String,
    default: null
  },
  class: {
    type: [String, Object, Array] as PropType<string | Record<string, unknown> | unknown[]>,
    default: null
  },
  style: {
    type: [String, Object, Array] as PropType<StyleValue>,
    default: null
  }
});

const showLineNumbers = computed(() => {
  const language = props.language || '';
  const filename = props.filename || '';
  const classes = props.class || '';

  if (language === 'diff' || /\blanguage-diff\b/.test(String(classes))) {
    return false;
  }

  const hasNoLines =
    /\bno-lines\b/.test(props.meta || '') ||
    /\b(?:no-lines)\b/.test(filename) ||
    /\b(?:no-lines)\b/.test(String(classes));

  return !hasNoLines;
});

/* mermaid 代码块交由 Mermaid 组件渲染为图表 */
const isMermaid = computed(
  () =>
    (props.language === 'mermaid' || /\blanguage-mermaid\b/.test(String(props.class || ''))) &&
    Boolean(props.code?.trim())
);

const pre = ref<HTMLPreElement>();
const codeId = useId();
const codeBlock = computed(() => pre.value?.querySelector('code') ?? pre.value);
const transition = useReadTransition(codeBlock);
const expanded = ref(false);
const fallback = ref('');
const source = computed(() => props.code || fallback.value);
const renderedCount = ref(0);
const count = computed(() => {
  if (renderedCount.value) return renderedCount.value;
  const text = source.value;
  if (!/\bhas-(?:highlighted|focused|diff)\b/.test(String(props.class))) {
    let total = 1;
    for (let i = text.indexOf('\n'); i !== -1 && i < text.length - 1; i = text.indexOf('\n', i + 1)) {
      total++;
    }
    return total;
  }
  // Shiki 会移除独占一行的指令，服务端先扣除它们，挂载后以真实行数为准。
  const lines = text.replace(/\r?\n$/, '').split(/\r?\n/);
  return lines.filter(line => !/^\s*\/\/\s*\[!code (?:highlight|focus|warning|error|\+\+|--)(?::\d+)?\]\s*$/.test(line)).length;
});
const long = computed(() => count.value > 24);
const folded = computed(() => long.value && !expanded.value);
const manual = ref(false);
const copyLabel = ref('复制');
let timer: ReturnType<typeof setTimeout> | undefined;

onMounted(() => {
  if (!pre.value) return;
  const lines = pre.value.querySelectorAll('code > .line');
  renderedCount.value = lines.length;
  if (!props.code) {
    fallback.value = lines.length
      ? Array.from(lines, line => line.textContent?.replace(/\r?\n$/, '')).join('\n')
      : pre.value.textContent || '';
  }
});
onBeforeUnmount(() => clearTimeout(timer));

function toggle() {
  manual.value = false;
  transition(() => {
    expanded.value = !expanded.value;
    if (!expanded.value && pre.value) pre.value.scrollTop = 0;
  });
}

async function copy() {
  try {
    await navigator.clipboard.writeText(source.value);
    copyLabel.value = '已复制';
  } catch {
    expanded.value = true;
    manual.value = true;
    await nextTick();
    if (!pre.value) return;
    pre.value.focus({ preventScroll: true });
    const range = document.createRange();
    const raw = pre.value.querySelector('code');
    if (!raw) return;
    // 末尾的零宽占位使浏览器保留最后一个换行，选区仅包含源码文本。
    range.selectNodeContents(raw.firstChild || raw);
    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
    copyLabel.value = '复制失败，请手动复制';
  }
  if (!pre.value) return;
  clearTimeout(timer);
  timer = setTimeout(() => { copyLabel.value = '复制'; }, 3000);
}
</script>

<script lang="ts">
export default {
  inheritAttrs: false
};
</script>

<template>
  <Mermaid v-if="isMermaid" :code="props.code" />
  <div v-else class="prose-pre-container" :class="{ 'has-line-numbers': showLineNumbers }">
    <div class="code-tools" data-lock-container>
      <span class="filename">{{ filename || language || 'code' }}</span>
      <button type="button" data-lock-marked aria-live="polite" @click="copy">
        <svg width="14" height="16" viewBox="0 0 14 16" fill="none" stroke="currentColor" aria-hidden="true">
          <path d="M3 11H1.5V1.5h8V3M4.5 5.5h8v9h-8z" />
        </svg>
        {{ copyLabel }}
      </button>
    </div>
    <pre
      :id="codeId" ref="pre" :class="['prose-pre', $props.class, { folded }]"
      :style="[$props.style, { '--code-lines': count }]"
      tabindex="0" @reader:expand="expanded = true" @blur="manual = false"><code v-if="manual">{{ source }}<span aria-hidden="true">&#8203;</span></code><slot v-else /></pre>
    <button
      v-if="long" class="more" type="button" :aria-expanded="expanded" :aria-controls="codeId"
      @click="toggle">
      {{ folded ? '展开剩余 ' + (count - 12) + ' 行' : '收起' }}
      <svg width="12" height="8" viewBox="0 0 12 8" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
        <path d="m1 1 5 5 5-5" />
      </svg>
    </button>
    <div v-if="!manual" class="diagnostics">
      <span class="focus-key">聚焦</span>
      <span class="warning-key">警告</span>
      <span class="error-key">错误</span>
    </div>
  </div>
</template>

<style scoped lang="scss">
@use '@/styles/variables' as *;

.prose-pre-container {
  --code-size: 15px;
  --rail: 3.5em;
  --addition: #{$cyberpunk-light-green};
  min-width: 0;
  max-width: 100%;
  margin: 1em 0;
  background: var(--panel);
  border-top: 2px solid var(--mint);
  border-bottom: 1px solid var(--rule);
  overflow-anchor: none;

  button, .code-tools, .diagnostics {
    display: flex;
    align-items: center;
    gap: 7px;
  }

  button {
    font: 500 13px/1.4 var(--sans);
    color: var(--ink);
    min-height: 44px;
    padding-inline: 10px;
    cursor: pointer;
    background: transparent;
    border: none;
    svg { flex: none; }
    &:is(:hover, :focus-visible) { color: var(--screen); background: var(--mint); }
  }

  .more {
    width: 100%;
    justify-content: end;
    padding-right: 16px;
    border-top: 1px solid var(--rule);
    color: var(--mint);
    font-weight: 700;
    &[aria-expanded=true] svg { transform: rotate(180deg); }
  }

  .code-tools {
    padding-right: 4px;
    border-bottom: 1px solid var(--rule);
    button { order: 1; margin-left: auto; }
    &::after {
      content: '';
      flex: 1;
      height: 16px;
      background: radial-gradient(var(--muted) .7px, transparent 1px) 0 0 / 4px 4px;
      opacity: .5;
    }
  }

  .filename {
    display: flex;
    align-items: center;
    min-height: 31px;
    padding-inline: 12px 24px;
    overflow-wrap: anywhere;
    text-align: start;
    background: var(--mint);
    color: var(--screen);
    font: 800 13px/1.5 var(--mono);
    clip-path: polygon(0 0, 100% 0, calc(100% - 16px) 100%, 0 100%);
  }

  .diagnostics {
    display: none;
    gap: 20px;
    flex-wrap: wrap;
    border-top: 1px solid var(--rule);
    padding: 10px 15px;
    font: 12px/1.6 var(--sans);
    color: var(--ink);
    span { display: none; padding-left: 7px; border-left: 2px solid; }
    .focus-key { border-color: var(--loading); }
    .warning-key { border-color: var(--warning); }
    .error-key { border-color: var(--danger); }
  }

  @each $state, $key in (focused: focus, warning: warning, error: error) {
    :deep(.prose-pre:has(.line.#{$state}) ~ .diagnostics) {
      display: flex;
      .#{$key}-key { display: inline; }
    }
  }

  @media (max-width: #{$breakpoint-mobile - 1px}) {
    --code-size: 13px;
    --rail: 3.1em;
  }
}

:global(html.no-art .prose-pre-container .code-tools::after) { display: none; }

.prose-pre {
  margin: 0;
  font: 400 var(--code-size)/1.78 var(--mono);
  text-align: start;
  scrollbar-width: thin;
  scrollbar-color: var(--line) var(--screen);
  background-color: transparent !important;
  overflow-x: auto;
  /* 横向滚动条留在 pre，裁切仅作用于代码行，不占用第十二行的高度。 */
  &.folded :deep(code) {
    max-height: calc(12lh + 15px);
    overflow: clip;
  }

  &::-webkit-scrollbar {
    height: 1px;
  }

  &::-webkit-scrollbar-track {
    background: var(--screen);
  }

  &::-webkit-scrollbar-thumb {
    background: var(--line);
  }

  @media (pointer: fine) {
    &::-webkit-scrollbar {
      height: 6px;
    }

    &::-webkit-scrollbar-thumb:hover {
      background: var(--mint);
    }
  }

  :deep(code) {
    display: block;
    min-width: 100%;
    width: max-content;
    box-sizing: border-box;
    padding: 15px 0;
    font: inherit;
    white-space: pre;
    overflow: visible;
    counter-reset: line;
    &:not(:has(.line)) { padding-inline: 18px; }
  }

  :deep(.line) {
    --row: color-mix(in srgb, var(--tone, var(--panel)) 8%, var(--panel));
    display: block;
    height: 1lh;
    padding-right: 1.2em;
    background-color: var(--row);
    counter-increment: line;

    &::before {
      content: '';
      position: sticky;
      left: 0;
      z-index: 1;
      display: inline-block;
      vertical-align: top;
      width: 1.5em;
      height: calc(var(--code-size) * 1.78);
      line-height: calc(var(--code-size) * 1.78);
      font-size: .88em;
      text-align: center;
      user-select: none;
      color: var(--tone, var(--muted));
      background-color: var(--row);
      box-shadow: inset 4px 0 var(--tone, transparent);
    }

    &.highlight, &.highlighted { --tone: var(--mint); }
    &.focused { --tone: var(--loading); }
    &.diff.add { --tone: var(--addition); }
    &.diff.remove { --tone: var(--danger); counter-increment: none; }
    &.diff.add::before { content: '+'; }
    &.diff.remove::before { content: '−'; }
    &.warning { --tone: var(--warning); }
    &.error { --tone: var(--danger); }
    &.warning, &.error {
      text-decoration: underline wavy var(--tone);
      text-underline-offset: 4px;
    }
  }
}

.has-line-numbers :deep(.line) {
  &::before { width: var(--rail); }
  &:not(.diff)::before { content: counter(line); }
}

@media (scripting: none) {
  .prose-pre-container .prose-pre.folded :deep(code) { max-height: none; overflow: visible; }
  .prose-pre-container button { display: none; }
}
</style>
