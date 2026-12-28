<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch } from 'vue'

// 使用全局标题状态
const { title: pageTitle } = usePageTitle()

const isMounted = ref(false)
const displayed = ref(pageTitle.value)
let typingTimer: ReturnType<typeof setTimeout> | undefined

function typeTitle(title: string) {
  clearTimeout(typingTimer)
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    displayed.value = title
    return
  }

  const characters = Array.from(title)
  let offset = 0
  displayed.value = ''
  function tick() {
    displayed.value += characters[offset++]
    if (offset < characters.length) typingTimer = setTimeout(tick, 40)
  }
  if (characters.length) tick()
}

onMounted(() => {
  isMounted.value = true
  typeTitle(pageTitle.value)
})

watch(pageTitle, title => {
  if (isMounted.value) typeTitle(title)
})

onUnmounted(() => clearTimeout(typingTimer))
</script>

<template>
  <div class="blog-title-container">
    <h1 class="title" :data-title="pageTitle" :aria-label="pageTitle">
      <span><span class="title-text">{{ displayed }}</span><span class="cursor" aria-hidden="true">|</span></span>
    </h1>
    <div class="slogan-container">
      <Icon v-if="isMounted" name="mdi:heart" class="heart-icon" />
      <TypewriterSlogan />
    </div>
  </div>
</template>

<style lang="scss" scoped>
@use '~/styles/page-heading' as *;

.blog-title-container {
  @include page-heading;
}

.title {
  display: grid;

  &::before,
  > span {
    grid-area: 1 / 1;
  }

  // 完整标题与打字层共享网格，字体加载和视口变化时自动预留行高。
  &::before {
    content: attr(data-title) '|';
    visibility: hidden;
  }
}

.cursor {
  animation: blink 1s infinite;
}
</style>
