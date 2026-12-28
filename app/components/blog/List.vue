<script setup lang="ts">
import type { Article } from '~/types'
import { toIsoDate } from '~/utils/date'
import { articleTags } from '~/composables/useBlog'

// 可选传入筛选后的文章列表（标签/分类展开区复用），缺省时展示全量
const props = defineProps<{
  articles?: Article[]
}>()

const { articles: allArticles } = useBlog()
const displayArticles = computed(() => props.articles ?? allArticles.value ?? [])
</script>

<template>
  <div class="blog-list">
    <div v-for="article in displayArticles" :key="article.path" class="blog-item" data-lock-container>
      <div class="blog-header" data-lock-marked>
        <h2 class="blog-title">
          <NuxtLink :to="article.path">{{ article.title }}</NuxtLink>
        </h2>
        <time class="blog-date" :datetime="toIsoDate(article.date)">post @ {{ toIsoDate(article.date) }}</time>
      </div>
      <div
        class="blog-excerpt"
        data-lock-marked
        data-lock-bg="#FF408020"
        data-lock-border="1px solid #FF408040"
      >
        <ContentRenderer v-if="article.excerptContent" :value="article.excerptContent" />
        <p v-else>{{ article.description || '暂无摘要' }}</p>
      </div>
      <div
        v-if="articleTags(article).length" class="blog-tags"
        data-lock-marked
        data-lock-bg="#FF408020"
        data-lock-border="1px solid #FF408040"
      >
        <UiTag v-for="tag in articleTags(article)" :key="tag" :to="{ path: '/tags', query: { tag } }">
          {{ tag }}
        </UiTag>
      </div>
    </div>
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
  padding-block: 1.25rem;
  border-bottom: 1px solid $rule;
}

.blog-header {
  display: flex;
  flex-direction: row;
  justify-content: space-between;
  align-items: baseline;
  gap: .5rem 1.25rem;
  margin-bottom: .6rem;
  text-align: start;

  .blog-title {
    font: 600 1.3rem/1.5 $font-cyber;
    margin: 0;
    min-width: 0;
    text-wrap: balance;
    overflow-wrap: anywhere;

    a {
      color: $phosphor;

      &:hover {
        color: $paper;
      }
    }
  }

  .blog-date {
    font: .8rem/1.5 $font-mono;
    color: $amber;
    flex: none;
  }
}

.blog-excerpt {
  font-size: .96rem;
  color: $ink;

  text-wrap: pretty;
  text-align: justify;
  text-justify: inter-ideograph;

  :deep(p) {
    margin: .5em 0;
  }
}

.blog-tags {
  display: flex;
  flex-direction: row;
  margin-top: .8rem;
  gap: .25rem .7rem;
  flex-wrap: wrap;
  position: relative;
  z-index: 1;
}

@media (max-width: #{$breakpoint-mobile - 1px}) {
  .blog-header {
    display: flex;
    flex-direction: column;
    gap: .3rem;

    .blog-title {
      font-size: 1.15rem;
    }
  }
}
</style>
