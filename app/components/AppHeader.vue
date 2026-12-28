<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'

const isScrolled = ref(false)
const scrollThreshold = 100
const isMenuOpen = ref(false)
const headerRef = ref<HTMLElement | null>(null)

let scrollFrame: number | null = null
const handleScroll = () => {
  if (scrollFrame !== null) return
  scrollFrame = requestAnimationFrame(() => {
    scrollFrame = null
    isScrolled.value = window.scrollY > scrollThreshold
  })
}

const toggleMenu = () => {
  isMenuOpen.value = !isMenuOpen.value
}

const handleDocumentClick = (event: MouseEvent) => {
  if (!isMenuOpen.value) return
  if (headerRef.value && event.target instanceof Node && headerRef.value.contains(event.target)) return
  isMenuOpen.value = false
}

const handleKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Escape' && isMenuOpen.value) {
    isMenuOpen.value = false
    headerRef.value?.querySelector<HTMLButtonElement>('.hamburger-button')?.focus()
  }
}

onMounted(() => {
  handleScroll()
  window.addEventListener('scroll', handleScroll, { passive: true })
  document.addEventListener('click', handleDocumentClick)
  document.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  if (scrollFrame !== null) cancelAnimationFrame(scrollFrame)
  window.removeEventListener('scroll', handleScroll)
  document.removeEventListener('click', handleDocumentClick)
  document.removeEventListener('keydown', handleKeydown)
})
</script>

<template>
  <div ref="headerRef" class="header-container" :class="{ 'scrolled': isScrolled }">
    <div class="navbar">
      <NuxtLink to="/" aria-label="TouHikari 首页" @click="isMenuOpen = false">
        <span class="nav-brand">
          <span>[</span><span class="navbar-brand-name">TouHikari</span><span class="navbar-brand-at">@</span><span class="navbar-brand-host">localhost</span><span>&nbsp;~]$</span>
        </span>
      </NuxtLink>
      <nav class="nav-items" aria-label="主导航">
        <NuxtLink to="/blog">
          <span class="nav-button">
            <Icon name="mdi:database" class="nav-icon" />
            Archives
          </span>
        </NuxtLink>
        <NuxtLink to="/categories">
          <span class="nav-button">
            <Icon name="mdi:folder-network" class="nav-icon" />
            Categories
          </span>
        </NuxtLink>
        <NuxtLink to="/tags">
          <span class="nav-button">
            <Icon name="mdi:tag-multiple" class="nav-icon" />
            Tags
          </span>
        </NuxtLink>
        <NuxtLink to="/about">
          <span class="nav-button">
            <Icon name="mdi:account-circle" class="nav-icon" />
            About
          </span>
        </NuxtLink>
      </nav>
      <div class="mobile-nav">
        <UiButton
          type="nav" class="hamburger-button"
          :aria-expanded="isMenuOpen" aria-controls="mobile-nav-menu"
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
      <Transition name="menu-expand">
        <div v-if="isMenuOpen" id="mobile-nav-menu" class="mobile-nav-items">
          <NuxtLink to="/blog" @click="toggleMenu">
            <span class="nav-button">
              <Icon name="mdi:database" class="nav-icon" />
              Archives
            </span>
          </NuxtLink>
          <NuxtLink to="/categories" @click="toggleMenu">
            <span class="nav-button">
              <Icon name="mdi:folder-network" class="nav-icon" />
              Categories
            </span>
          </NuxtLink>
          <NuxtLink to="/tags" @click="toggleMenu">
            <span class="nav-button">
              <Icon name="mdi:tag-multiple" class="nav-icon" />
              Tags
            </span>
          </NuxtLink>
          <NuxtLink to="/about" @click="toggleMenu">
            <span class="nav-button">
              <Icon name="mdi:account-circle" class="nav-icon" />
              About
            </span>
          </NuxtLink>
        </div>
      </Transition>
    </div>
  </div>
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
  justify-content: space-between;
  align-items: center;
  height: 100%;
  max-width: 1200px;
  margin: 0 auto;
  width: calc(100% - 40px);
  position: relative;
  z-index: 10;
}

.nav-brand {
  font: 700 16px/1.5 $font-mono;
  color: $ink;

  .navbar-brand-name {
    color: $phosphor;
  }

  .navbar-brand-host {
    color: $amber;
  }

  &:hover {
    color: $paper;
    text-shadow: 0 0 10px rgba($phosphor, .3);
  }
}

.nav-items {
  display: flex;
  flex-direction: row;
  height: 100%;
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
  display: flex;
  gap: 10px;
  flex-direction: column;
  background: $panel;
  border: 1px solid $rule;
  box-shadow: 0 10px 24px rgba($black, .4);
  position: absolute;
  top: 100%;
  left: 0;
  right: 0;
  padding: 10px;
  overflow-y: auto;
  max-height: calc(100dvh - #{$header-height-mobile} - 24px);
  z-index: 1;

  .nav-button {
    justify-content: flex-start;
  }
}

.nav-button {
  display: flex;
  align-items: center;
  gap: .5em;
  padding-inline: .9em;
  font: 400 14px/1.5 $font-mono;
  color: $ink;
  height: 100%;
  min-height: 44px;

  .nav-icon {
    color: $muted;
  }
}

a:is(:hover, :focus-visible, .router-link-active) .nav-button {
  color: $phosphor;
  box-shadow: inset 0 -2px $phosphor;

  .nav-icon {
    color: inherit;
  }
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

.menu-expand-enter-active,
.menu-expand-leave-active {
  transition: all 0.1s ease-in-out;
}

.menu-expand-enter-from,
.menu-expand-leave-to {
  opacity: 0;
  transform: translateY(-20px);
  clip-path: inset(0 0 100% 0);
}

.menu-expand-enter-to,
.menu-expand-leave-from {
  opacity: 1;
  transform: translateY(0);
  clip-path: inset(0 0 0 0);
}

@media (max-width: #{$breakpoint-mobile - 1px}) {
  .header-container {
    height: $header-height-mobile;
  }

  .nav-brand {
    font-size: clamp(13px, 3.8vw, 16px);
  }

  .nav-items {
    display: none;
  }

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
  .navbar {
    max-width: 720px;
  }

  .nav-button {
    padding-inline: .5em;
  }
}

@media (min-width: #{$breakpoint-tablet}) and (max-width: #{$breakpoint-desktop - 1px}) {
  .navbar {
    max-width: 920px;
  }
}

@media (min-width: #{$breakpoint-desktop}) and (max-width: #{$breakpoint-desktop-lg - 1px}) {
  .navbar {
    max-width: 1000px;
  }
}

@media (min-width: #{$breakpoint-desktop-lg}) {
  .navbar {
    max-width: 1200px;
  }
}
</style>
