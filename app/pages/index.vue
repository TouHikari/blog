<script setup lang="ts">
import avatar from '~/assets/author-avatar.svg?no-inline'
import { useReadingRenderer } from '~/composables/useReadingRenderer'

definePageMeta({
  layout: 'home'
})

// 仅首页的首屏主标题使用 Orbitron，其他页面可等到实际用字时再加载。
useHead({
  link: [
    { rel: 'preload', as: 'font', type: 'font/woff2', href: '/fonts/orbitron-latin-400-normal.woff2', crossorigin: 'anonymous' },
    { rel: 'preload', as: 'font', type: 'font/woff2', href: '/fonts/orbitron-latin-700-normal.woff2', crossorigin: 'anonymous' }
  ]
})

const { data: home } = await useAsyncData('home-content', async () => {
  return await queryCollection('content').path('/').first()
})
const renderer = useReadingRenderer(() => home.value?.body.value)

usePageSeo(
  home.value?.title || '[TouHikari@localhost ~]$',
  () => home.value?.description || '欢迎来到 TouHikari 的个人数字空间'
)
</script>

<template>
  <div v-if="home" class="welcome">
    <NuxtLink class="author" to="/about" aria-label="关于 TouHikari">
      <span><img :src="avatar" alt="" width="69" height="69"></span>
    </NuxtLink>
    <component :is="renderer" :value="home" />
  </div>
  <div v-else>首页内容加载中...</div>
</template>

<style scoped lang="scss">
@use '~/styles/variables' as *;

.welcome {
  --portrait: 69px;
  display: grid;
  grid-template-columns: var(--portrait) minmax(0, 1fr);
  column-gap: 22px;
  align-items: center;

  > :deep(div > p:last-child) { margin-bottom: 0; }
}

.author {
  display: grid;
  place-items: center;
  min-width: 44px;
  min-height: 44px;
  justify-self: center;
  border-radius: 50%;

  span {
    position: relative;
    box-sizing: border-box;
    width: var(--portrait);
    aspect-ratio: 1;
    border: 1px solid color-mix(in srgb, var(--paper) 22%, transparent);
    border-radius: 50%;
    img { border-radius: inherit; }

    &::after {
      content: '';
      position: absolute;
      right: 1px;
      bottom: 1px;
      width: 10px;
      height: 10px;
      background: var(--mint);
      box-shadow: 0 0 0 2px var(--screen);
      transform: rotate(45deg);
    }
  }

  &:is(:hover, :focus-visible) span { border-color: var(--mint); }
  &:focus-visible { outline: 2px solid var(--mint); outline-offset: 4px; }
}

@media (max-width: #{$breakpoint-desktop - 1px}) {
  .welcome {
    --portrait: 42px;
    column-gap: 12px;

    > :deep(div) {
      display: contents;
      > :first-child { margin-bottom: 0; }
      > :nth-child(2) { margin-top: 10px; }
      > :not(:first-child) { grid-column: 1 / -1; }
    }
  }
}

@media (max-width: 365px) {
  .welcome { --portrait: 36px; }
}
</style>
