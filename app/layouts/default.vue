<script setup lang="ts">
import ContentAlert from '~/components/content/Alert.vue'

const route = useRoute()
// 页面可通过 definePageMeta({ hideLicense: true }) 隐藏版权提示
const showLicense = computed(() => route.meta.hideLicense !== true)
</script>

<template>
  <div class="container">
    <AppHeader />
    <main class="main-content">
      <div class="inner">
        <BlogTitle />
      </div>
      <div class="content-container">
        <div class="inner">
          <div class="content-prose">
            <slot />
            <br>
            <ContentAlert v-if="showLicense" type="info">
              本文采用 <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">知识共享署名-相同方式共享 4.0 国际许可协议</a> 进行许可。
            </ContentAlert>
          </div>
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
  flex: 1;
  padding-top: $header-height;

  @media (max-width: #{$breakpoint-mobile - 1px}) {
    padding-top: $header-height-mobile;
  }
}

.inner {
  flex-direction: column;
}

.content-container {
  border-top: 1px solid $rule;
  padding: 2rem 0;
  position: relative;

  &::before, &::after {
    display: block;
    text-align: center;
    font: .78rem $font-mono;
    color: $muted;
  }

  &::before {
    content: '=== Content begins here ===';
  }

  &::after {
    content: '=== Content ends here ===';
  }
}

.content-prose {
  width: 100%;
  min-width: 0;
  padding: 1em 0 2em 0;
  text-align: justify;
  text-justify: inter-ideograph;
  overflow-wrap: break-word;

  @media (min-width: $breakpoint-tablet) {
    width: calc((100% - var(--column-gap)) * 5 / 7);
  }
}
</style>
