<template>
  <div class="recent-posts-container" data-lock-container>
    <h2 data-lock-marked>最近文章</h2>
    <ul class="recent-list">
      <li v-for="article in recentArticles" :key="article.path" class="recent-item" data-lock-marked>
        <NuxtLink :to="article.path" class="recent-link">
          {{ article.title }}
        </NuxtLink>
        <span class="recent-date">{{ toIsoDate(article.date) }}</span>
      </li>
    </ul>
  </div>
</template>

<script lang="ts" setup>
import { toIsoDate } from '~/utils/date'

const { recentArticles } = useBlog()
</script>

<style lang="scss" scoped>
@use '~/styles/variables' as *;
@use '~/styles/font-stacks' as *;
@use '~/styles/sidebar' as *;

.recent-posts-container {
  font-family: $font-pixel;
  user-select: none;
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
  gap: .85rem;
}

.recent-item {
  display: flex;
  flex-direction: column;
}

.recent-link {
  font-family: $font-sans;
  color: $text-primary;
  text-decoration: none;
  font-size: 0.9em;
  transition: all 0.1s ease;
  
  &:hover {
    color: $phosphor;
  }
}

.recent-date {
  font-size: 0.75em;
  color: $muted;
  font-family: $font-mono;
  margin-top: 0.2em;
}
</style>
