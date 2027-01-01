<script setup lang="ts">
import type { Article } from '~/types'
import { useReadingRenderer } from '~/composables/useReadingRenderer'

const props = defineProps<{ article: Article }>()
const renderer = useReadingRenderer(() => props.article.excerptContent?.value)
</script>

<template>
  <div class="blog-excerpt reading-prose">
    <component :is="renderer" v-if="article.excerptContent" :value="article.excerptContent" />
    <p v-else>{{ article.description?.trim() ? article.description : '暂无摘要' }}</p>
  </div>
</template>
