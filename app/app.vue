<script setup lang="ts">
import { SITE_TITLE } from '~/utils/constants'

const route = useRoute()
const { public: { siteUrl } } = useRuntimeConfig()
const canonical = computed(() => siteUrl + (route.path === '/' ? '' : route.path.replace(/\/$/, '')))
const sections: Record<string, string> = {
  '/blog': '文章归档',
  '/categories': '文章分类',
  '/tags': '标签索引',
  '/about': '关于我'
}
const socialTitle = computed(() => sections[route.path] || SITE_TITLE)

useSeoMeta({ ogUrl: canonical, ogTitle: socialTitle, twitterTitle: socialTitle })
useHead(() => ({ link: [{ rel: 'canonical', href: canonical.value }] }))

// titleTemplate 必须在运行时注册：nuxt.config 静态 head 中的函数会在构建序列化时丢失
useHead({
  titleTemplate: (title?: string): string =>
    title && title !== SITE_TITLE ? `${title} | TouHikari.top` : title || SITE_TITLE
})
</script>

<template>
  <div>
    <NuxtLoadingIndicator color="var(--mint)" :height="2" />
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
  </div>
</template>
