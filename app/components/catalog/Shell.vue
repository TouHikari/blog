<script setup lang="ts">
import type { CatalogModel } from '~/composables/useCatalog'

const { model } = defineProps<{ model: CatalogModel }>()
const input = ref<HTMLInputElement>()
const search = computed({ get: () => model.search, set: value => model.setSearch(value) })
const listing = computed(() => model.kind === 'year' || !model.selected)
const filtering = computed(() => model.kind === 'tag' && !!model.search.trim() && !model.selected)
const action = computed(() => model.selected ? model.info.label : filtering.value ? '清空筛选' : '返回首页')
const router = useRouter()
const target = computed(() => filtering.value ? undefined : model.selected ? router.resolve(model.link(model.kind)).fullPath : '/')
const note = computed(() => {
  if (filtering.value) return '试试更短的关键词，或清空筛选查看全部标签。'
  if (model.month) return '换一个月份，或返回归档查看所有年份。'
  if (model.selected) return '请检查链接，或返回' + model.info.label + '。'
  return '可以返回首页，或搜索文章。'
})

function reset() {
  model.setSearch('')
  input.value?.focus()
}
</script>

<template>
  <PageColumns>
    <div class="catalog">
      <div class="catalog-bar">
        <h2>{{ model.title }}</h2>
        <small>{{ model.total }} {{ model.selected ? '篇' : model.info.unit }}</small>
        <label v-if="model.kind === 'tag' && listing" class="catalog-search">
          <Icon name="mdi:magnify" aria-hidden="true" />
          <input ref="input" v-model="search" type="search" aria-label="查找标签" placeholder="查找标签">
        </label>
        <button
          v-else-if="listing" type="button" class="catalog-sort" data-lock-marked
          :aria-label="model.sortLabel + '，切换排序'" @click="model.toggleSort"
        >
          <Icon name="mdi:swap-vertical" aria-hidden="true" />{{ model.sortLabel }}
        </button>
        <NuxtLink v-if="model.selected" class="catalog-reset" :to="model.link(model.kind)">
          <Icon name="mdi:close" aria-hidden="true" />{{ model.info.label }}
        </NuxtLink>
      </div>
      <p v-if="model.status === 'pending' && !model.posts.length" role="status">正在读取文章…</p>
      <SiteEmpty v-else-if="model.error" title="文章加载失败" action="重新加载" @reset="model.refresh()" />
      <SiteEmpty
        v-else-if="!model.total" :title="model.emptyTitle" :action="action"
        :note="note" :search="!filtering" :to="target" @reset="reset"
      />
      <slot v-else-if="listing" />
      <BlogQueryResult v-else :key="model.term ?? ''" :model="model" :articles="model.results" />
    </div>
    <template #aside>
      <CatalogRail v-if="model.posts.length" :model="model" />
    </template>
  </PageColumns>
</template>

<style lang="scss">
@use '~/styles/catalog';
</style>
