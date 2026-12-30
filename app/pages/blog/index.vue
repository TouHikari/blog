<script setup lang="ts">
import { articleTags } from '~/composables/useBlog'
import { useCatalog } from '~/composables/useCatalog'
import { toIsoDate } from '~/utils/date'

definePageMeta({
  hideLicense: true
})

usePageSeo('文章归档', '按年份和月份浏览 TouHikari 的全部公开文章，回看技术探索、项目实践和个人随笔。')
const catalog = useCatalog('year')
const years = computed(() => {
  const groups = catalog.groups.year.filter(row => !catalog.selected || row.name === catalog.term)
  if (catalog.sort) groups.reverse()
  return groups.map(({ name, posts }) => {
    const counts = new Map<string, number>()
    for (const post of posts) {
      const month = toIsoDate(post.date).slice(5, 7)
      counts.set(month, (counts.get(month) ?? 0) + 1)
    }
    const rows = catalog.month ? catalog.filtered : posts
    return {
      name,
      count: posts.length,
      months: Array.from({ length: 12 }, (_, index) => {
        const value = String(index + 1).padStart(2, '0')
        return { value, label: index + 1 + '月', count: counts.get(value) ?? 0 }
      }),
      rows: catalog.sort ? [...rows].reverse() : rows
    }
  })
})
</script>

<template>
  <CatalogShell :model="catalog">
    <section v-for="year in years" :id="'year-' + year.name" :key="year.name" class="archive-year">
      <div v-if="!catalog.selected" class="year-title">
        <NuxtLink :to="catalog.link('year', year.name)">{{ year.name }}</NuxtLink>
        <small>{{ year.count }} 篇</small>
      </div>
      <nav class="archive-months" :aria-label="year.name + ' 年按月查看'">
        <template v-for="month in year.months" :key="month.value">
          <NuxtLink
            v-if="month.count" :to="catalog.link('year', year.name, catalog.month === month.value ? undefined : month.value)"
            :aria-current="month.value === catalog.month ? 'true' : undefined"
            :aria-label="year.name + ' 年 ' + month.label + '，' + month.count + ' 篇'"
          >
            {{ month.label }}<b>{{ month.count }}</b>
          </NuxtLink>
          <span v-else>{{ month.label }}</span>
        </template>
      </nav>
      <div v-for="post in year.rows" :key="post.path" class="entry-item">
        <time :datetime="toIsoDate(post.date)">{{ toIsoDate(post.date).slice(5).replace('-', '.') }}</time>
        <div>
          <NuxtLink :to="post.path" class="catalog-title">{{ post.title }}</NuxtLink>
          <div class="catalog-meta">
            <NuxtLink v-if="post.category" :to="catalog.link('category', post.category)" class="catalog-cat">{{ post.category }}</NuxtLink>
            <NuxtLink v-for="tag in [...new Set(articleTags(post))].slice(0, 3)" :key="tag" :to="catalog.link('tag', tag)">#{{ tag }}</NuxtLink>
          </div>
        </div>
      </div>
    </section>
  </CatalogShell>
</template>

<style scoped lang="scss">
@use '~/styles/variables' as *;
@use '~/styles/font-stacks' as *;


.archive-year {
  margin-top: 1.5em;
}

.year-title {
  display: flex;
  align-items: baseline;
  gap: 14px;
  margin-bottom: 12px;

  a { font: 800 34px/1.3 var(--news); color: var(--paper); }
  a:hover { color: var(--mint); }
}

.archive-months {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  gap: 5px;
  margin-bottom: 12px;

  a, span {
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    border-radius: 4px;
    background: var(--panel);
    font: 12px/1.35 var(--mono);
    padding: 6px;
    min-height: 54px;
    color: var(--muted);
  }

  a {
    background: var(--tag);
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--mint) 35%, transparent);
    color: var(--mint);

    &:hover, &[aria-current] { background: var(--mint); color: var(--screen); }
  }

  b { align-self: end; margin-top: auto; font-size: 17px; }
}

.entry-item {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: 16px;
  padding: 18px 0;
  border-bottom: 1px solid var(--line);

  time { padding-top: 5px; color: var(--muted); font: 13px/1.6 var(--mono); }
  .catalog-meta { margin-top: 6px; }
}

@media (max-width: 767px) {
  .archive-months { grid-template-columns: repeat(6, minmax(0, 1fr)); }
  .entry-item { gap: 10px; }
  .archive-months :is(a, span) { padding: 5px; }
}
</style>
