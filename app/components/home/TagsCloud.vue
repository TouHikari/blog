<template>
  <div v-if="tags.length" class="tags-cloud-container">
    <h2>
      <Icon name="mdi:tag-outline" aria-hidden="true" />标签云
      <NuxtLink to="/tags">全部 {{ tags.length }} 个标签 →</NuxtLink>
    </h2>
    <div class="tags-cloud">
      <UiTag
        v-for="tag in visible"
        :key="tag.name"
        :to="{ path: '/tags', query: { tag: tag.name } }"
        class="tag-item"
      >
        {{ tag.name }}
      </UiTag>
      <UiTag
        v-if="tags.length > limit" clickable :aria-expanded="open" :aria-label="open ? '收起额外标签' : '展开其余标签'"
        class="more" @click="open = !open"
      >
        {{ open ? '收起' : '+' + (tags.length - limit) }}
      </UiTag>
    </div>
  </div>
</template>

<script lang="ts" setup>
const { tags } = useBlog()
const open = ref(false)
const limit = 9
const visible = computed(() => open.value ? tags.value : tags.value.slice(0, limit))
</script>

<style lang="scss" scoped>
@use '~/styles/variables' as *;
@use '~/styles/font-stacks' as *;
@use '~/styles/sidebar' as *;

.tags-cloud-container h2 a {
  order: 1;
  font: 400 12px $font-sans;
  color: $ink;
  &:hover { color: $phosphor; }
}
.more { color: $phosphor; }

h2 {
  @include sidebar-title(0);
}

.tags-cloud {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
  align-items: center;
  padding-top: 14px;
}
</style>
