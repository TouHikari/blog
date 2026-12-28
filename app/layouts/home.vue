<script setup lang="ts">

</script>

<template>
  <div class="container">
    <AppHeader />
    <main class="main-content">
      <div class="inner">
        <HomeTitle />
      </div>
      <div class="page-container">
        <div class="inner">
          <HomeSearch class="page-search" />
          <div class="page-content">
            <div class="page-home-slot">
              <slot />
            </div>
            <div class="page-blog">
              <div class="feed-heading">
                <h2>文章列表</h2>
                <NuxtLink to="/blog">全部归档 →</NuxtLink>
              </div>
              <BlogList />
            </div>
          </div>
          <aside class="page-sidebar">
            <HomeRecentPosts />
            <HomeTagsCloud />
            <HomeLinks />
          </aside>
        </div>
      </div>
    </main>
    <AppFooter />
  </div>
</template>

<style scoped lang="scss">
@use '~/styles/variables' as *;
@use '~/styles/font-stacks' as *;

.container {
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
  border-top: 1px solid $rule;
  padding-block: 1.5rem;
  overflow-wrap: break-word;

  .inner {
    display: grid;
    grid-template-columns: minmax(0, 5fr) minmax(0, 2fr);
    grid-template-rows: auto 1fr;
    gap: 1.5rem clamp(2rem, 5vw, 5rem);
  }
}

.page-search {
  grid-column: 2;
}

.page-content {
  grid-column: 1;
  grid-row: 1 / span 2;
  min-width: 0;
}

.page-sidebar {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2rem;
}

.page-home-slot {
  font-size: .95rem;

  :deep(p) {
    margin: .3em 0;
  }

  :deep(strong) {
    font: 700 1rem/1.5 $font-mono;
  }

  :deep(em) {
    font: .875rem $font-mono;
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
    font: 600 1rem/1.7 $font-cyber;

    &::before {
      content: '// ';
      color: $phosphor;
      font-family: $font-mono;
    }
  }

  a {
    font: .875rem $font-mono;
    color: $muted;

    &:hover {
      color: $phosphor;
    }
  }
}

@media (max-width: #{$breakpoint-tablet - 1px}) {
  .page-container {
    padding-block: 1rem;

    .inner {
      display: flex;
      gap: 1rem;
    }
  }

  .page-search :deep(h2) {
    display: none;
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
