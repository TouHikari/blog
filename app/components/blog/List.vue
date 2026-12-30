<script setup lang="ts">
import type { Article } from '~/types'
import { toIsoDate } from '~/utils/date'
import { articleTags } from '~/composables/useBlog'

defineProps<{ articles: Article[] }>()
</script>

<template>
  <div class="blog-list">
    <article v-for="article in articles" :key="article.path" class="blog-item" :data-path="article.path">
      <div class="blog-header">
        <h2 class="blog-title">
          <NuxtLink :to="article.path"><BlogTitleText :text="article.title" /></NuxtLink>
        </h2>
        <div class="meta">
          <time class="blog-date" :datetime="toIsoDate(article.date)">{{ toIsoDate(article.date) }}</time>
          <NuxtLink v-if="article.category" class="category-stamp" :to="{ path: '/categories', query: { category: article.category } }">
            {{ article.category }}
          </NuxtLink>
        </div>
      </div>
      <div class="blog-excerpt">
        <ContentRenderer v-if="article.excerptContent" :value="article.excerptContent" />
        <p v-else>{{ article.description || '暂无摘要' }}</p>
      </div>
      <div v-if="articleTags(article).length" class="blog-tags">
        <UiTag v-for="tag in articleTags(article)" :key="tag" :to="{ path: '/tags', query: { tag } }">
          {{ tag }}
        </UiTag>
      </div>
      <canvas class="feed-seam" width="0" height="0" aria-hidden="true" />
    </article>
  </div>
</template>

<style scoped lang="scss">
@use '~/styles/font-stacks' as *;
@use '~/styles/variables' as *;

.blog-list {
  font-family: $font-sans;
  line-height: 1.75;
}

.blog-item {
  position: relative;
  padding-block: 25px;
  --title-color: var(--paper);
  &.is-current { --title-color: var(--mint); }
  &.pinned:not(.long-heading) .blog-header::after {
    content: '';
    position: absolute;
    inset: auto 0 0;
    height: 1px;
    background: linear-gradient(90deg, $phosphor, $amber) left / var(--read, 0%) 100% no-repeat, $rule;
  }
  &.long-heading .blog-header { position: static; }
  border-bottom: 1px solid $rule;
}

.feed-seam {
  position: absolute;
  left: 0;
  bottom: -12px;
  width: 100%;
  height: 24px;
  pointer-events: none;
  z-index: 2;
}
:global(html.no-art .feed-seam) { display: none; }

.blog-header {
  position: sticky;
  top: var(--header-height);
  z-index: 4;
  background: $screen;
  padding-block: 11px;
  margin-block: -11px 2px;
  text-align: start;

  .blog-title {
    position: relative;
    font: 850 clamp(25px, 2.25vw, 31px)/1.42 $font-news;
    padding-right: 35px;
    margin: 0;
    min-width: 0;
    text-wrap: balance;
    overflow-wrap: anywhere;

    &::after {
      content: '↗';
      position: absolute;
      right: 0;
      top: 2px;
      pointer-events: none;
      font: 25px/1.4 $font-mono;
      color: $phosphor;
    }

    a {
      color: var(--title-color);
      background: linear-gradient($phosphor, $phosphor) 100% 50% / 0% 100% no-repeat;
      box-decoration-break: clone;
      -webkit-box-decoration-break: clone;
      transition: color .15s, background-size .18s;
      &:hover, &:focus-visible {
        color: $screen;
        background-position: 0 50%;
        background-size: 100% 100%;
      }
    }
  }

  .meta {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    margin-top: 6px;
    gap: 12px;
  }

  .blog-date {
    font: .8rem/1.5 $font-mono;
    color: $ink;
    flex: none;
  }
}

.blog-excerpt {
  font: 400 16px/1.79 $font-sans;
  color: $ink;

  text-wrap: pretty;
  text-align: justify;
  text-justify: inter-ideograph;

  :deep(p) {
    margin: 0 0 .64em;
  }
}

.blog-tags {
  display: flex;
  flex-direction: row;
  margin-top: .8rem;
  gap: 7px;
  flex-wrap: wrap;
  position: relative;
  z-index: 1;
}

@media (max-width: #{$breakpoint-mobile - 1px}) {
  .blog-header .blog-title {
    padding-right: 0;
    font-size: 23px;
    &::after { display: none; }
  }
  .blog-excerpt { font-size: 15.5px; }
}
@media (max-height: 520px) {
  .blog-header { position: static; }
  .blog-item.pinned .blog-header::after { display: none; }
}
</style>
