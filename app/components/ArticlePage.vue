<script setup lang="ts">
// 仅文章页需要 KaTeX 样式（从全局 css 拆出，减小其他页面的 CSS 体积）
import 'katex/dist/katex.min.css'
import { articleTags } from '~/composables/useBlog'

const props = defineProps<{
  collection?: 'blog' | 'test'
}>()

const { article, status, error } = useArticle(props.collection ?? 'blog')
const body = ref<HTMLElement>()
const tags = computed(() => article.value ? articleTags(article.value) : [])
const readable = computed(() => status.value === 'success' && !error.value && article.value)
</script>

<template>
  <PageColumns :article="article">
    <div v-if="status === 'pending'" class="status">Loading...</div>
    <div v-else-if="error || !article" class="status">
      <p>文章不存在！</p>
      <p>404 Article not found!</p>
    </div>
    <article v-else :key="article.path">
      <nav v-if="tags.length && collection !== 'test'" class="byline" aria-label="文章标签">
        <UiTag v-for="tag in tags" :key="tag" :to="{ path: '/tags', query: { tag } }">{{ tag }}</UiTag>
      </nav>
      <div v-if="article.description" class="summary">
        <strong>摘要</strong>
        {{ article.description }}
      </div>
      <div ref="body" :data-article-body="article.path">
        <ContentRenderer :value="article" />
      </div>
    </article>
    <template v-if="readable" #aside>
      <ReaderOutline :key="readable.path" :body="body" :toc="readable.toc !== false" />
    </template>
    <template v-if="readable && collection !== 'test'" #after>
      <ReaderNeighbors :article="readable" />
    </template>
  </PageColumns>
</template>

<style scoped lang="scss">
@use '~/styles/variables' as *;
@use '~/styles/font-stacks' as *;

.status {
  text-align: center;
  padding: 2em 0;
  color: $cyberpunk-pink;
  font-family: $font-mono;
}

.byline {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
  margin-bottom: 21px;
}

.summary {
  position: relative;
  padding: 16px 20px;
  margin-bottom: 24px;
  text-align: start;
  font: 400 16px/1.85 var(--sans);
  background: linear-gradient(110deg, color-mix(in srgb, var(--mint) 6%, var(--screen)), var(--panel));
  border-block: 1px solid var(--rule);
  border-left: 3px solid var(--mint);

  strong {
    display: block;
    color: var(--mint);
    margin-bottom: 4px;
    font: 650 14px/1.6 var(--sans);
    padding-left: 26px;
    background: repeating-linear-gradient(114deg, currentColor 0 3px, transparent 3px 5px) no-repeat 1px 55% / 17px 12px;
  }

  html:not(.no-art) &::after {
    content: '';
    position: absolute;
    inset: 0 0 auto auto;
    width: 68px;
    height: 25px;
    color: var(--mint);
    background: radial-gradient(currentColor 1px, transparent 1.3px) 0 0 / 5px 5px;
    mask-image: linear-gradient(135deg, transparent, black);
    opacity: .32;
  }

  @media (max-width: 767px) {
    padding: 14px 15px;
    font-size: 15px;
  }
}

[data-article-body] {
  counter-reset: chapter;
  font: 400 17px/1.9 var(--sans);
  color: var(--ink);
  overflow-wrap: anywhere;

  :deep(:is(h2, h3)[id]) {
    text-wrap: pretty;
    scroll-margin-top: 14px;
    letter-spacing: .015em;
    color: var(--paper);
  }
  :deep(h2[id]) {
    counter-increment: chapter;
    font: 800 clamp(22px, 2.6vw, 27px)/1.48 var(--news);
    margin-block: 1.8em .7em;

    &::before {
      display: inline-block;
      content: counter(chapter, decimal-leading-zero);
      background: var(--mint);
      color: var(--screen);
      font: 700 15px/1.45 var(--mono);
      clip-path: polygon(0 0, 100% 0, 81% 100%, 0 100%);
      padding: 2px 13px 2px 7px;
      margin-right: 12px;
      vertical-align: .14em;
    }
  }
  :deep(h3[id]) {
    font: 700 clamp(18px, 2vw, 21px)/1.56 var(--sans);
    &::before {
      content: '';
      display: inline-block;
      width: 13px;
      height: 13px;
      margin-right: 10px;
      background: repeating-linear-gradient(112deg, var(--hot) 0 2px, transparent 2px 4px);
    }
  }
  @media (max-width: 767px) { font-size: 16px; }
}
</style>
