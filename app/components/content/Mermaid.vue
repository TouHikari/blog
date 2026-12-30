<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { renderMermaid } from '@/utils/mermaid';

/**
 * Mermaid 图表渲染组件。
 *
 * 文章中的 ```mermaid 代码块会由 ProsePre 拦截并传入本组件，
 * 在客户端将图表定义渲染为 SVG（主题为站点赛博朋克暗色风格），
 * 渲染失败时自动回退为显示原始 Mermaid 源码。
 */
const props = defineProps<{
  code?: string;
}>();

const svg = ref('');
const failed = ref(false);
const title = ref('Mermaid 图表');

onMounted(async () => {
  const code = props.code?.trim();
  if (!code) {
    return;
  }

  try {
    const markup = await renderMermaid(code);
    const document = new DOMParser().parseFromString(markup, 'image/svg+xml');
    title.value = document.querySelector('svg > title')?.textContent?.trim()
      || code.match(/^\s*title\s+(.+)$/m)?.[1]?.trim() || 'Mermaid 图表';
    svg.value = markup;
  } catch (error) {
    console.error('[mermaid] diagram render failed:', error);
    failed.value = true;
  }
});
</script>

<template>
  <div class="mermaid-block" :class="{ 'is-failed': failed }">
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
</style>
