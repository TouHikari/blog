<script lang="ts" setup>
import type { MinimarkElement, MinimarkNode } from '@nuxt/content'
import avatar from '~/assets/author-avatar.svg?no-inline'

const { data: about } = await useAsyncData('about-content', async () => {
  return await queryCollection('content').path('/about').first()
})

usePageSeo('关于我', () => about.value?.description || '认识 TouHikari，了解这个名字的由来、我写代码的经历、对终端美学的偏爱和联系方式。')

const captions = new Map([
  ['user-identity', '名字里的光'],
  ['mission-parameters', '动手写代码'],
  ['interface-aesthetics', '为什么是终端'],
  ['contact-protocol', '联系我']
])

function contacts(list: MinimarkElement) {
  const rows: { icon: string; href: string; account: string; label: string }[] = []
  for (const item of list.slice(2)) {
    if (typeof item === 'string' && !item.trim()) continue
    if (!Array.isArray(item) || item[0] !== 'li') return []
    const children = item.slice(2).flatMap(child => Array.isArray(child) && child[0] === 'p' ? child.slice(2) : [child])
    const label = children.find(child => typeof child === 'string' && child.trim())
    const elements = children.filter((node): node is MinimarkElement => Array.isArray(node))
    const icon = elements.find(child => child[0].toLowerCase() === 'icon')?.[1].name
    const link = elements.find(child => child[0] === 'a')
    const href = link?.[1].href
    const account = link?.[2]
    if (typeof label !== 'string' || typeof icon !== 'string' || typeof href !== 'string' || typeof account !== 'string') return []
    if (!/^(https:\/\/|mailto:)/.test(href)) return []
    rows.push({ icon, href, account, label: label.replaceAll('::', '').trim() })
  }
  return rows
}

// 在原有段落之间插入目录和日志控件，未识别的 Markdown 节点仍交给 ContentRenderer。
const documentParts = computed(() => {
  const source = about.value?.body
  if (source?.type !== 'minimark') return null
  const sections: { id: string; caption: string; title: string }[] = []
  const rows: ReturnType<typeof contacts> = []
  const before: MinimarkNode[] = []
  const after: MinimarkNode[] = []
  let section = ''
  for (const node of source.value) {
    const target = rows.length ? after : before
    if (typeof node === 'string') {
      target.push(node)
      continue
    }
    const [tag, attrs, text] = node
    const previous = target.at(-1)
    if (section === 'user-identity' && tag === 'p' && Array.isArray(previous) && previous[1].class === 'greeting') {
      const portrait: MinimarkElement = ['img', { src: avatar, alt: '', width: 84, height: 84, __ignoreMap: '' }]
      target[target.length - 1] = ['div', { class: 'introduction' }, portrait, ['div', {}, previous, node]]
      continue
    }
    if (tag === 'h2' && typeof attrs.id === 'string' && typeof text === 'string' && node.length === 3) {
      section = attrs.id
      const title = text.replaceAll('::', '').trim()
      const caption = captions.get(section) ?? title
      sections.push({ id: section, caption, title })
      // ProseH2 默认自行嵌套锚点，保留原 id 并只输出一个链接，避免浏览器纠正嵌套 a 影响水合。
      const link: MinimarkElement = ['a', { href: '#' + section, __ignoreMap: '' }, caption]
      if (caption !== title) link.push(['small', {}, title])
      target.push(['h2', { ...attrs, __ignoreMap: '' }, link])
      continue
    }
    if (section === 'contact-protocol' && tag === 'ul' && !rows.length) {
      rows.push(...contacts(node))
      if (rows.length) continue
    }
    if (tag === 'pre' && attrs.language === 'bash' && typeof attrs.code === 'string') {
      const code = attrs.code.trimEnd()
      if (code.startsWith('[touhikari@localhost]') || code.includes('[LOG_END]')) {
        const start = code.startsWith('[touhikari@localhost]')
        target.push(['details', { class: 'session-log', open: true },
          ['summary', {}, start ? '连接记录' : '会话尾声', ['small', {}, start ? 'ssh touhikari@cyberspace' : '[LOG_END]']],
          ['div', {}, code]
        ])
        continue
      }
      if (code === 'Hello guest!') {
        target.push(['div', { class: 'greeting' }, code])
        continue
      }
    }
    if (rows.length && tag === 'br') continue
    target.push(node)
  }
  return { sections, rows, before: { ...source, value: before }, after: { ...source, value: after } }
})
</script>

<template>
  <PageColumns>
    <div v-if="documentParts" class="identity">
      <ContentRenderer :value="documentParts.before" />
      <AboutContacts v-if="documentParts.rows.length" :rows="documentParts.rows" />
      <ContentRenderer v-if="documentParts.after.value.length" :value="documentParts.after" />
    </div>
    <ContentRenderer v-else-if="about" :value="about" />
    <SiteEmpty v-else title="未找到关于页" action="返回首页" to="/" />
    <template #aside>
      <AboutOutline v-if="documentParts" :rows="documentParts.rows" :sections="documentParts.sections" />
    </template>
  </PageColumns>
</template>

<style scoped lang="scss">
@use '~/styles/variables' as *;

.identity {
  :deep(h2) {
    scroll-margin-top: 18px;
    margin: 44px 0 18px;
    font: 800 clamp(23px, 2.1vw, 29px)/1.45 var(--news);

    a { color: var(--paper); text-decoration: none; }
    a:hover { color: var(--mint); }
    small { display: inline-block; color: var(--hot); font: 12px/1.5 var(--mono); margin-left: 14px; }
  }
  :deep(.greeting) { font: 500 15px/1.6 var(--mono); color: var(--mint); }
  :deep(p) { margin: 1em 0; }
  :deep(.introduction) {
    display: grid;
    grid-template-columns: 84px minmax(0, 1fr);
    align-items: center;
    gap: 20px;
    overflow-wrap: anywhere;

    > img {
      width: 100%;
      height: auto;
      border-radius: 50%;
      outline: 1px solid var(--line);
    }
    p { margin: 6px 0 0; }
    @media (max-width: #{$breakpoint-mobile - 1px}) {
      grid-template-columns: 74px minmax(0, 1fr);
      gap: 18px;
    }
  }
  :deep(.session-log) {
    border-bottom: 1px solid var(--line);
    text-align: start;
    font: 400 14px/1.85 var(--mono);
    color: var(--muted);

    summary {
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
      align-items: center;
      list-style: none;
      font: 500 14px/1.6 var(--sans);
      color: var(--ink);
      cursor: pointer;
      padding: 10px 0;
      &::before { content: '+'; color: var(--mint); font: 700 17px var(--mono); }
      &:hover { color: var(--mint); }
    }
    &[open] summary::before { content: '−'; }
    small { font: 12px var(--mono); }
    > div { white-space: pre-wrap; overflow-wrap: anywhere; padding: 14px 0 18px; }
  }
  :deep(.about-contacts + div .session-log) { margin-top: 32px; }
}

@supports (interpolate-size: allow-keywords) and (transition-behavior: allow-discrete) {
  @media (prefers-reduced-motion: no-preference) {
    html:not(.no-art) .identity :deep(.session-log::details-content) {
      interpolate-size: allow-keywords;
      overflow: clip;
      height: 0;
      opacity: 0;
      transition: height .24s ease, opacity .2s ease, content-visibility .24s allow-discrete;
    }
    html:not(.no-art) .identity :deep(.session-log[open]::details-content) {
      height: auto;
      opacity: 1;
    }
  }
}

@media (max-width: 1023px) {
  :global(.columns:has(.identity) .page-tools) { display: none; }
}
</style>
