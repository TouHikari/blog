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
  font-family: $font-sans;
  font-weight: 500;
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  font-size: .82rem;
  line-height: 1.5;
  min-height: 27px;
  gap: .45em;
  max-width: 100%;
  overflow-wrap: anywhere;
  text-align: left;
  color: $tag-text;
  border: 1px solid transparent;
  border-radius: 20px;
  padding: 3px 11px;
  background: $tag-bg;
  transition: color .15s, background-color .15s, border-color .15s;
  :deep(small) { color: inherit; opacity: .76; font-family: $font-mono; }

  &.link,
  &.interactive {
    cursor: pointer;
  }

  &:is(.link, .interactive):is(:hover, :focus-visible) {
    background: $amber;
    color: $screen;
  }

  &.active, &[aria-current=true] {
    color: $screen;
    background: $phosphor;
  }
}
</style>
