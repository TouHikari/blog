<script setup lang="ts">
import { useReadProgress } from '~/composables/useReadProgress'

const props = defineProps<{ body?: HTMLElement; toc: boolean }>()
const { chapters, active, percent } = useReadProgress(toRef(props, 'body'), toRef(props, 'toc'))
const open = ref(false)
const rail = ref<HTMLElement>()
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
  if (item.top < rect.top || item.bottom > rect.bottom) {
    list.scrollTop += item.top - rect.top - rect.height * .36
  }
}

watch([active, open, chapters], reveal, { flush: 'post' })
function close() {
  open.value = false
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
  close()
  if (route.hash === hash) {
    document.getElementById(hash.slice(1))?.scrollIntoView({ block: 'start', behavior: 'instant' })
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
        :aria-expanded="open" :aria-controls="id" @click="open = !open">
        ☰ {{ open ? '收起' : '目录' }}
      </button>
      <button type="button" aria-label="返回顶部" data-lock-marked class="back" @click="backToTop">↑</button>
    </div>
    <nav v-if="chapters.length" :id="id" ref="outline" aria-label="本文目录">
      <NuxtLink
        v-for="(item, index) in chapters" :key="item.id" v-slot="{ href, navigate }"
        custom :to="{ path: route.path, hash: '#' + item.id }">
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
  overflow: auto;
  overscroll-behavior: contain;
  max-height: calc(100dvh - var(--header-height) - 105px);
  scrollbar-width: thin;
  scrollbar-color: var(--line) transparent;

  a {
    display: block;
    position: relative;
    padding: 9px 6px 9px 42px;
    font-weight: 650;
    color: var(--paper);
    overflow-wrap: anywhere;
    border-top: 1px solid var(--rule);
    text-decoration: none;

    &:first-child { border-top: 0; }
    span { position: absolute; left: 5px; color: var(--mint); font: 500 12px/1.85 var(--mono); }
    &::after {
      content: '';
      position: absolute;
      top: 14px;
      left: 28px;
      width: 2px;
      height: 12px;
      background: var(--hot);
      transform: skewX(-24deg);
    }
    &.sub {
      border: 0;
      padding: 6px 6px 6px 55px;
      color: var(--muted);
      font-weight: 400;
      &::after { left: 42px; top: 17px; width: 6px; height: 1px; background: currentColor; }
    }
    &:hover, &:focus-visible {
      color: var(--paper);
      background: var(--panel);
      outline-offset: -2px;
    }
    &[aria-current] {
      color: var(--mint);
      background: linear-gradient(100deg, color-mix(in srgb, var(--mint) 13%, transparent), transparent);
      &::after { background: currentColor; box-shadow: 2px 0 currentColor; }
    }
  }
}

@media (max-width: 1023.98px) {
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
      padding-block: 12px;
      &::after { top: 17px; }
      &.sub::after { top: 23px; }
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
