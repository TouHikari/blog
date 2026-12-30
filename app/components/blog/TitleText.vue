<script lang="ts">
let segmenter: Intl.Segmenter | undefined
</script>

<script setup lang="ts">
const props = defineProps<{ text: string }>()
const mounted = ref(false)

// 两端的 ICU 词典可能不同，水合前保留相同的原文。
onMounted(() => {
  if (typeof Intl.Segmenter !== 'function') return
  segmenter ??= new Intl.Segmenter('zh-CN', { granularity: 'word' })
  mounted.value = true
})

const parts = computed(() => mounted.value && segmenter
  ? Array.from(segmenter.segment(props.text), ({ segment }) => segment)
  : [props.text])
</script>

<template>
  <template v-for="(part, index) in parts" :key="index">
    <span v-if="mounted && /^\p{Script=Han}{2,6}$/u.test(part)" class="word">{{ part }}</span>
    <template v-else>{{ part }}</template>
  </template>
</template>

<style scoped>
.word { white-space: nowrap; }
</style>
