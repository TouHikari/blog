<script setup lang="ts">
import { ref, watch } from 'vue';
import { renderMermaid } from '@/utils/mermaid';

const props = defineProps<{
  code?: string;
}>();

const block = ref<HTMLElement>();
const svg = ref('');
const failed = ref(false);
const title = ref('Mermaid 图表');

watch([block, () => props.code?.trim()], ([element, code], _, onCleanup) => {
  svg.value = '';
  failed.value = false;
  if (!element || !code) return;

  let observer: IntersectionObserver | undefined;
  let started = false;
  let stale = false;
  const print = window.matchMedia('print');

  function disconnect() {
    observer?.disconnect();
    print.removeEventListener('change', observe);
    document.removeEventListener('visibilitychange', observe);
    window.removeEventListener('beforeprint', render);
  }

  async function render() {
    if (started || stale || !code) return;
    started = true;
    disconnect();

    try {
      const markup = await renderMermaid(code);
      if (stale) return;
      const parsed = new DOMParser().parseFromString(markup, 'image/svg+xml');
      title.value = parsed.querySelector('svg > title')?.textContent?.trim()
        || code.match(/^\s*title\s+(.+)$/m)?.[1]?.trim() || 'Mermaid 图表';
      svg.value = markup;
    } catch (error) {
      if (stale) return;
      console.error('[mermaid] diagram render failed:', error);
      failed.value = true;
    }
  }

  function observe() {
    observer?.disconnect();
    if (print.matches) return void render();
    if (document.hidden || !element) return;
    if (!observer) return void render();
    observer.observe(element);
  }

  if (typeof IntersectionObserver !== 'undefined') {
    observer = new IntersectionObserver((entries) => {
      if (!document.hidden && entries.at(-1)?.isIntersecting) void render();
    }, { rootMargin: '480px 0px' });
  }
  onCleanup(() => {
    stale = true;
    disconnect();
  });
  print.addEventListener('change', observe);
  document.addEventListener('visibilitychange', observe);
  window.addEventListener('beforeprint', render);
  observe();
}, { flush: 'post' });
</script>

<template>
  <div ref="block" class="mermaid-block" :class="{ 'is-failed': failed }">
    <ReaderDiagram v-if="svg" :svg="svg" :title="title" />
    <template v-else>
      <div v-if="failed" class="mermaid-error">
        <Icon name="mdi:alert-outline" />
        <span>图表渲染失败，已回退显示 Mermaid 源码：</span>
      </div>
      <pre class="mermaid-source"><code>{{ code }}</code></pre>
    </template>
  </div>
</template>

<style scoped lang="scss">
@use '@/styles/variables' as *;
@use '@/styles/font-stacks' as *;

.mermaid-block {
  position: relative;
  margin: 1.5em 0;
  padding: 1.2em 1em;
  border: 1px solid var(--line);
  border-top: 3px solid var(--mint);
  border-radius: 4px;
  background: var(--panel);
  overflow-x: auto;
  max-width: 100%;
  box-sizing: border-box;

  &.is-failed { border-top-color: var(--danger); }
}

[data-article-body] .mermaid-block {
  padding: 0;
  border: 0;
  border-block: 1px solid var(--rule);
  border-top-color: var(--mint);
  border-radius: 0;

  &.is-failed { border-top-color: var(--danger); }
  .mermaid-error { padding: 12px 18px 0; }
}

.mermaid-error {
  position: relative;
  z-index: 2;
  display: flex;
  align-items: center;
  gap: 0.4em;
  margin-bottom: 0.6em;
  color: var(--danger);
  font-family: $font-mono;
  font-size: 0.85rem;
}

.mermaid-source {
  position: relative;
  z-index: 2;
  margin: 0;
  padding: 0.5em 0;
  overflow-x: auto;

  code {
    display: block;
    min-width: 100%;
    width: fit-content;
    padding: 0 18px;
    color: var(--ink);
    font-family: $font-mono;
    font-size: $font-size-small;
    line-height: $line-height-tight;
  }
}

// 打印预览不等待异步绘图，尚未完成的图表保留可换行的源码。
@media print {
  .mermaid-source code {
    width: auto;
    min-width: 0;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
}
</style>
