<script setup lang="ts">
import type { Article } from '~/types'
import { toIsoDate } from '~/utils/date'
import { normalizeRoutePath } from '~/utils/routePath'

defineProps<{ article?: Article | null }>()
const route = useRoute()
const sections: Record<string, string> = {
  '/blog': '文章归档',
  '/categories': '文章分类',
  '/tags': '标签索引',
  '/about': '关于我'
}
const prints: Partial<Record<string, 'archive' | 'category' | 'tags' | 'about'>> = {
  '/blog': 'archive',
  '/categories': 'category',
  '/tags': 'tags',
  '/about': 'about'
}
const path = computed(() => normalizeRoutePath(route.path))
const kind = computed(() => prints[path.value] ?? 'article')
const { title: pageTitle } = usePageTitle()

const isMounted = ref(false)
onMounted(() => { isMounted.value = true })
</script>

<template>
  <div class="blog-title-container" :class="{ reading: kind === 'article' }">
    <div v-if="article" class="stamp">
      <NuxtLink v-if="path.startsWith('/blog/')" to="/blog">文章归档</NuxtLink>
      <NuxtLink v-if="article.category" class="category-stamp" :to="{ path: '/categories', query: { category: article.category } }">
        {{ article.category }}
      </NuxtLink>
      <time v-if="article.date" :datetime="toIsoDate(article.date)">{{ toIsoDate(article.date) }}</time>
    </div>
    <h1 class="title" :class="{ 'article-title': article }">
      <BlogTitleText v-if="article?.title" :text="article.title" />
      <template v-else>{{ sections[path] || pageTitle }}</template>
      <small v-if="sections[path]">{{ pageTitle }}</small>
    </h1>
    <div class="slogan-container">
      <Icon v-if="isMounted" name="mdi:heart" class="heart-icon" />
      <TypewriterSlogan />
    </div>
    <ArtSectionPrint :kind="kind" class="heading-art" />
  </div>
</template>

<style lang="scss" scoped>
@use '~/styles/page-heading' as *;
@use '~/styles/variables' as *;

.blog-title-container {
  @include page-heading;
  & { min-height: 179px; }
  &.reading {
    min-height: 211px;
    padding-block: 34px 31px;
  }
}

.blog-title-container .title {
  font: 850 clamp(32px, 3.35vw, 48px)/1.25 var(--news);
  color: var(--paper);
  text-shadow: none;
  word-break: normal;
  line-break: strict;

  &.article-title {
    font-size: clamp(29px, 2.66vw, 39px);
    line-height: 1.34;
    letter-spacing: -.017em;
    color: var(--mint);
    max-width: 63%;
  }

  small {
    font: 600 13px/1.6 var(--mono);
    color: var(--mint);
    margin-left: 12px;
    white-space: nowrap;
  }
}
.stamp {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  font: 13px/1.6 var(--mono);
  margin-bottom: 12px;
  color: var(--muted);
  .category-stamp {
    clip-path: none;
    text-transform: none;
    padding: 0;
    font: 600 12px/1.6 var(--sans);
    letter-spacing: .08em;
    background: transparent;
    color: var(--hot);
    &:is(:hover, :focus-visible) { background: $sweep-bg; color: $sweep-ink; }
  }
  a:first-child:not(.category-stamp) {
    color: var(--paper);
    &:hover { color: var(--mint); }
    &::after { content: '/'; margin-left: 10px; color: var(--muted); }
  }
}
@media (max-width: 767px) {
  .blog-title-container {
    min-height: 0;
    padding: 18px 0 15px;
    .title { max-width: 58%; font-size: 27px; }
    .title small { display: block; margin: 2px 0 0; font-size: 10.5px; }
    &.reading {
      min-height: 0;
      padding: 0 0 16px;
      .heading-art { width: 39%; height: 68px; }
      .stamp { max-width: 61%; min-height: 68px; align-content: center; gap: 4px 8px; font-size: 11px; margin-bottom: 6px; }
      .article-title { max-width: 100%; font-size: clamp(23px, 6.35vw, 30px); line-height: 1.4; letter-spacing: 0; }
    }
  }
  html.no-art .blog-title-container.reading .stamp { max-width: 100%; min-height: 56px; }
}
</style>
