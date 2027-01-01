import type { Article } from '~/types'
import type { LocationQuery } from 'vue-router'
import { articleTags, useBlogWithExcerpts } from '~/composables/useBlog'
import { toIsoDate } from '~/utils/date'

const routes = {
  year: { path: '/blog', label: '全部归档', unit: '篇文章' },
  category: { path: '/categories', label: '全部分类', unit: '个分类' },
  tag: { path: '/tags', label: '全部标签', unit: '个标签' }
} as const

type Kind = keyof typeof routes
type Group = { name: string; posts: Article[] }

function groupBy(posts: Article[], kind: Kind): Group[] {
  const groups = new Map<string, Article[]>()
  for (const post of posts) {
    const keys = kind === 'tag' ? articleTags(post) : [kind === 'category' ? post.category : toIsoDate(post.date).slice(0, 4)]
    for (const key of new Set(keys)) {
      if (!key) continue
      const group = groups.get(key)
      if (group) group.push(post)
      else groups.set(key, [post])
    }
  }
  const output = Array.from(groups, ([name, items]) => ({ name, posts: items }))
  return kind === 'year' ? output : output.sort((a, b) => b.posts.length - a.posts.length)
}

export function useCatalog(kind: Kind) {
  const route = useRoute()
  const router = useRouter()
  const { articles, status, error, refresh } = kind === 'year' ? useBlog() : useBlogWithExcerpts()
  const info = routes[kind]
  // 静态页首屏没有查询参数，水合完成后再同步筛选。
  const mounted = ref(false)
  onMounted(() => { mounted.value = true })
  const query = computed<LocationQuery>(() => mounted.value && route.path.replace(/\/$/, '') === info.path ? route.query : {})
  const term = computed(() => {
    const value = query.value[kind]
    return typeof value === 'string' ? value : null
  })
  const month = computed(() => {
    const value = query.value.month
    return kind === 'year' && term.value && typeof value === 'string' && /^(0[1-9]|1[0-2])$/.test(value) ? value : null
  })
  if (kind === 'year') {
    watch(query, current => {
      if ('month' in current && !month.value) {
        void router.replace({ path: route.path, query: { ...current, month: undefined }, hash: route.hash })
      }
    })
  }
  function link(key: Kind, name?: string, selectedMonth?: string) {
    const target = routes[key].path
    if (key !== kind) return { path: target, query: { [key]: name } }
    const params = { ...query.value, [key]: name }
    if (kind === 'year') params.month = selectedMonth
    return { path: target, query: params }
  }
  const posts = computed(() => articles.value ?? [])
  const groups = computed(() => ({
    year: groupBy(posts.value, 'year'),
    category: groupBy(posts.value, 'category'),
    tag: groupBy(posts.value, 'tag')
  }))
  const selected = computed(() => term.value !== null)
  const results = computed(() => selected.value
    ? groups.value[kind].find(group => group.name === term.value)?.posts ?? []
    : posts.value)
  const filtered = computed(() => month.value
    ? results.value.filter(post => toIsoDate(post.date).slice(5, 7) === month.value)
    : results.value)
  const sort = useState('catalog-sort-' + kind, () => false)
  const search = useState('catalog-tag-search', () => '')
  const toggleSort = () => { sort.value = !sort.value }
  const setSearch = (value: string) => { search.value = value }
  const matches = computed(() => groups.value.tag.filter(group => group.name.toLowerCase().includes(search.value.trim().toLowerCase())))
  const total = computed(() => {
    if (selected.value) return filtered.value.length
    if (kind === 'tag') return matches.value.length
    return kind === 'year' ? posts.value.length : groups.value.category.length
  })
  const title = computed(() => {
    if (!selected.value) return info.label
    if (!term.value) return '空条件'
    if (kind !== 'year') return term.value
    return term.value + ' 年' + (month.value ? ' · ' + Number(month.value) + ' 月' : '')
  })
  const related = computed(() => groupBy(results.value, 'tag').filter(tag => kind !== 'tag' || tag.name !== term.value).slice(0, 12))
  const buckets = computed(() => {
    const allowed = new Map(matches.value.map(group => [group.name, group.posts.length]))
    const list = [...groups.value.category]
    const rest = posts.value.filter(post => !post.category)
    if (rest.length) list.push({ name: '', posts: rest })
    return list.map(({ name, posts: items }, index) => ({
      name, index,
      tags: groupBy(items, 'tag').filter(tag => allowed.has(tag.name)).map(tag => ({ name: tag.name, count: allowed.get(tag.name) }))
    })).filter(bucket => bucket.tags.length)
  })
  const sortLabel = computed(() => kind === 'year'
    ? (sort.value ? '最早在前' : '最新在前')
    : (sort.value ? '名称排序' : '篇数优先'))
  const emptyTitle = computed(() => {
    if (month.value) return '这个月没有文章'
    if (selected.value) return '该条件下没有文章'
    if (kind === 'tag' && search.value.trim()) return '没有匹配的标签'
    return kind === 'year' ? '暂时没有文章' : kind === 'tag' ? '暂无标签' : '暂无分类'
  })
  return reactive({
    kind, info, term, selected, month, groups, posts, results, filtered, total,
    title, related, buckets, search, setSearch, sort, toggleSort, sortLabel, emptyTitle, link, status, error, refresh
  })
}

export type CatalogModel = ReturnType<typeof useCatalog>
