<script setup lang="ts">
import { useReadProgress } from '~/composables/useReadProgress'

const props = defineProps<{ body?: HTMLElement; toc: boolean }>()
const open = ref(false)
const rail = ref<HTMLElement>()
const { chapters, active, percent } = useReadProgress(toRef(props, 'body'), toRef(props, 'toc'), rail)
const outline = ref<HTMLElement>()
const toggle = ref<HTMLButtonElement>()
const id = useId()
const route = useRoute()

function reveal() {
  const list = outline.value
  const link = list?.querySelector<HTMLElement>('[aria-current="location"]')
  if (!list) return
  if (!link) {
    list.scrollTop = 0
    return
  }
  const rect = list.getBoundingClientRect()
  const item = link.getBoundingClientRect()
  const inset = parseFloat(getComputedStyle(list).paddingTop)
  if (item.top < rect.top + inset || item.bottom > rect.bottom - inset) {
    list.scrollTop += item.top - rect.top - rect.height * .36
  }
}

watch([active, open, chapters], reveal, { flush: 'post' })
watch(chapters, items => {
  if (!items.length) close()
})
function close() {
  open.value = false
}
async function toggleOutline(event: MouseEvent) {
  open.value = !open.value
  if (!open.value || event.detail !== 0) return
  await nextTick()
  const list = outline.value
  if (!list) return
  await Promise.allSettled(list.getAnimations().map(animation => animation.finished))
  if (!open.value || document.activeElement !== toggle.value) return
  const link = list.querySelector<HTMLElement>('[aria-current]') ?? list.querySelector('a')
  link?.focus({ preventScroll: true })
}
function onKey(event: KeyboardEvent) {
  if (open.value && event.key === 'Escape') {
    close()
    toggle.value?.focus({ preventScroll: true })
  }
}
function outside(event: Event) {
  if (open.value && !rail.value?.contains(event.target as Node)) close()
}
function jump(event: MouseEvent, hash: string) {
  if (event.ctrlKey || event.shiftKey || event.metaKey || event.altKey) return
  const focusHeading = open.value && event.detail === 0
  close()
  const heading = document.getElementById(hash.slice(1))
  if (!heading) return
  if (focusHeading) {
    if (!heading.hasAttribute('tabindex')) {
      heading.tabIndex = -1
      heading.addEventListener('blur', () => heading.removeAttribute('tabindex'), { once: true })
    }
    heading.focus({ preventScroll: true })
  }
  if (route.hash === hash) {
    heading.scrollIntoView({ block: 'start', behavior: 'instant' })
  }
}
function backToTop() {
  close()
  const instant = document.documentElement.classList.contains('no-art') || matchMedia('(prefers-reduced-motion: reduce)').matches
  window.scrollTo({ top: 0, behavior: instant ? 'instant' : 'smooth' })
}

onMounted(() => {
  const wide = matchMedia('(min-width: 1024px)')
  const controller = new AbortController()
  const { signal } = controller
  wide.addEventListener('change', close, { signal })
  document.addEventListener('keydown', onKey, { signal })
  document.addEventListener('pointerdown', outside, { signal })
  document.addEventListener('focusin', outside, { signal })
  onBeforeUnmount(() => controller.abort())
})
</script>

<template>
  <div ref="rail" class="reader" :class="{ open }" data-lock-container>
    <div class="bar" :style="{ '--read': percent + '%' }">
      <strong>{{ chapters.length ? '本文目录' : '阅读进度' }}</strong>
      <span aria-label="阅读进度" role="progressbar" :aria-valuenow="percent">{{ percent }}%</span>
      <button
        v-if="chapters.length" ref="toggle" data-lock-marked type="button" class="toggle"
        :aria-expanded="open" :aria-controls="id" @click="toggleOutline">
        ☰ {{ open ? '收起' : '目录' }}
      </button>
      <button type="button" aria-label="返回顶部" data-lock-marked class="back" @click="backToTop">↑</button>
    </div>
    <nav v-if="chapters.length" :id="id" ref="outline" aria-label="本文目录">
      <NuxtLink
        v-for="(item, index) in chapters" :key="item.id" v-slot="{ href, navigate }"
        custom :to="{ path: route.path, query: route.query, hash: '#' + item.id }">
        <a
          :href="href" :class="{ sub: !item.number }"
          :aria-current="active === index ? 'location' : undefined"
          @click="jump($event, '#' + item.id); navigate($event)">
          <span v-if="item.number" aria-hidden="true">{{ item.number }}</span>
          {{ item.title }}
        </a>
      </NuxtLink>
    </nav>
  </div>
</template>

<style scoped lang="scss">
.reader {
  min-width: 0;
  font: 400 14px/1.6 var(--sans);
  color: var(--paper);
  text-align: start;
}

.bar {
  display: flex;
  align-items: center;
  gap: 10px;
  position: relative;
  height: 44px;
  border-bottom: 1px solid var(--rule);

  &::after {
    content: '';
    position: absolute;
    inset: auto auto -1px 0;
    height: 2px;
    background: var(--mint);
    width: var(--read);
  }
  strong { font-size: 16px; }
  strong::before { content: '☷'; color: var(--mint); margin-right: .6em; }
  span { margin-left: auto; color: var(--mint); font: 500 14px var(--mono); }
  button {
    min-width: 44px;
    min-height: 44px;
    color: inherit;
    background: transparent;
    border: 0;
    font: inherit;
    cursor: pointer;
    &:hover { color: var(--mint); }
  }
  .toggle { display: none; }
  .back { font-size: 19px; }
}

nav {
  box-sizing: border-box;
  padding-block: 8px;
  scroll-padding-block: 14px;
  overflow: auto;
  overscroll-behavior: contain;
  max-height: calc(100dvh - var(--header-height) - 105px);
  scrollbar-width: thin;
  scrollbar-color: var(--line) transparent;

  a {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 9px 8px;
    font: 750 16px/1.6 var(--news);
    color: var(--paper);
    overflow-wrap: anywhere;
    text-decoration: none;

    span { flex: 0 0 20px; color: var(--hot); font: 500 12px var(--mono); }
    &.sub {
      padding: 6px 8px 6px 40px;
      gap: 9px;
      color: var(--muted);
      font: 400 14px/1.6 var(--sans);
      &::before { content: ''; flex: 0 0 9px; border-top: 1px solid var(--hot); }
    }
    &:hover, &:focus-visible {
      color: var(--paper);
      background: var(--panel);
      outline-offset: -2px;
    }
    &[aria-current] {
      color: var(--mint);
      span { color: inherit; }
      &::before { border-color: currentColor; }
      &::after {
        content: '';
        flex: 1;
        height: 1px;
        background: linear-gradient(90deg, color-mix(in srgb, currentColor 40%, transparent), transparent);
      }
    }
  }
}

@media (min-width: 1024px) {
  nav {
    padding-block: 14px;
    mask-image: linear-gradient(transparent, currentColor 14px, currentColor calc(100% - 14px), transparent);
  }
}

@media (max-width: 1023.98px) {
  :global(.main-content:has(.reader) + .footer-container) {
    padding-bottom: calc(2rem + 45px + env(safe-area-inset-bottom));
  }
  .reader {
    position: fixed;
    z-index: 35;
    inset: auto 0 0;
    background: var(--screen);
    padding-bottom: env(safe-area-inset-bottom);
    border-top: 1px solid var(--rule);
  }
  .bar {
    padding-inline: 16px;
    border: 0;
    &::after { top: -1px; bottom: auto; }
    strong { display: none; }
    .toggle { display: block; }
    span { margin: 0 auto 0 0; }
  }
  nav {
    visibility: hidden;
    opacity: 0;
    transform: translateY(14px);
    position: absolute;
    bottom: 100%;
    right: 0;
    box-sizing: border-box;
    width: min(380px, 100%);
    max-height: min(62dvh, 100dvh - var(--header-height) - 44px - env(safe-area-inset-bottom));
    background: var(--panel);
    border: 1px solid var(--line);
    padding: 12px;
    a, a.sub {
      box-sizing: border-box;
      min-height: 44px;
      padding-block: 9px;
    }
  }
  .open nav { opacity: 1; visibility: visible; transform: none; }
}

@media (prefers-reduced-motion: no-preference) {
  html:not(.no-art) nav a[aria-current] { animation: settle .22s ease-out; }
  @media (max-width: 1023.98px) {
    html:not(.no-art) nav { transition: opacity .2s, transform .23s, visibility 0s .23s; }
    html:not(.no-art) .open nav { transition-delay: 0s; }
  }
}
@keyframes settle {
  from { transform: translateX(-3px); opacity: .6; }
}
</style>
