<script setup lang="ts">
import { SITE_TITLE } from '~/utils/constants'
import { normalizeRoutePath } from '~/utils/routePath'

if (import.meta.client) void import('~/styles/noto.css')

const route = useRoute()
const { public: { siteUrl } } = useRuntimeConfig()
const canonical = computed(() => siteUrl + (route.path === '/' ? '' : normalizeRoutePath(route.path)))

useSeoMeta({ ogUrl: canonical })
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
