<template>
  <NuxtLink v-if="to" :to="to" class="blog-tag link" :class="{ active }">
    <slot />
  </NuxtLink>
  <button v-else-if="clickable" type="button" class="blog-tag interactive" :class="{ active }" @click="emit('click')">
    <slot />
  </button>
  <span v-else class="blog-tag" :class="{ active }">
    <slot />
  </span>
</template>

<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router'

defineProps<{
  to?: RouteLocationRaw
  clickable?: boolean
  active?: boolean
}>()

const emit = defineEmits<{
  (e: 'click'): void
}>()
</script>

<style scoped lang="scss">
@use '~/styles/font-stacks' as *;
@use '~/styles/variables' as *;

.blog-tag {
  font-family: $font-mono;
  display: inline-flex;
  align-items: center;
  font-size: .82rem;
  line-height: 1.5;
  min-height: 24px;
  max-width: 100%;
  overflow-wrap: anywhere;
  text-align: left;
  color: $muted;
  border: 0;
  padding: 0;
  background: none;

  &::before {
    content: '#';
    color: $rose;
    margin-right: .15em;
    opacity: .88;
  }

  &.link,
  &.interactive {
    cursor: pointer;
  }

  &:hover, &.active {
    color: $paper;
    text-decoration: underline;
    text-decoration-color: $rose;
    text-underline-offset: .22em;
  }

  &.active {
    color: $amber;
  }
}
</style>
