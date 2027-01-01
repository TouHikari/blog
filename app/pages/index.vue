<script setup lang="ts">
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
  <div>
    <component :is="renderer" v-if="home" :value="home" />
    <div v-else>首页内容加载中...</div>
  </div>
</template>
