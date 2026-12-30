<script setup lang="ts">
import { useCatalog } from '~/composables/useCatalog'
import { toIsoDate } from '~/utils/date'

definePageMeta({
  hideLicense: true
})

usePageSeo('文章分类', '按主题浏览 TouHikari 的文章，查看各分类的文章数量、最近更新和文章摘要。')
const catalog = useCatalog('category')
const categories = computed(() => {
  const data = catalog.groups.category.map(({ name, posts }, index) => ({
    name, index, latest: posts[0], count: posts.length
  }))
  return catalog.sort ? data.sort((a, b) => a.name.localeCompare(b.name, 'zh-CN', { numeric: true, sensitivity: 'base' })) : data
})
</script>

<template>
  <CatalogShell :model="catalog">
    <div class="category-list">
      <section v-for="category in categories" :key="category.name" class="category-item">
        <CatalogCover :key="category.index" :index="category.index" />
        <h3 class="catalog-heading">
          <NuxtLink :to="catalog.link('category', category.name)" class="category-name">
            {{ category.name }} <span aria-hidden="true">↗</span>
          </NuxtLink>
          <small>{{ category.count }} 篇</small>
        </h3>
        <div v-if="category.latest" class="category-latest">
          <small>最新文章 · <time :datetime="toIsoDate(category.latest.date)">{{ toIsoDate(category.latest.date) }}</time></small>
          <NuxtLink :to="category.latest.path" class="catalog-title">{{ category.latest.title }}</NuxtLink>
        </div>
      </section>
    </div>
  </CatalogShell>
</template>

<style scoped lang="scss">
@use '~/styles/variables' as *;
@use '~/styles/font-stacks' as *;


.category-list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 24px;
  padding-top: 24px;
}

.category-item {
  min-width: 0;
  border: 1px solid var(--line);
  border-radius: 5px;
  overflow: hidden;
  background: var(--panel);

  &:focus-within, &:hover { border-color: var(--hot); }
  .catalog-heading { padding: 16px 19px 0; }
}

.category-name {
  font: 700 20px/1.4 var(--mono);
  color: var(--mint);
  overflow-wrap: anywhere;
  transition: color 0.1s ease;

  &:hover { color: var(--paper); }
}

.category-latest {
  padding: 10px 19px 21px;

  small { display: block; margin: 0 0 8px; }
  .catalog-title { font-size: 18px; }
}

@media (max-width: 650px) {
  .category-list { grid-template-columns: minmax(0, 1fr); gap: 16px; }
}
</style>
