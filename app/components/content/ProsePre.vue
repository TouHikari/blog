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
const transition = useReadTransition(pre);
const expanded = ref(false);
const fallback = ref('');
const source = computed(() => props.code || fallback.value);
const count = computed(() => source.value.replace(/\r?\n$/, '').split(/\r?\n/).length);
const long = computed(() => count.value > 24);
const folded = computed(() => long.value && !expanded.value);
const copyLabel = ref('复制');
let timer: ReturnType<typeof setTimeout> | undefined;

onMounted(() => {
  if (!props.code && pre.value) {
    const lines = pre.value.querySelectorAll('code > .line');
    fallback.value = lines.length
      ? Array.from(lines, line => line.textContent?.replace(/\r?\n$/, '')).join('\n')
      : pre.value.textContent || '';
  }
});
onBeforeUnmount(() => clearTimeout(timer));

function toggle() {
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
    await nextTick();
    if (!pre.value) return;
    const range = document.createRange();
    range.selectNodeContents(pre.value.querySelector('code') || pre.value);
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
      <span>{{ filename || language || 'code' }}</span>
      <button
        v-if="long" type="button" :aria-expanded="expanded" :aria-controls="codeId"
        data-lock-marked @click="toggle">{{ folded ? '展开 ' + count + ' 行' : '收起' }}</button>
      <button type="button" data-lock-marked aria-live="polite" @click="copy">{{ copyLabel }}</button>
    </div>
    <pre
      :id="codeId" ref="pre" :class="['prose-pre', $props.class, { folded }]" :style="$props.style"
      tabindex="0" @reader:expand="expanded = true"><slot /></pre>
    <button
      v-if="folded" class="more" type="button" aria-expanded="false" :aria-controls="codeId"
      @click="toggle">展开剩余 {{ count - 12 }} 行 ↓</button>
  </div>
</template>

<style scoped lang="scss">
@use '@/styles/variables' as *;

.prose-pre-container {
  position: relative;
  max-width: 100%;
  margin: 1em 0;
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: 4px;
  overflow: hidden;
  overflow-anchor: none;

  button {
    font: 500 13px var(--sans);
    color: var(--paper);
    padding-inline: 9px;
    min-height: 40px;
    cursor: pointer;
    background: transparent;
    border: none;
    border-radius: 4px;
    &:is(:hover, :focus-visible) { color: var(--screen); background: var(--mint); }
  }
  .more {
    width: 100%;
    border-top: 1px solid var(--rule);
    color: var(--mint);
    border-radius: 0;
    background: linear-gradient(transparent, var(--screen));
  }
  .code-tools {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    padding: 1px 6px 1px 16px;
    border-bottom: 1px solid var(--line);
    background: color-mix(in srgb, var(--mint) 5%, var(--panel));
    span {
      overflow-wrap: anywhere;
      text-align: start;
      margin-right: auto;
      color: var(--mint);
      font: 650 13px/1.8 var(--mono);
      &::before {
        content: '';
        display: inline-block;
        width: 15px;
        height: 12px;
        transform: skew(-21deg);
        background: repeating-linear-gradient(90deg, currentColor 0 3px, transparent 3px 5px);
        margin-right: 9px;
      }
    }
  }

  &.has-line-numbers {
    :deep(code) {
      counter-reset: line;
    }

    :deep(.line) {
      counter-increment: line;

      &.diff.remove {
        counter-increment: none;
      }

      position: relative;
      padding-left: 3rem;

      &:not(.diff)::after {
        content: counter(line);
        position: absolute;
        top: 0;
        left: 1rem;
        width: 1.5rem;
        height: 100%;

        // display: flex;
        // align-items: flex-end;
        // justify-content: flex-end;

        padding-right: 0.5rem;
        color: var(--mint);
        font-size: 0.85rem;
        box-sizing: border-box;
      }

      &.diff::after {
        left: 1rem;
        width: 1.5rem;
        height: 100%;

        // display: flex;
        // align-items: flex-end;
        // justify-content: flex-end;

        padding-right: 0.5rem;
        box-sizing: border-box;
      }
    }
  }

}

.prose-pre {
  margin: 0;
  font: 400 14px/1.77 var(--mono);
  text-align: start;
  scrollbar-width: thin;
  scrollbar-color: var(--line) var(--screen);
  background-color: transparent !important;
  overflow-x: auto;
  &.folded {
    max-height: calc(12lh + 30px);
    overflow-y: hidden;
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
    // scrollbar-width: 6px;
    // scrollbar-color: $cyberpunk-cyan $bg-secondary;

    &::-webkit-scrollbar {
      height: 6px;
    }

    &::-webkit-scrollbar-thumb:hover {
      background: var(--mint);
    }
  }

  :deep(code:has(.line.focused)) {
    .line:not(.focused) {
      filter: blur(1.5px);
      opacity: 0.6;
      transition: filter 0.1s, opacity 0.1s;
    }
  }

  &:hover :deep(code:has(.line.focused)) {
    .line:not(.focused) {
      filter: none;
      opacity: 1;
    }
  }

  :deep(code) {
    display: block;
    min-width: 100%;
    width: fit-content;
    padding: 15px 0;
    font-family: inherit;
    font-size: inherit;
    line-height: inherit;
    overflow: visible;
  }

  :deep(.line) {
    padding: 0 18px;
    min-height: 1lh;
    display: block;

    &.highlight {
      position: relative;
      background-color: rgba($cyberpunk-pink, 0.1);

      &::before {
        content: '';
        position: absolute;
        top: 0;
        left: 0;
        width: 3px;
        height: 100%;
        background-color: $cyberpunk-light-pink;
        box-shadow: 0 0 10px $cyberpunk-light-pink;
      }
    }

    &.focused {
      position: relative;
      background-color: rgba($cyberpunk-cyan, 0.1);

      &::before {
        content: '';
        position: absolute;
        top: 0;
        left: 0;
        width: 3px;
        height: 100%;
        background-color: $cyberpunk-cyan;
        box-shadow: 0 0 10px $cyberpunk-cyan;
      }
    }

    &.diff {
      position: relative;

      &::before {
        content: '';
        position: absolute;
        top: 0;
        left: 0;
        width: 3px;
        height: 100%;
      }

      &::after {
        content: '';
        position: absolute;
        top: 0;
        left: 8px;
        font-size: 0.85rem;
        font-weight: bold;
        text-shadow: 0 0 10px currentColor;
      }

      &.add {
        background-color: rgba($cyberpunk-green, 0.1);

        &::before {
          background-color: $cyberpunk-light-green;
        }

        &::after {
          content: '+';
          color: $cyberpunk-light-green;
        }
      }

      &.remove {
        background-color: rgba($cyberpunk-red, 0.1);

        &::before {
          background-color: $cyberpunk-light-red;
          box-shadow: 0 0 10px $cyberpunk-light-red;
        }

        &::after {
          content: '-';
          color: $cyberpunk-light-red;
        }
      }
    }

    &.highlighted {
      position: relative;
      background-color: rgba($cyberpunk-pink, 0.1);

      &::before {
        content: '';
        position: absolute;
        top: 0;
        left: 0;
        width: 3px;
        height: 100%;
        background-color: $cyberpunk-light-pink;
        box-shadow: 0 0 10px $cyberpunk-light-pink;
      }

      &.error {
        background-color: rgba($cyberpunk-red, 0.1);

        &::before {
          background-color: $cyberpunk-light-red;
          box-shadow: 0 0 10px $cyberpunk-light-red;
        }
      }

      &.warning {
        background-color: rgba($cyberpunk-yellow, 0.1);

        &::before {
          background-color: $cyberpunk-light-yellow;
          box-shadow: 0 0 10px $cyberpunk-light-yellow;
        }
      }
    }
  }
}

pre.language-text {
  padding: 0 18px;
}

@media (scripting: none) {
  .prose-pre-container .prose-pre.folded { max-height: none; }
  .prose-pre-container button { display: none; }
}
@media (max-width: 767px) {
  .prose-pre-container button { min-height: 44px; }
}
</style>
