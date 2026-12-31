<script setup lang="ts">
import type { Article } from '~/types'

import type { CatalogModel } from '~/composables/useCatalog'
import { articleTags } from '~/composables/useBlog'
import { toIsoDate } from '~/utils/date'
import BlogExcerpt from './Excerpt.vue'

const { model } = defineProps<{
  model: CatalogModel
  articles: Article[]
}>()

const expanded = useState<string[]>('catalog-excerpts', () => [])
const keyFor = (path: string) => JSON.stringify([model.kind, model.term, path])

function toggle(event: Event, path: string) {
  const key = keyFor(path)
  const item = event.currentTarget as HTMLDetailsElement
  if (item.open && !expanded.value.includes(key)) expanded.value.push(key)
  if (!item.open) expanded.value = expanded.value.filter(id => id !== key)
}
</script>

<template>
  <div class="query-result">
    <article v-for="post in articles" :key="post.path" class="query-post">
      <div class="catalog-meta">
        <time :datetime="toIsoDate(post.date)">{{ toIsoDate(post.date) }}</time>
        <NuxtLink v-if="post.category" :to="model.link('category', post.category)" class="catalog-cat">
          {{ post.category }}
        </NuxtLink>
      </div>
      <h3><NuxtLink :to="post.path" class="catalog-title">{{ post.title }}</NuxtLink></h3>
      <details :open="expanded.includes(keyFor(post.path))" @toggle="toggle($event, post.path)">
        <summary>摘要</summary>
        <BlogExcerpt :article="post" />
      </details>
      <div class="catalog-chips">
        <UiTag
          v-for="tag in [...new Set(articleTags(post))]" :key="tag"
          :to="model.link('tag', tag)" :active="model.kind === 'tag' && model.term === tag"
        >{{ tag }}</UiTag>
      </div>
    </article>
  </div>
</template>

<style scoped lang="scss">
@use '~/styles/link-sweep' as *;

.query-post {
  padding: 24px 0;
  border-bottom: 1px solid var(--line);

  > h3 { margin: 9px 0 14px; }
  &:first-child > h3 > .catalog-title { color: var(--mint); }
  > h3 > .catalog-title {
    font-size: clamp(21px, 2vw, 26px);
    @include sweep-base;
    &:hover, &:focus-visible {
      @include sweep-active;
    }
  }
  > details { margin-bottom: 15px; }
  > details > summary {
    display: inline-flex;
    align-items: center;
    gap: 9px;
    min-height: 32px;
    font: 500 13px/1.65 var(--sans);
    color: var(--ink);
    cursor: pointer;
    list-style: none;

    &::after { content: '⌄'; }
    &:hover { color: var(--mint); }
  }
  > details[open] > summary::after { transform: rotate(180deg); }
}
</style>
