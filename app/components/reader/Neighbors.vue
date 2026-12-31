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
    <div class="adjacent">
      <NuxtLink v-if="links.previous" :to="links.previous.path" rel="prev">
        <span>← 上一篇 <small v-if="links.previousLabel">相关 · {{ links.previousLabel }}</small></span>
        <strong>{{ links.previous.title }}</strong>
      </NuxtLink>
      <NuxtLink v-if="links.next" :to="links.next.path" rel="next">
        <span>下一篇 → <small v-if="links.nextLabel">相关 · {{ links.nextLabel }}</small></span>
        <strong>{{ links.next.title }}</strong>
      </NuxtLink>
    </div>
    <section v-if="links.related.length">
      <h2>相关阅读</h2>
      <div v-for="{ post, label } in links.related" :key="post.path" class="pair">
        <NuxtLink :to="post.path">{{ post.title }}</NuxtLink>
        <small v-if="label">{{ label }}</small>
      </div>
    </section>
  </nav>
</template>

<style scoped lang="scss">
@use '~/styles/variables' as *;

.neighbors {
  overflow-wrap: anywhere;
  font: 400 16px/1.7 var(--sans);
  text-align: start;
  margin-top: 28px;

  section { display: flex; flex-wrap: wrap; align-items: baseline; gap: 12px 26px; margin-top: 28px; }
  h2 {
    margin: 0;
    color: var(--paper);
    font: 700 16px/1.7 var(--sans);
    &::before { content: '// ' / ''; color: var(--mint); font: 500 14px var(--mono); }
  }
  span { display: flex; flex-wrap: wrap; gap: 0 1em; color: var(--mint); font: 500 13px/1.7 var(--mono); }
  small { color: var(--muted); font: 400 13px/1.7 var(--mono); }
  a { color: var(--paper); text-decoration: none; }
  a:is(:hover, :focus-visible) { color: var(--mint); }
  strong { color: inherit; font: 750 19px/1.6 var(--news); }
}

.pair {
  display: flex;
  flex-wrap: wrap;
  gap: 0 .6em;
  align-items: baseline;
  font-size: 15px;
  a {
    color: var(--hot);
    &::after { content: '\a0↗' / ''; font: 13px var(--mono); }
  }
}

.adjacent {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;

  a {
    display: grid;
    position: relative;
    align-content: start;
    gap: 7px;
    background: linear-gradient(115deg, color-mix(in srgb, var(--panel) 75%, var(--rule)), transparent);
    padding: 18px;
    &:only-child { grid-column: 1 / -1; }
    &::before {
      content: '';
      position: absolute;
      inset: 0 auto auto 0;
      width: 42px;
      height: 2px;
      background: var(--mint);
    }
  }
}

@media (max-width: #{$breakpoint-mobile - 1px}) {
  .neighbors {
    margin-top: 22px;
    section { margin-top: 22px; display: grid; gap: 6px; }
    strong { font-size: 17px; }
  }
  .adjacent {
    grid-template-columns: minmax(0, 1fr);
    gap: 7px;
    a { gap: 3px; border-bottom: 1px solid var(--rule); }
  }
}
</style>
