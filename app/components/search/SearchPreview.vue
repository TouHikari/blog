<script setup lang="ts">
import type { SearchResult } from '~/composables/useSearch'
import { articleTags } from '~/composables/useBlog'
import { toIsoDate } from '~/utils/date'
import SearchHighlight from './SearchHighlight.vue'

const props = defineProps<{
  result: SearchResult
  query: string
  excerpt?: string
  inline?: boolean
  partial: boolean
}>()
const article = computed(() => props.result.article)
const metadata = computed(() => [
  article.value.category,
  ...articleTags(article.value).map(tag => '#' + tag)
].filter(Boolean).join('  ·  '))
const description = computed(() => {
  const text = article.value.description
  if (text && (props.partial || props.query && text.toLowerCase().includes(props.query.toLowerCase()))) return text
  return props.excerpt || text
})
</script>

<template>
  <div class="context">
    <template v-if="!inline">
      <small>{{ partial ? '文章信息' : '正文预览' }} / {{ toIsoDate(article.date) }}</small>
      <a class="headline" :href="article.path" tabindex="-1">
        <SearchHighlight :text="article.title" :query="query" />
      </a>
    </template>
    <div class="metadata"><SearchHighlight :text="metadata" :query="query" /></div>
    <p v-if="result.snippet">
      <a :href="article.path + '?find=' + encodeURIComponent(query)" data-snippet>
        <SearchHighlight :text="result.snippet" :query="query" />
        <span>定位原文 ↘</span>
      </a>
    </p>
    <p v-else-if="description">
      <SearchHighlight :text="description" :query="query" />
    </p>
    <a class="full" :href="article.path">阅读全文 ↗</a>
  </div>
</template>

<style scoped lang="scss">
.context {
  overflow-wrap: anywhere;
  small, .metadata { color: var(--hot); font: 12px/1.8 var(--mono); }
  small {
    display: flex;
    align-items: center;
    gap: 14px;
    &::after {
      content: '';
      height: 10px;
      flex: 1;
      background: repeating-linear-gradient(120deg, transparent 0 4px, var(--line) 4px 5px);
    }
  }
  .headline {
    display: block;
    margin: 12px 0;
    font: 800 clamp(22px, 2vw, 28px)/1.45 var(--news);
    text-wrap: balance;
    &:hover { color: var(--mint); }
  }
  p {
    margin: 18px 0;
    font: 15px/1.95 var(--sans);
    color: var(--ink);
    text-align: justify;
    line-break: strict;
    text-wrap: pretty;
    a { display: block; }
    span { display: block; color: var(--mint); font: 600 13px/2 var(--sans); }
    a:hover span, :deep(mark) { text-decoration: underline; text-underline-offset: 4px; }
  }
  .full {
    display: inline-block;
    color: var(--mint);
    border-bottom: 1px solid;
    padding: 5px 0;
    font: 650 14px/1.6 var(--sans);
    &:hover { color: var(--screen); background: var(--mint); }
  }
  @media (max-width: 800px) {
    margin-top: 12px;
    p { font-size: 14px; margin: 10px 0; }
  }
}
</style>
