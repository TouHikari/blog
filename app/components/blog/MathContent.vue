<script setup lang="ts">
import 'katex/dist/katex.min.css'

defineProps<{ value: Record<string, unknown> }>()
</script>

<template>
  <ContentRenderer :value="value" />
</template>
