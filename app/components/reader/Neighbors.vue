<script setup lang="ts">
import type { Article } from '~/types'
import { articleTags, useBlog } from '~/composables/useBlog'

const props = defineProps<{ article: Article }>()
const { articles } = useBlog()

const links = computed(() => {
  const current = props.article
  const list = articles.value ?? []
  const index = list.findIndex(post => post.path === current.path)
  if (index === -1) return
  const previous = list[index + 1]
  const next = list[index - 1]
  const tags = new Set(articleTags(current))
  const matches = list.filter(post => post.path !== current.path).map(post => {
    const common = articleTags(post).filter(tag => tags.has(tag))
    const category = !!current.category && current.category === post.category
    return { post, label: common[0] ?? post.category, score: common.length * 2 + Number(category) }
  }).filter(item => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
  return {
    previous,
    next,
    previousLabel: matches.find(item => item.post === previous)?.label,
    nextLabel: matches.find(item => item.post === next)?.label,
    related: matches.filter(item => item.post !== previous && item.post !== next),
  }
})
</script>

<template>
  <nav v-if="links && (links.previous || links.next)" class="neighbors" aria-label="继续阅读">
    <section v-if="links.related.length">
      <h2>相关文章</h2>
      <div v-for="{ post, label } in links.related" :key="post.path" class="pair">
        <NuxtLink :to="post.path">{{ post.title }}</NuxtLink>
        <span>{{ label }}</span>
      </div>
    </section>
    <div class="adjacent">
      <NuxtLink v-if="links.previous" :to="links.previous.path" rel="prev">
        <span>← 上一篇 <small v-if="links.previousLabel">相关 · {{ links.previousLabel }}</small></span>
        <strong>{{ links.previous.title }}</strong>
      </NuxtLink>
      <NuxtLink v-if="links.next" class="next" :to="links.next.path" rel="next">
        <span><small v-if="links.nextLabel">相关 · {{ links.nextLabel }}</small> 下一篇 →</span>
        <strong>{{ links.next.title }}</strong>
      </NuxtLink>
    </div>
  </nav>
</template>

<style scoped lang="scss">
.neighbors {
  overflow-wrap: anywhere;
  font: 400 16px/1.7 var(--sans);
  text-align: start;
  margin-top: 32px;

  section { margin-bottom: 30px; }
  h2 { margin: 0 0 12px; font: 700 21px/1.6 var(--news); }
  span { color: var(--muted); font: 400 14px/1.65 var(--mono); }
  small { font: inherit; color: var(--mint); }
  a { display: block; color: var(--paper); }
  a:is(:hover, :focus-visible) { color: var(--mint); }
  strong { display: block; color: inherit; margin-top: 6px; font-family: var(--news); }
}

.pair {
  display: flex;
  flex-wrap: wrap;
  gap: 0 1em;
  justify-content: space-between;
  border-top: 1px solid var(--rule);
  padding-block: 10px;
}

.adjacent {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: clamp(18px, 4vw, 44px);
  padding-top: 22px;
  border-top: 1px solid var(--line);

  .next { grid-column: 2; text-align: end; }
}

@media (max-width: 1023px) {
  .neighbors { padding-bottom: calc(44px + env(safe-area-inset-bottom)); }
}
</style>
