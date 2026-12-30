<script setup lang="ts">
import { highlightSegments } from '~/composables/useSearch'
defineProps<{ text: string, query: string }>()
</script>

<template>
  <template v-for="(part, index) in highlightSegments(text, query)" :key="index">
    <mark v-if="part.hit">{{ part.text }}</mark><template v-else>{{ part.text }}</template>
  </template>
</template>
