<script setup lang="ts">
import type { Article } from '~/types'
import '~/styles/_reader.scss'

const MathContent = defineAsyncComponent(() => import('./MathContent.vue'))
const props = defineProps<{ article: Article }>()
provide('articleNotes', true)

function hasFormula(node: unknown): boolean {
  if (!Array.isArray(node)) return false
  if (node[0] === 'span' && node[1]?.className?.includes('katex')) return true
  return node.some(hasFormula)
}

const needsMath = computed(() => hasFormula(props.article.excerptContent?.value))
</script>

<template>
  <div class="blog-excerpt reading-prose">
    <MathContent v-if="article.excerptContent && needsMath" :value="article.excerptContent" />
    <ContentRenderer v-else-if="article.excerptContent" :value="article.excerptContent" />
    <p v-else>{{ article.description || '暂无摘要' }}</p>
  </div>
</template>
