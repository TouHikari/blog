<template>
  <div class="recent-posts-container">
    <h2><Icon name="mdi:history" aria-hidden="true" />最近文章</h2>
    <ol class="recent-list">
      <li
        v-for="article in recentArticles" :key="article.path" class="recent-item"
        :class="{ current: article.path === activePath, 'is-related': relatedPaths.has(article.path) }"
      >
        <NuxtLink :to="article.path" class="recent-link">
          <span class="recent-name">{{ article.title }}</span>
        </NuxtLink>
        <span class="recent-date">{{ toIsoDate(article.date) }}</span>
      </li>
    </ol>
  </div>
</template>

<script lang="ts" setup>
import { toIsoDate } from '~/utils/date'

defineProps<{ activePath: string; relatedPaths: ReadonlySet<string> }>()
const { recentArticles } = useBlog()
</script>

<style lang="scss" scoped>
@use '~/styles/variables' as *;
@use '~/styles/font-stacks' as *;
@use '~/styles/sidebar' as *;
@use '~/styles/link-sweep' as *;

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
    &.current:not(.is-related) a { color: $home-link; }
  }
  &.is-related a { color: $phosphor; }
}

.recent-link {
  pointer-events: none;
  overflow-wrap: anywhere;
  font-family: $font-sans;
  color: $paper;
  text-decoration: none;
  font-size: 14px;
  font-weight: 500;
  line-height: 1.54;

  &:is(:hover, :focus-visible) .recent-name { @include sweep-active; }
}

.recent-name {
  @include sweep-base;
  pointer-events: auto;
  cursor: pointer;
  transition: background-size .16s ease, color .18s ease;
}

@media (prefers-reduced-motion: no-preference) {
  html:not(.no-art) .recent-link {
    transition: transform .18s cubic-bezier(.22, .8, .3, 1);
    &:is(:hover, :focus-visible) { transform: translateX(5px); }
  }
}

.recent-date {
  font-size: 0.75em;
  color: $home-recent-date;
  font-family: $font-mono;
  line-height: 1.6;
}
</style>
