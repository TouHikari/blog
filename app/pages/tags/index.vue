<script setup lang="ts">
import { useCatalog } from '~/composables/useCatalog'

definePageMeta({
  hideLicense: true
})

usePageSeo('标签索引', '在 TouHikari 的博客中查找标签，沿着同一技术、工具或话题阅读相关的文章。')
const catalog = useCatalog('tag')
</script>

<template>
  <CatalogShell :model="catalog">
    <section v-for="bucket in catalog.buckets" :key="bucket.name" class="tag-group">
      <h3 class="catalog-heading">
        <span>{{ String(bucket.index + 1).padStart(2, '0') }}</span>
        <NuxtLink v-if="bucket.name" :to="catalog.link('category', bucket.name)">
          {{ bucket.name }} <span aria-hidden="true">↗</span>
        </NuxtLink>
        <span v-else>其他</span>
        <small>{{ bucket.tags.length }} 个标签</small>
      </h3>
      <div class="tags-cloud">
        <UiTag v-for="tag in bucket.tags" :key="tag.name" :to="catalog.link('tag', tag.name)">
          {{ tag.name }} <small>{{ tag.count }}</small>
        </UiTag>
      </div>
    </section>
  </CatalogShell>
</template>

<style scoped lang="scss">
@use '~/styles/variables' as *;
@use '~/styles/font-stacks' as *;

.tag-group {
  border-bottom: 1px solid var(--line);
  padding-block: 24px;
}

.catalog-heading {
  a { font: 700 20px/1.5 var(--mono); color: var(--paper); }
  a:hover, a span { color: var(--mint); }
  > span:first-child { color: var(--hot); font: 14px var(--mono); }
}

.tags-cloud {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  margin-top: 14px;
}

</style>
