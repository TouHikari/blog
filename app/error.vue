<script setup lang="ts">
import type { NuxtError } from '#app'
import { faultDrawing } from '~/art/status.js'
import { normalizeRoutePath } from '~/utils/routePath'

const props = defineProps<{ error: NuxtError }>()

const route = useRoute()

// error.vue 渲染时 app.vue 被整体替换（nuxt-root 中两者互斥），其 titleTemplate 不生效，需自带完整标题
const statusCode = computed(() => Number(props.error?.statusCode || 500))
const isNotFound = computed(() => statusCode.value === 404)
const requestPath = computed(() => route.path)

const artwork = computed(() => faultDrawing(isNotFound.value))
const openSearch = () => window.dispatchEvent(new Event('touhikari:search'))
const retrying = ref(false)
async function retry() {
  if (retrying.value) return
  retrying.value = true
  try {
    clearNuxtData(normalizeRoutePath(route.path))
    await clearError()
  } finally {
    retrying.value = false
  }
}

useHead({
  title: () => `${statusCode.value} | TouHikari.top`,
  meta: [{ name: 'robots', content: 'noindex' }]
})

const handleRecover = () => clearError({ redirect: '/' })
</script>

<template>
  <div class="error-page">
    <AppHeader />
    <main class="error-main">
      <div class="error-content">
        <section class="error-panel">
          <h1 class="headline">
            <span class="status-code" :data-code="statusCode">{{ statusCode }}</span>
            <span class="headline-text">{{ isNotFound ? '页面未找到' : '服务器内部错误' }}</span>
          </h1>
          <p class="subline">
            {{ isNotFound ? '请检查网址，或搜索你想读的文章。' : '服务器暂时无法处理请求，请稍后重试。' }}
          </p>
          <p class="term-line"><b>GET</b> <bdi>{{ requestPath }}</bdi></p>
          <div class="recover">
            <button v-if="!isNotFound" type="button" :disabled="retrying" @click="retry">
              {{ retrying ? '正在重试…' : '重新尝试 ↻' }}
            </button>
            <button type="button" @click="handleRecover">返回首页 →</button>
            <template v-if="isNotFound">
              <button type="button" @click="openSearch">搜索文章 ↗</button>
              <NuxtLink to="/blog">查看归档 ↗</NuxtLink>
            </template>
          </div>
        </section>
        <svg aria-hidden="true" viewBox="0 0 680 400" stroke-linejoin="round" v-html="artwork" />
      </div>
    </main>
    <AppFooter />
  </div>
</template>

<style scoped lang="scss">
@use '~/styles/variables' as *;
@use '~/styles/font-stacks' as *;

.error-page {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  min-height: 100dvh;
}

.error-main {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 5rem 0 2rem;
}

.error-content {
  width: var(--frame-width);
  display: grid;
  grid-template-columns: 42% 58%;
  align-items: center;
  min-height: min(680px, 73vh);
  margin: 0 auto;

  svg { width: 100%; pointer-events: none; }
}
.error-panel { min-width: 0; overflow-wrap: anywhere; }
.term-line {
  color: $amber;
  font: 14px/1.7 $font-mono;
  word-break: break-all;
  b { color: $phosphor; }
}
.headline {
  margin: 0;
  text-align: start;
  text-shadow: none;
  animation: none;

  .status-code {
    display: inline-block;
    position: relative;
    font: 900 clamp(86px, 11vw, 157px)/1 $font-cyber;
    letter-spacing: -.05em;
    margin: 0 0 22px 4px;
    color: $phosphor;
    transform: skew(-11deg);
    text-shadow: 3px 4px $screen, 5px 6px $amber;

    &::after {
      content: attr(data-code);
      position: absolute;
      inset: 0;
      transform: translateX(-.065em);
      background: $screen;
      color: $paper;
      clip-path: polygon(0 34%, 100% 34%, 100% 39%, 0 39%, 0 68%, 100% 68%, 100% 70%, 0 70%);
    }
  }

  .headline-text {
    display: block;
    font: 700 clamp(30px, 3.4vw, 50px)/1.3 $font-news;
    color: $paper;
  }
}

.subline { margin: 12px 0; color: $ink; }

.recover {
  display: flex;
  align-items: center;
  gap: 12px clamp(12px, 1.75vw, 28px);
  flex-wrap: wrap;
  margin-top: 30px;

  :is(button, a) {
    color: $ink;
    display: inline-flex;
    align-items: center;
    min-height: 44px;
    padding: 0;
    cursor: pointer;
    font: 600 15px $font-sans;
    border: 0;
    background: none;
    &:hover { color: $phosphor; }
    &:first-child {
      color: $screen;
      background: $phosphor;
      padding-inline: 16px;
      border-radius: 4px;
      &:hover { background: $paper; }
    }
  }
}
html.no-art .error-content {
  grid-template-columns: 1fr;
  svg, .status-code::after { display: none; }
  .status-code { transform: none; text-shadow: none; }
}
@media (prefers-reduced-motion: no-preference) {
  .error-content :deep(.hardware) { animation: drift 5.8s ease-in-out infinite alternate; }
}
@keyframes drift { from { translate: 0 -3px; } to { translate: 0 5px; } }

@media (max-width: #{$breakpoint-mobile - 1px}) {
  .error-main {
    padding: 4.5rem 0 1rem;
  }

  .error-content {
    grid-template-columns: 100%;
    min-height: auto;
    svg { grid-row: 1; max-width: 430px; margin: auto; }
  }
  .headline .status-code { font-size: clamp(72px, 20vw, 100px); margin-bottom: 16px; }
  .recover { margin-top: 22px; }
  .recover :is(button, a) { font-size: 14px; }
}
</style>
