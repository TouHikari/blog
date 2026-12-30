import { normalizeRoutePath } from '~/utils/routePath'

type RouteBoundTitle = {
  path: string
  value: string
}

export const usePageTitle = () => {
  const route = useRoute()
  const currentPath = computed(() => normalizeRoutePath(route.path))
  const customTitle = useState<RouteBoundTitle | null>('page-custom-title', () => null)

  const titleMap: Record<string, string> = {
    '/': 'Home',
    '/about': '[:INIT_USER/TouHikari]',
    '/blog': '[SYS_ARCHIVES]',
    '/categories': '[:METADATA_INDEX]',
    '/tags': '[TAG_CLOUD]'
  }

  const title = computed(() => {
    const path = currentPath.value
    if (customTitle.value?.path === path) {
      return customTitle.value.value
    }

    if (titleMap[path]) {
      return titleMap[path]
    }

    if (path.startsWith('/blog/')) {
      const slugPart = path.split('/').filter(Boolean).slice(1).join('/')
      return decodeURIComponent(slugPart || 'Blog Post')
    }

    return 'Page'
  })

  const setTitle = (newTitle: string) => {
    customTitle.value = {
      path: currentPath.value,
      value: newTitle
    }
  }

  const clearTitle = () => {
    customTitle.value = null
  }

  // 仅清除已不属于新路由的标题：生产构建下 setTitle 可能先于 _route 同步（page:finish）执行，
  // 无条件清除会把刚设置的标题误删
  watch(currentPath, (newPath) => {
    if (customTitle.value && customTitle.value.path !== newPath) {
      clearTitle()
    }
  })

  return {
    title,
    setTitle,
    clearTitle
  }
}
