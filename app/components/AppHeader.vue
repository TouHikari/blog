<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue'
import signature from '~/assets/author-signature.svg?no-inline'
import { normalizeRoutePath } from '~/utils/routePath'

const isScrolled = ref(false)
const scrollThreshold = 100
const isMenuOpen = ref(false)
const menu = ref<HTMLDialogElement>()
const artwork = useState('artwork-enabled', () => true)
useHead(() => ({ htmlAttrs: { class: artwork.value ? '' : 'no-art' } }))
const sections = [
  { path: '/', name: '首页', label: 'Home', icon: 'mdi:home-outline' },
  { path: '/blog', name: '归档', label: 'Archives', icon: 'mdi:archive-outline' },
  { path: '/categories', name: '分类', label: 'Categories', icon: 'mdi:folder-outline' },
  { path: '/tags', name: '标签', label: 'Tags', icon: 'mdi:tag-outline' },
  { path: '/about', name: '关于', label: 'About', icon: 'mdi:account-outline' }
]
const route = useRoute()
const wide = import.meta.client ? window.matchMedia('(min-width: 768px)') : null
const reducedMotion = import.meta.client ? window.matchMedia('(prefers-reduced-motion: reduce)') : null
let menuMotion: Animation | undefined
const currentPath = computed(() => normalizeRoutePath(route.path))
const current = (path: string) => currentPath.value === path || (path === '/blog' && currentPath.value.startsWith('/blog/'))

let scrollFrame: number | null = null
const handleScroll = () => {
  if (scrollFrame !== null) return
  scrollFrame = requestAnimationFrame(() => {
    scrollFrame = null
    isScrolled.value = window.scrollY > scrollThreshold
  })
}

function dismissMenu() {
  menuMotion?.cancel()
  menuMotion = undefined
  menu.value?.close()
  isMenuOpen.value = false
}

function closeMenu(afterClose?: () => void) {
  if (!menu.value?.open) return
  const motion = menuMotion
  if (!motion || !artwork.value || reducedMotion?.matches) {
    dismissMenu()
    afterClose?.()
    return
  }
  if (motion.onfinish) return
  motion.onfinish = () => {
    if (motion !== menuMotion || motion.playState !== 'finished') return
    dismissMenu()
    afterClose?.()
  }
  motion.reverse()
}

function toggleMenu(event: MouseEvent) {
  const dialog = menu.value
  if (!dialog || wide?.matches) return
  if (dialog.open) return closeMenu()
  if (event.currentTarget instanceof HTMLElement) event.currentTarget.focus({ preventScroll: true })
  dialog.showModal()
  isMenuOpen.value = true
  if (artwork.value && !reducedMotion?.matches) {
    menuMotion = dialog.animate([
      { opacity: 0, transform: 'scale(.94) translateY(-6px)' },
      { opacity: 1, transform: 'none' }
    ], { duration: 160, easing: 'ease-out', fill: 'both' })
  }
}

function searchFromMenu() {
  closeMenu(() => window.dispatchEvent(new Event('touhikari:search')))
}

function backdrop(event: MouseEvent) {
  if (!menu.value || event.target !== menu.value) return
  const box = menu.value.getBoundingClientRect()
  if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) closeMenu()
}

watch(() => route.fullPath, dismissMenu)
onMounted(() => {
  handleScroll()
  window.addEventListener('scroll', handleScroll, { passive: true })
  wide?.addEventListener('change', dismissMenu)
})

onBeforeUnmount(() => {
  if (scrollFrame !== null) cancelAnimationFrame(scrollFrame)
  window.removeEventListener('scroll', handleScroll)
  wide?.removeEventListener('change', dismissMenu)
  dismissMenu()
})
</script>

<template>
  <header class="header-container" :class="{ 'scrolled': isScrolled }">
    <div class="navbar">
      <NuxtLink to="/" aria-label="TouHikari 首页" @click="dismissMenu">
        <span class="nav-brand">
          <span>[</span><span class="navbar-brand-name">TouHikari</span><span class="navbar-brand-at">@</span><span class="navbar-brand-host">localhost</span><span>&nbsp;~]$</span>
        </span>
      </NuxtLink>
      <nav class="nav-items" aria-label="主导航">
        <NuxtLink v-for="entry in sections.slice(1)" :key="entry.path" :to="entry.path">
          <span class="nav-button" :class="{ active: current(entry.path) }">{{ entry.label }}</span>
        </NuxtLink>
      </nav>
      <SiteSearch @open="dismissMenu" />
      <button
        class="art-toggle" type="button" :aria-pressed="!artwork"
        :title="artwork ? '减少效果' : '恢复完整效果'" aria-label="减少效果" @click="artwork = !artwork"
      >
        <Icon :name="artwork ? 'mdi:creation-outline' : 'mdi:eye-off-outline'" size="21" />
      </button>
      <div class="mobile-nav">
        <UiButton
          type="nav" class="hamburger-button"
          :aria-expanded="isMenuOpen" aria-controls="mobile-nav-menu" aria-haspopup="dialog"
          :aria-label="isMenuOpen ? '关闭菜单' : '打开菜单'"
          @click="toggleMenu"
        >
          <svg
            class="hamburger-icon"
            :class="{ 'is-active': isMenuOpen }"
            viewBox="0 0 24 24"
            width="24"
            height="24"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
          >
            <line x1="4" y1="6" x2="20" y2="6" class="line-top" />
            <line x1="4" y1="12" x2="20" y2="12" class="line-middle" />
            <line x1="4" y1="18" x2="20" y2="18" class="line-bottom" />
          </svg>
        </UiButton>
      </div>
      <dialog
        id="mobile-nav-menu" ref="menu" class="mobile-nav-items" aria-label="全站导航"
        @cancel.prevent="closeMenu()" @click="backdrop"
      >
        <div class="menu-title">
          <img :src="signature" alt="TouHikari" width="96" height="52" loading="lazy">
          <span aria-hidden="true">/</span>
          全站导航
          <button type="button" aria-label="关闭菜单" @click="closeMenu()">
            <Icon name="mdi:close" size="20" />
          </button>
        </div>
        <nav aria-label="主导航">
          <NuxtLink
            v-for="entry in sections" :key="entry.path" :to="entry.path"
            :class="{ active: current(entry.path) }" @click="closeMenu()"
          >
            <Icon :name="entry.icon" size="21" /> <strong>{{ entry.name }}</strong>
            <small>{{ entry.label }}</small>
          </NuxtLink>
        </nav>
        <div class="menu-tools">
          <button type="button" @click="searchFromMenu"><Icon name="mdi:magnify" size="20" /> 搜索</button>
          <button type="button" :aria-pressed="!artwork" @click="artwork = !artwork">
            减少效果 <span class="switch" />
          </button>
        </div>
      </dialog>
    </div>
  </header>
</template>

<style scoped lang="scss">
@use '~/styles/font-stacks' as *;
@use '~/styles/variables' as *;

.header-container {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 1000;
  display: flex;
  height: $header-height;
  background: $screen;
  border-bottom: 1px solid $rule;
  user-select: none;

  &.scrolled {
    box-shadow: 0 4px 18px rgba($black, .2);
  }
}

.navbar {
  display: flex;
  flex-direction: row;
  gap: 10px;
  align-items: center;
  height: 100%;
  margin: 0 auto;
  width: var(--frame-width);
  position: relative;
  z-index: 10;
}

.nav-brand {
  font: 700 16px/1.5 $font-mono;
  color: $paper;

  .navbar-brand-name {
    color: $phosphor;
  }

  .navbar-brand-host {
    color: $amber;
  }

  a:is(:hover, :focus-visible) & { text-shadow: 0 0 10px rgba($brand-glow, .3); }
}

.nav-items {
  display: flex;
  gap: 4px;
  margin-left: auto;
  height: 44px;
  > a { height: 44px; }
}

.art-toggle {
  width: 44px;
  height: 44px;
  margin-right: -7px;
  padding: 0;
  display: grid;
  place-items: center;
  border: 0;
  border-radius: 7px;
  color: $muted;
  background: transparent;
  cursor: pointer;
  &:is(:hover, :focus-visible) { background: $panel; color: $phosphor; }
}

.navbar > a,
.nav-items > a {
  display: flex;
  align-items: center;
}

.mobile-nav {
  display: none;
}

.mobile-nav .hamburger-button {
  display: flex;
  justify-content: center;
  align-items: center;
  width: 44px;
  height: 44px;
  margin-right: -10px;
  color: $paper;
  padding: 0;
}

.mobile-nav-items {
  position: fixed;
  inset: min(62px, 25dvh) 20px auto auto;
  box-sizing: border-box;
  width: min(312px, 100% - 40px);
  margin: 0;
  padding: 6px 9px;
  max-height: calc(100dvh - min(62px, 25dvh) - 12px);
  border: 1px solid $rule;
  border-radius: 15px;
  color: $paper;
  background: color-mix(in srgb, $panel 95%, $paper);
  box-shadow: 0 18px 65px rgba($black, .56);
  overscroll-behavior: contain;
  font: 15px/1.5 $font-sans;
  transform-origin: 94% 0;

  &::backdrop { background: rgba($black, .32); }
  nav { padding-block: 8px; }
  a, button, .menu-title, .menu-tools { display: flex; align-items: center; gap: 10px; }
  button {
    cursor: pointer;
    justify-content: center;
    min-width: 44px;
    min-height: 44px;
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
    &:last-child { margin-left: auto; }
  }
  a { height: 47px; padding: 0 13px; border-radius: 8px; color: inherit; }
  a .iconify { color: $amber; }
  a small { margin-left: auto; }
  small { font: 11px $font-mono; text-transform: uppercase; color: $muted; letter-spacing: .08em; }
  .menu-title {
    gap: 7px;
    border-bottom: 1px solid $rule;
    padding: 0 0 4px 6px;
    img { margin: 0; max-width: 38%; height: auto; }
    > span { color: rgba($paper, .3); }
  }
  .menu-tools { flex-wrap: wrap; border-top: 1px solid $rule; padding: 5px 6px 0; }
  .active, a:hover { background: rgba($phosphor, .11); color: $phosphor; }
  .active :is(strong, small, .iconify) { color: inherit; }
  .switch {
    width: 22px;
    padding: 3px;
    color: $muted;
    border: 1px solid;
    border-radius: 20px;
    &::before {
      content: '';
      display: block;
      width: 10px;
      height: 10px;
      border-radius: 50%;
      background: currentColor;
      transition: transform .16s;
    }
  }
  [aria-pressed=true] .switch {
    color: $phosphor;
    &::before { transform: translateX(12px); }
  }
}

.nav-button {
  display: flex;
  align-items: center;
  padding-inline: 12px;
  font: 500 14px/1.5 $font-mono;
  color: $ink;
  height: 34px;
  border-radius: 22px;
  transition: background .13s;
  a:is(:hover, :focus-visible) &:not(.active) { background: $nav-hover; }
  &.active { color: $screen; background: $phosphor; }
}

.hamburger-icon {
  display: block;
  cursor: pointer;

  line {
    transition: all 0.1s ease-in-out;
    transform-origin: center;
    transform-box: fill-box;
  }

  &.is-active {
    .line-top {
      transform: translateY(6px) rotate(45deg);
    }
    .line-middle {
      opacity: 0;
      transform: scaleX(0);
    }
    .line-bottom {
      transform: translateY(-6px) rotate(-45deg);
    }
  }
}

@media (max-width: #{$breakpoint-mobile - 1px}) {
  .header-container {
    height: $header-height-mobile;
  }

  .nav-brand {
    font-size: clamp(13px, 3.8vw, 16px);
  }

  .navbar { gap: 2px; }
  .navbar > a { margin-right: auto; }
  .nav-items, .art-toggle { display: none; }

  .mobile-nav {
    display: flex;
    align-items: center;
  }
}

@media (min-width: #{$breakpoint-mobile}) {
  .mobile-nav-items {
    display: none;
  }
}

@media (min-width: #{$breakpoint-mobile}) and (max-width: #{$breakpoint-tablet - 1px}) {
  .nav-button {
    padding-inline: 8px;
  }
}

</style>
