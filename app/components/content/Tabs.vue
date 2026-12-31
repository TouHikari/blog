<template>
  <div ref="holder" class="tabs-container">
    <div class="tab-strip">
      <button
        v-if="overflow" type="button" class="step" aria-label="向左滚动标签" :disabled="!left"
        @click="move(-1)">‹</button>
      <div ref="strip" class="tabs-header" role="tablist" aria-label="内容选项">
        <button
          v-for="(tab, index) in tabNames" :id="tabId(index)" :key="tab" :ref="tabRef(index)" class="tab-button"
          type="button" :class="{ active: activeTab === tab }" role="tab" :aria-selected="activeTab === tab"
          :aria-controls="panelId(index)" :tabindex="activeTab === tab ? 0 : -1" @click="select(index)"
          @keydown="onTabKeydown($event, index)">
          {{ tab }}
        </button>
      </div>
      <button
        v-if="overflow" type="button" class="step" aria-label="向右滚动标签" :disabled="!right"
        @click="move(1)">›</button>
    </div>
    <div
      v-for="(tab, index) in tabNames" :id="panelId(index)" :key="tab" class="tabs-content" role="tabpanel"
      :aria-labelledby="tabId(index)" :hidden="activeTab !== tab" tabindex="0">
      <component :is="slots[tab]" v-if="activeTab === tab && slots[tab]" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, useSlots, computed, nextTick, useId, onMounted, onBeforeUnmount } from 'vue';
import type { ComponentPublicInstance } from 'vue';
import { useReadTransition } from '~/composables/useReadTransition';

const slots = useSlots();
provide('insideNoteOrTabs', true);
const tabNames = computed(() => {
  return Object.keys(slots).filter(name => name !== 'default' && !name.startsWith('_'));
});

const activeTab = ref(tabNames.value[0] ?? '');
const activeIndex = computed(() => Math.max(0, tabNames.value.indexOf(activeTab.value)));

const uid = useId();
const tabId = (index: number) => `${uid}-tab-${index}`;
const panelId = (index: number) => `${uid}-tabpanel-${index}`;
const holder = ref<HTMLElement>();
const strip = ref<HTMLElement>();
const resize = useReadTransition(holder);
const overflow = ref(false);
const left = ref(false);
const right = ref(false);

function measure() {
  const row = strip.value;
  if (!row) return;
  const available = row.parentElement!.clientWidth;
  const full = tabRefs.value.reduce((total, tab) => total + (tab?.getBoundingClientRect().width ?? 0), 0);
  overflow.value = Math.round(full) > available;
  left.value = row.scrollLeft > 1;
  right.value = row.scrollLeft + row.clientWidth < row.scrollWidth - 1;
}

function move(direction: number) {
  const row = strip.value;
  if (!row) return;
  const instant = document.documentElement.classList.contains('no-art') || matchMedia('(prefers-reduced-motion:reduce)').matches;
  row.scrollBy({ left: direction * row.clientWidth * .75, behavior: instant ? 'instant' : 'smooth' });
}

function reveal() {
  const row = strip.value;
  const tab = tabRefs.value[activeIndex.value];
  if (!row || !tab) return;
  const item = tab.getBoundingClientRect();
  const box = row.getBoundingClientRect();
  if (item.left < box.left || item.right > box.right) {
    row.scrollBy({ left: item.left - box.left - Math.max(0, (box.width - item.width) / 2), behavior: 'instant' });
  }
}

function select(index: number) {
  const name = tabNames.value[index];
  if (!name) return;
  if (activeTab.value !== name) resize(() => { activeTab.value = name; });
  nextTick(reveal);
}

onMounted(() => {
  const row = strip.value!;
  const observer = new ResizeObserver(() => {
    measure();
    nextTick(reveal);
  });
  observer.observe(row);
  for (const tab of tabRefs.value) if (tab) observer.observe(tab);
  row.addEventListener('scroll', measure, { passive: true });
  onBeforeUnmount(() => {
    observer.disconnect();
    row.removeEventListener('scroll', measure);
  });
});

const tabRefs = ref<Array<HTMLButtonElement | undefined>>([]);
const tabRef = (index: number) => (el: Element | ComponentPublicInstance | null) => {
  tabRefs.value[index] = el instanceof HTMLButtonElement ? el : undefined;
};

const onTabKeydown = (event: KeyboardEvent, index: number) => {
  const last = tabNames.value.length - 1;
  let next = -1;
  if (event.key === 'ArrowRight') next = index === last ? 0 : index + 1;
  else if (event.key === 'ArrowLeft') next = index === 0 ? last : index - 1;
  else if (event.key === 'Home') next = 0;
  else if (event.key === 'End') next = last;
  if (next === -1) return;

  event.preventDefault();
  select(next);
  nextTick(() => {
    tabRefs.value[next]?.focus({ preventScroll: true });
  });
};
</script>

<style scoped lang="scss">
.tabs-container {
  margin: 1.5em 0;
  background: var(--screen);
  overflow: hidden;
  overflow-anchor: none;

  .tab-strip {
    display: flex;
    background: var(--panel);
  }

  .step {
    flex: 0 0 44px;
    border: 0;
    cursor: pointer;
    background: var(--panel);
    color: var(--mint);
    font: 20px var(--mono);
    outline-offset: -3px;
    &:disabled { color: var(--muted); cursor: default; }
  }

  .tabs-header {
    display: flex;
    min-width: 0;
    flex: 1;
    overflow-x: auto;

    scrollbar-width: none;

    &::-webkit-scrollbar {
      display: none;
    }
  }

  .tab-button {
    flex: 0 1 130px;
    min-width: max-content;
    padding: 10px clamp(10px, 3vw, 18px);
    min-height: 46px;
    background: transparent;
    border: none;
    color: var(--muted);
    font: 600 clamp(13px, 3.7vw, 15px)/1.4 var(--sans);
    cursor: pointer;
    outline-offset: -3px;
    white-space: nowrap;

    &:hover { color: var(--paper); }
    &:focus-visible { outline: 2px solid currentColor; }

    &.active {
      color: var(--screen);
      background: var(--mint);
      &:focus-visible { outline-color: var(--screen); }
      clip-path: polygon(0 0,100% 0,calc(100% - 11px) 100%,0 100%);
    }
  }

  .tabs-content {
    display: flow-root;
    &[hidden] { display: none; }
    padding-block: 16px;
    min-width: 0;
    outline-offset: -2px;
    :deep(> :first-child) { margin-top: 0; }
    :deep(> :last-child) { margin-bottom: 0; }
    :deep(> .alert-box) { margin-block: 0; }
    :deep(> * + .alert-box), :deep(> .alert-box + *) { margin-top: 1rem; }
  }
}

@media (prefers-reduced-motion: no-preference) {
  html:not(.no-art) .tab-button { transition: color .18s, background-color .18s; }
  html:not(.no-art) .tabs-content { animation: tab-in .21s ease-out; }
}

@keyframes tab-in {
  from { opacity: .45; transform: translateY(4px); }
}
</style>
