<script setup lang="ts">
import { labWorks } from '~/utils/labWorks'

const emit = defineEmits<{ select: [id: string] }>()
const query = ref('')
const list = ref<HTMLElement>()
const matches = computed(() => {
  const term = query.value.trim().toLowerCase()
  return labWorks.filter(work => [work.title, work.word, work.keywords, work.hint]
    .some(text => text.toLowerCase().includes(term)))
})

function onKey(event: KeyboardEvent) {
  if (event.isComposing || event.keyCode === 229 || event.defaultPrevented) return
  if (event.key === 'Enter') {
    event.preventDefault()
    const first = matches.value[0]
    if (first) emit('select', first.id)
  } else if (event.key === 'ArrowDown') {
    event.preventDefault()
    list.value?.querySelector('button')?.focus()
  }
}
</script>

<template>
  <div class="finder" role="search" aria-label="查找作品">
    <label>
      查找作品
      <input
        v-model="query" type="search" placeholder="输入作品名或关键词"
        autocomplete="off" @keydown="onKey"
      >
    </label>
    <div ref="list" class="results">
      <button v-for="work in matches" :key="work.id" type="button" @click="emit('select', work.id)">
        {{ work.title }} <small>{{ work.word }}</small>
      </button>
      <span v-if="!matches.length" role="status">没有匹配的作品</span>
    </div>
  </div>
</template>

<style scoped lang="scss">
.finder, label, .results, button { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
.finder { padding-bottom: 22px; font-size: 14px; }
label { color: var(--hot); font-weight: 700; }
input {
  flex: 1;
  width: 190px;
  min-width: 0;
  min-height: 42px;
  padding: 0 8px;
  border: 0;
  border-bottom: 1px solid var(--hot);
  background: none;
  color: var(--paper);
  font: 400 16px var(--sans);
}
input::placeholder { color: var(--muted); }
.results { gap: 4px; }
button {
  cursor: pointer;
  min-height: 42px;
  border: none;
  background: none;
  padding: 0 8px;
  gap: 6px;
  color: var(--paper);
  font: inherit;
}
button:is(:hover,:focus-visible) { color: var(--mint); background: var(--tag); }
small { color: var(--hot); font: 400 11px var(--mono); }
@media (max-width: 767px) {
  label { width: 100%; }
  .finder { gap: 4px; }
}
</style>
