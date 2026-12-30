<script setup lang="ts">
import { useFeedProgress } from '~/composables/useFeedProgress'
import { useHeadingDepth } from '~/composables/useHeadingDepth'
import { provideHomeTags } from '~/composables/useHomeTags'
import { articleTags } from '~/composables/useBlog'

const { articles, recentArticles, status, error, refresh } = useBlog()
const activeTag = provideHomeTags()
const relatedPaths = computed(() => {
  const tag = activeTag.value
  return new Set(tag ? recentArticles.value.filter(article => articleTags(article).includes(tag)).map(article => article.path) : [])
})
const heading = useHeadingDepth()
const feed = ref<HTMLElement>()
const activePath = useFeedProgress(feed)
</script>

<template>
  <div class="container">
    <AppHeader />
    <main class="main-content">
      <div ref="heading" class="inner page-heading">
        <HomeTitle />
      </div>
      <div class="page-container">
        <div class="inner">
          <div ref="feed" class="page-content">
            <div class="page-home-slot">
              <slot />
            </div>
            <div class="page-blog">
              <div class="feed-heading">
                <h2>文章列表</h2>
                <NuxtLink v-if="articles?.length" to="/blog">全部归档 →</NuxtLink>
              </div>
              <p v-if="status === 'pending' && !articles" role="status">正在读取文章…</p>
              <SiteEmpty v-else-if="error" title="文章加载失败" action="重新加载" @reset="refresh()" />
              <SiteEmpty
                v-else-if="!articles?.length" title="还没有公开文章" action="关于我" to="/about"
                note="第一篇文章还在路上。可以先来认识一下我。"
              />
              <BlogList v-else :articles="articles" />
            </div>
          </div>
          <aside class="page-sidebar">
            <div class="sidebar-tools">
              <HomeRecentPosts v-if="articles?.length" :active-path="activePath" :related-paths="relatedPaths" />
              <HomeTagsCloud v-if="articles?.length" />
              <HomeLinks />
            </div>
          </aside>
        </div>
      </div>
      <ArtFeedPrint />
    </main>
    <AppFooter />
  </div>
</template>

<style scoped lang="scss">
@use '~/styles/variables' as *;
@use '~/styles/font-stacks' as *;

.container {
  --footer-link: #{$amber};
  --footer-underline: #{rgba($amber, .54)};
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  min-height: 100dvh;
}

.main-content {
  padding-top: $header-height;
  flex: 1;
}

.inner {
  display: flex;
  gap: 20px;
}

.page-container {
  position: relative;
  border-top: 1px solid $rule;
  padding-block: 1.8rem;
  overflow-wrap: break-word;

  .inner {
    display: grid;
    grid-template-columns: $page-columns;
    gap: 1.5rem var(--column-gap);
    align-items: start;
  }
}


.page-content {
  grid-column: 1;
  min-width: 0;
}

.page-sidebar {
  min-width: 0;
  @media (min-width: $breakpoint-tablet) {
    position: sticky;
    top: calc(var(--header-height) + 24px);
  }
}

.sidebar-tools {
  display: flex;
  flex-direction: column;
  gap: clamp(16px, 2.4vh, 32px);
  @media (min-width: $breakpoint-tablet) {
    max-height: calc(100dvh - var(--header-height) - 34px);
    padding-inline: 12px;
    margin-inline: -12px;
    overflow-y: auto;
    scrollbar-width: thin;
    scrollbar-color: $rule transparent;
    > * { flex: none; }
  }
}

.page-home-slot {
  font-size: .95rem;

  :deep(p) {
    margin: 0 0 .55em;
    line-height: 1.8;
    color: $paper;
  }

  :deep(strong) {
    font: 700 1rem/1.5 $font-mono;
    &::before { content: '> '; color: $home-accent; }
  }

  :deep(em) {
    font: .825rem $font-mono;
    margin-inline-start: .65em;
    color: $muted;
  }
}

.feed-heading {
  margin-top: 1.9rem;
  padding-bottom: .65rem;
  border-bottom: 1px solid $rule;
  display: flex;
  align-items: baseline;
  justify-content: space-between;

  h2 {
    margin: 0;
    font: 700 17px/1.7 $font-sans;

    &::before {
      content: '';
      display: inline-block;
      width: 15px;
      height: 12px;
      margin-right: 10px;
      background: repeating-linear-gradient(110deg, $home-accent 0 3px, transparent 3px 5px);
      color: $home-accent;
      font-family: $font-mono;
    }
  }

  a {
    font: 600 14px $font-sans;
    color: $amber;

    &:is(:hover, :focus-visible) {
      color: $sweep-bg;
      text-decoration: underline;
      text-underline-offset: 4px;
    }
  }
}

@media (max-width: #{$breakpoint-tablet - 1px}) {
  .page-container {
    padding-block: 1rem;

    .inner {
      grid-template-columns: minmax(0, 1fr);
      gap: 2rem;
    }
  }

}

@media (max-width: #{$breakpoint-mobile - 1px}) {
  .main-content {
    padding-top: $header-height-mobile;
  }

  .feed-heading {
    margin-top: .9rem;
  }
}
</style>
