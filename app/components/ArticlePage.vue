<script setup lang="ts">
import '~/styles/_reader.scss'
import { articleTags } from '~/composables/useBlog'
import BlogMathContent from './blog/MathContent.vue'

const props = defineProps<{
  collection?: 'blog' | 'test'
}>()

provide('articleNotes', true)

const { article, status, error } = useArticle(props.collection ?? 'blog')
const body = ref<HTMLElement>()
const tags = computed(() => article.value ? articleTags(article.value) : [])
const readable = computed(() => status.value === 'success' && !error.value && article.value)

// 表格换行和公式高度只能由浏览器确定。首屏后逐帧恢复自然布局，让目录和回退使用实测位置。
watch(body, (element, _, onCleanup) => {
  if (!element || !CSS.supports('content-visibility', 'auto')) return
  const pending = element.querySelectorAll<HTMLElement>('.prose-table-scroll, .katex-display')
  let index = 0
  let frame = 0
  function reveal() {
    pending[index++]?.setAttribute('data-laid-out', '')
    if (index < pending.length) frame = requestAnimationFrame(reveal)
  }
  if (pending.length) frame = requestAnimationFrame(reveal)
  onCleanup(() => cancelAnimationFrame(frame))
}, { flush: 'post' })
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
        <span>{{ article.description }}</span>
      </div>
      <div ref="body" class="reading-prose" :data-article-body="article.path">
        <BlogMathContent :value="article" />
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
  gap: 7px 14px;
  margin-bottom: 22px;
  font: 500 14px/1.6 var(--sans);

  .blog-tag.link {
    font: inherit;
    padding: 0;
    border: 0;
    border-radius: 0;
    min-height: 0;
    gap: 4px;
    background: transparent;
    color: color-mix(in srgb, var(--ink) 70%, var(--hot));
    transition: background-color .16s, color .16s;

    &::before {
      content: '#' / '';
      color: var(--hot);
      font: 13px var(--mono);
      transition: color .16s;
    }

    &:is(:hover, :focus-visible) {
      background-color: var(--mint);
      color: var(--screen);
      &::before { color: var(--screen); }
    }
  }
}

.summary {
  display: grid;
  grid-template-columns: 68px minmax(0, 1fr);
  align-items: baseline;
  gap: 4px;
  border-block: 1px solid var(--rule);
  padding: 18px 0;
  margin-bottom: 24px;
  color: color-mix(in srgb, var(--ink) 60%, var(--paper));
  font: 550 18px/1.86 var(--news);

  span { white-space: pre-line; }
  strong {
    display: flex;
    align-items: center;
    gap: 7px;
    color: var(--hot);
    font: 650 14px/1.8 var(--sans);
    letter-spacing: .08em;
    &::after { content: ''; width: 13px; height: 1px; background: currentColor; }
  }
}

@media (max-width: #{$breakpoint-mobile - 1px}) {
  .byline { column-gap: 11px; margin-bottom: 16px; font-size: 13px; }
  .summary {
    display: block;
    font-size: 16px;
    padding: 13px 0;
    strong { float: left; margin-right: 9px; font-size: 13px; line-height: 29px; }
  }
}
</style>
