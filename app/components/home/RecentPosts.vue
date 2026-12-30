<template>
  <div class="recent-posts-container">
    <h2><Icon name="mdi:history" aria-hidden="true" />最近文章</h2>
    <ol class="recent-list">
      <li v-for="article in recentArticles" :key="article.path" class="recent-item" :class="{ current: article.path === activePath }">
        <NuxtLink :to="article.path" class="recent-link">
          {{ article.title }}
        </NuxtLink>
        <span class="recent-date">{{ toIsoDate(article.date) }}</span>
      </li>
    </ol>
  </div>
</template>

<script lang="ts" setup>
import { toIsoDate } from '~/utils/date'

defineProps<{ activePath: string }>()
const { recentArticles } = useBlog()
</script>

<style lang="scss" scoped>
@use '~/styles/variables' as *;
@use '~/styles/font-stacks' as *;
@use '~/styles/sidebar' as *;

.recent-posts-container {
  font-family: $font-sans;
}

h2 {
  @include sidebar-title;
}

.recent-list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  counter-reset: recent;
}

.recent-item {
  counter-increment: recent;
  display: flex;
  flex-direction: column;
  position: relative;
  padding: 10px 0 10px 32px;
  gap: 2px;
  border-bottom: 1px solid $rule;
  &:last-child { border-bottom: 0; }
  &::before {
    position: absolute;
    top: 12px;
    left: 0;
    content: counter(recent, decimal-leading-zero);
    color: $muted;
    font: 13px/1.5 $font-mono;
    padding-inline: 2px;
  }
  @media (min-width: $breakpoint-tablet) {
    &.current::before { background: $phosphor; color: $screen; }
    &.current a { color: $phosphor; }
  }
}

.recent-link {
  font-family: $font-sans;
  color: $paper;
  text-decoration: none;
  font-size: 14px;
  font-weight: 500;
  line-height: 1.54;
  
  &:hover {
    color: $phosphor;
    text-decoration: underline;
    text-underline-offset: .23em;
  }
}

.recent-date {
  font-size: 0.75em;
  color: $muted;
  font-family: $font-mono;
  line-height: 1.6;
}
</style>
