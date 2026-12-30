<template>
  <NuxtLink v-if="to" :to="to" class="blog-tag link" :class="{ active }" v-bind="homeTag">
    <slot />
  </NuxtLink>
  <button v-else-if="clickable" type="button" class="blog-tag interactive" :class="{ active }" v-bind="homeTag" @click="emit('click')">
    <slot />
  </button>
  <span v-else class="blog-tag" :class="{ active }">
    <slot />
  </span>
</template>

<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router'
import { useHomeTag } from '~/composables/useHomeTags'

const props = defineProps<{
  to?: RouteLocationRaw
  clickable?: boolean
  active?: boolean
}>()

const homeTag = useHomeTag(() => {
  const tag = typeof props.to === 'object' ? props.to.query?.tag : undefined
  return typeof tag === 'string' ? tag : undefined
})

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

  &:where(:not(.home-tag)):is(.link, .interactive):is(:hover, :focus-visible) {
    background: $amber;
    color: $screen;
  }

  &.home-tag:where(.link) {
    color: $home-tag-text;
    background: $home-tag-bg;
  }

  &.active, &[aria-current=true] {
    color: $screen;
    background: $phosphor;
  }

  &.home-tag.is-primary {
    background: $phosphor;
    color: $tag-hover-text;
  }

  &.home-tag.is-related {
    color: $phosphor;
    background: color-mix(in srgb, $tag-related 11%, $screen);
    box-shadow: inset 0 0 0 1px $phosphor;
  }
}
</style>
