<script setup lang="ts">
import type { CatalogModel } from '~/composables/useCatalog'

const { model } = defineProps<{ model: CatalogModel }>()
type Section = 'year' | 'category' | 'tag' | 'recent'
const sections = computed<Section[]>(() => {
  const { kind, selected } = model
  if (kind === 'year') return ['year', 'category', 'tag']
  if (kind === 'category') return selected ? ['category', 'tag'] : ['tag', 'year']
  return selected ? ['tag', 'category', 'year'] : ['category', 'recent']
})
const titles = computed(() => ({
  year: '按年份浏览',
  category: model.kind === 'category' ? '切换分类' : '按分类浏览',
  tag: model.kind !== 'year' && model.selected ? '关联标签' : '常用标签',
  recent: '最近文章'
}))
const tags = computed(() => model.kind === 'year' ? model.groups.tag.slice(0, 12) : model.related)
const maximum = computed(() => ({
  category: model.groups.category[0]?.posts.length || 1,
  year: model.groups.year.reduce((max, row) => Math.max(max, row.posts.length), 1)
}))
const icons = { year: 'mdi:calendar-month-outline', category: 'mdi:folder-outline', tag: 'mdi:tag-outline', recent: 'mdi:history' }
</script>

<template>
  <div class="catalog-rail">
    <template v-for="key in sections" :key="key">
      <section v-if="key !== 'tag' || tags.length">
        <h2>
          <Icon :name="icons[key]" aria-hidden="true" />{{ titles[key] }}
          <NuxtLink v-if="key === 'tag'" :to="model.link('tag')">全部 →</NuxtLink>
        </h2>
        <div v-if="key === 'tag'" class="catalog-chips">
          <UiTag v-for="tag in tags" :key="tag.name" :to="model.link('tag', tag.name)">
            {{ tag.name }} <small>{{ tag.posts.length }}</small>
          </UiTag>
        </div>
        <div v-else-if="key === 'recent'">
          <NuxtLink v-for="(post, index) in model.posts.slice(0, 5)" :key="post.path" class="rail-item" :to="post.path">
            <small>0{{ index + 1 }}</small>{{ post.title }}
          </NuxtLink>
        </div>
        <div v-else>
          <NuxtLink v-if="key === model.kind" :to="model.link(key)" class="rail-item">
            {{ key === 'year' ? '全部年份' : '全部分类' }}
          </NuxtLink>
          <NuxtLink
            v-for="group in key === 'year' ? model.groups.year : model.groups.category" :key="group.name" class="rail-item"
            :to="model.link(key, group.name)" :aria-current="key === model.kind && model.term === group.name ? 'true' : undefined"
          >
            <span>{{ group.name }}</span>
            <i aria-hidden="true"><b :style="{ width: group.posts.length / (key === 'year' ? maximum.year : maximum.category) * 100 + '%' }" /></i>
            <small>{{ group.posts.length }} 篇</small>
          </NuxtLink>
        </div>
      </section>
    </template>
  </div>
</template>
