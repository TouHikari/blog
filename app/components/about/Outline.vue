<script setup lang="ts">
const props = defineProps<{
  sections: { id: string; caption: string; title: string }[]
  rows: { label: string; icon: string; href: string; account: string }[]
}>()

const current = ref('')
let size: ResizeObserver | undefined
let frame = 0

function schedule() {
  if (frame) return
  frame = requestAnimationFrame(() => {
    frame = 0
    const limit = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-height')) || 64
    const items = props.sections.map(item => ({
      id: item.id,
      top: document.getElementById(item.id)?.getBoundingClientRect().top ?? Infinity
    }))
    const atEnd = Math.ceil(window.scrollY + window.innerHeight) >= document.documentElement.scrollHeight - 2
    const linked = items.find(item => location.hash === '#' + encodeURIComponent(item.id) && item.top >= limit)
    const visible = items.filter(item => item.top <= limit + 50)
    current.value = (atEnd ? linked ?? items.at(-1) : visible.at(-1) ?? items[0])?.id ?? ''
  })
}

onMounted(() => {
  size = new ResizeObserver(schedule)
  size.observe(document.body)
  window.addEventListener('scroll', schedule, { passive: true })
  window.addEventListener('hashchange', schedule)
  schedule()
})
onUnmounted(() => {
  size?.disconnect()
  window.removeEventListener('scroll', schedule)
  window.removeEventListener('hashchange', schedule)
  cancelAnimationFrame(frame)
})
</script>

<template>
  <div class="about-tools">
    <nav v-if="sections.length" aria-label="本页目录">
      <h2>本页目录</h2>
      <a
        v-for="(section, index) in sections" :key="section.id" :href="'#' + section.id"
        :aria-current="section.id === current ? 'location' : undefined"
      >
        <span>{{ String(index + 1).padStart(2, '0') }}</span>
        {{ section.caption }}
        <small v-if="section.title !== section.caption">{{ section.title }}</small>
      </a>
    </nav>
    <template v-if="rows.length">
      <h2 class="contact-title">在这里找到我</h2>
      <AboutContacts :rows="rows" compact />
    </template>
  </div>
</template>

<style scoped lang="scss">
.about-tools {
  h2 {
    display: flex;
    align-items: center;
    gap: 12px;
    color: var(--paper);
    font: 750 18px/1.5 var(--sans);
    margin: 0 0 12px;

    &::before {
      content: '';
      width: 14px;
      height: 13px;
      background: repeating-linear-gradient(115deg, var(--mint) 0 2px, transparent 2px 4px);
    }
    &::after {
      content: '';
      flex: 1;
      height: 5px;
      background: repeating-linear-gradient(115deg, var(--line) 0 1px, transparent 1px 4px);
      mask-image: linear-gradient(to right, #000, transparent);
    }
  }

  .contact-title {
    margin-top: 32px;
    &::before { content: '↗'; height: auto; color: var(--hot); background: none; }
  }

  nav a {
    box-sizing: border-box;
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 4px 10px;
    min-height: 46px;
    padding-block: 8px;
    border-bottom: 1px solid var(--line);
    color: var(--ink);
    font: 500 15px/1.6 var(--sans);
    text-decoration: none;
    overflow-wrap: anywhere;

    small, span { font: 12px/1.5 var(--mono); color: var(--muted); }
    small { margin-left: auto; }
    &:is(:hover, :focus-visible, [aria-current]), &[aria-current] span { color: var(--mint); }
    &:is(:hover, :focus-visible) {
      background: var(--panel);
      border-bottom-color: var(--mint);
    }
  }
}
@media (max-width: 1023px) {
  .about-tools { display: none; }
}
</style>
