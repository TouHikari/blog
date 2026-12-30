<template>
  <div v-if="tags.length" class="tags-cloud-container">
    <h2>
      <Icon name="mdi:tag-outline" aria-hidden="true" />标签云
      <NuxtLink to="/tags">全部 {{ tags.length }} 个标签 →</NuxtLink>
    </h2>
    <div class="tags-cloud">
      <UiTag
        v-for="tag in tags.slice(0, limit)"
        :key="tag.name"
        :to="{ path: '/tags', query: { tag: tag.name } }"
        class="tag-item"
      >
        {{ tag.name }}
      </UiTag>
      <UiTag
        v-if="tags.length > limit" clickable :aria-expanded="open" :aria-label="open ? '收起额外标签' : '展开其余标签'"
        class="more" :aria-controls="extraId" @click="open = !open"
      >
        {{ open ? '收起' : '+' + (tags.length - limit) }}
      </UiTag>
    </div>
    <UiCollapse v-if="tags.length > limit" :id="extraId" :open="open">
      <div class="tags-cloud extra">
        <UiTag
          v-for="tag in tags.slice(limit)"
          :key="tag.name"
          :to="{ path: '/tags', query: { tag: tag.name } }"
          class="tag-item"
        >
          {{ tag.name }}
        </UiTag>
      </div>
    </UiCollapse>
  </div>
</template>

<script lang="ts" setup>
const { tags } = useBlog()
const open = ref(false)
const limit = 9
const extraId = useId()
</script>

<style lang="scss" scoped>
@use '~/styles/variables' as *;
@use '~/styles/font-stacks' as *;
@use '~/styles/sidebar' as *;

.tags-cloud-container h2 a {
  order: 1;
  font: 400 12px $font-sans;
  color: $phosphor;
  &:is(:hover, :focus-visible) {
    text-decoration: underline;
    text-underline-offset: 4px;
  }
}
.more {
  min-width: 4em;
  justify-content: center;
  &:not(.is-primary) { color: $phosphor; background: $home-more-bg; }
}

h2 {
  @include sidebar-title(0);
}

.tags-cloud {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
  align-items: center;
  padding-top: 14px;
  &.extra { padding-top: 7px; }
}
</style>
