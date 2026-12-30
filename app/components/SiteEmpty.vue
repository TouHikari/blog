<script setup lang="ts">
import { trayDrawing } from '~/art/status.js'

defineProps<{
  title: string
  action?: string
  note?: string
  to?: string
  search?: boolean
}>()
defineEmits<{ reset: [] }>()
const tray = trayDrawing(useId())
const openSearch = () => window.dispatchEvent(new Event('touhikari:search'))
</script>

<template>
  <section class="empty">
    <svg aria-hidden="true" viewBox="0 0 320 188" fill="none" stroke-linejoin="round" v-html="tray" />
    <div>
      <span>[ {{ to === '/about' ? 'NO ENTRIES' : 'EMPTY SET' }} ]</span>
      <h2 role="status">{{ title }}</h2>
      <p v-if="note">{{ note }}</p>
      <div class="actions">
        <NuxtLink v-if="to" :to="to">{{ action }} →</NuxtLink>
        <button v-else-if="action" type="button" @click="$emit('reset')">{{ action }} →</button>
        <button v-if="search" type="button" @click="openSearch">搜索文章 ↗</button>
      </div>
    </div>
  </section>
</template>

<style scoped lang="scss">
@use '~/styles/variables' as *;

.empty {
  display: flex;
  align-items: center;
  gap: clamp(12px, 3vw, 42px);
  padding-block: 42px 55px;
  text-align: start;
  overflow-wrap: anywhere;

  svg { width: 36%; flex: none; overflow: visible; }
  span { color: var(--hot); font: 500 13px/1.6 var(--mono); }
  h2 {
    font: 800 clamp(22px, 2.2vw, 32px)/1.4 var(--news);
    color: var(--paper);
    margin: 9px 0;
    border: 0;
    padding: 0;
  }
  p { font: 400 15px/1.9 var(--sans); margin: 0; text-align: start; }
}
.actions {
  display: flex;
  gap: 16px;
  margin-top: 20px;
  align-items: center;
  flex-wrap: wrap;

  :is(a, button) {
    display: inline-flex;
    align-items: center;
    min-height: 42px;
    color: var(--mint);
    background: none;
    border: 0;
    font: 600 15px var(--sans);
    padding: 0;
    cursor: pointer;
    &:first-child { padding-inline: 16px; border-radius: 4px; color: var(--screen); background: var(--mint); }
    &:hover { text-decoration: underline; text-underline-offset: 4px; }
  }
}
html.no-art .empty svg { display: none; }
@media (prefers-reduced-motion: no-preference) {
  .empty :deep(.vac-page) { animation: drift 5s ease-in-out infinite alternate; }
}
@keyframes drift { to { transform: translateY(-6px); } }

@media (max-width: #{$breakpoint-mobile - 1px}) {
  .empty { flex-direction: column; align-items: flex-start; padding-block: 18px 25px; }
  .empty svg { width: min(210px, 65%); align-self: center; }
}
</style>
