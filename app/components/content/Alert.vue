<template>
  <div class="alert-box" :class="[`type-${type}`]">
    <div v-if="!license" class="alert-label">
      <svg
        class="alert-icon" aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor"
        stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round">
        <template v-if="type === 'warning'">
          <path d="M8.7 3.6q1.3-2.3 2.6 0l6.9 12q.8 1.5-1 1.5H2.8q-1.8 0-1-1.5l5.4-9.4" />
          <path d="M10 8v3.3m0 2.6v.1" stroke-width="2.1" />
        </template>
        <template v-else-if="type === 'danger'">
          <path d="M10 2h3.3L18 6.7v6.6L13.3 18H6.7L2 13.3V6.7L6.7 2h.6" />
          <path stroke-width="2" d="m7.5 7.5 5 5m0-5-5 5" />
        </template>
        <template v-else>
          <path d="M14.2 3.4a7.3 7.3 0 1 0 2.9 6.3M16.1 5.6l.4.7" />
          <path stroke-width="2" d="M10.6 6.3h.1M8.8 9.5h1.5l-.9 4.2h1.7" />
        </template>
      </svg>
      {{ labels[type] }}
    </div>
    <ArtNotePrint v-if="articleNotes && !license && !nested" :type="type" />
    <div class="alert-content">
      <slot />
    </div>
  </div>
</template>

<script setup lang="ts">
const labels = { info: '信息', warning: '注意', danger: '危险' }
const articleNotes = inject<boolean>('articleNotes', false)
const nested = inject<boolean>('insideNoteOrTabs', false)
provide('insideNoteOrTabs', true)

interface Props {
  type?: keyof typeof labels;
  license?: boolean;
}

withDefaults(defineProps<Props>(), {
  type: 'info'
});
</script>

<style scoped lang="scss">
@use '~/styles/link-sweep' as *;

.alert-box {
  position: relative;
  --note: var(--loading);
  --note-stock: color-mix(in srgb, var(--panel) 58%, var(--screen));
  display: flow-root;
  margin: 1.22em 0;
  padding: 14px 18px 0;
  background: var(--note-stock);
  border: 1px solid var(--line);
  color: var(--ink);
  font: 400 16px/1.78 var(--sans);
  text-align: start;
  overflow-wrap: anywhere;

  &:is(:hover, :focus-within) {
    border-color: color-mix(in srgb, var(--note) 26%, var(--note-stock));
  }

  .note-print { display: none; }

  .alert-label {
    display: flex;
    align-items: center;
    width: max-content;
    gap: 7px;
    margin-bottom: 5px;
    color: var(--note);
    font: 700 14px/1.5 var(--sans);
    letter-spacing: .09em;
  }

  .alert-icon { width: 16px; height: 16px; }

  .alert-content {
    min-width: 0;
    padding-bottom: 15px;
    :deep(p) { margin: 0; font: inherit; text-align: start; }
    :deep(> :is(ul, ol)) { margin: 0; padding-left: 1.23em; }
    :deep(> :not(p)) { clear: both; }
    :deep(> * + :is(p, ul, ol)) { margin-top: .68em; }
    :deep(> .alert-box) { margin-block: 0; }
    :deep(> * + .alert-box), :deep(> .alert-box + *) { margin-top: 13px; }
    :deep(> :last-child) { margin-bottom: 0; }
    :deep(li::marker) { color: var(--note); }
    :deep(a[href]) {
      color: var(--mint);
      text-decoration: underline;
      text-underline-offset: .2em;
      @include sweep-base;
      &:is(:hover, :focus-visible) { @include sweep-active; }
    }
  }

  @media (max-width: 599px) { padding: 13px 14px 0; }
  @media (max-width: 365px) { font-size: 15px; }

  &.type-warning { --note: var(--warning); }
  &.type-danger { --note: var(--danger); }

}

html:not(.no-art) [data-article-body] .alert-box:not(:where(.alert-box *, .tabs-content *)) {
  clip-path: polygon(0 0, 100% 0, 100% calc(100% - 13px), calc(100% - 13px) 100%, 0 100%);
  .note-print { display: block; }

  &::before, &::after {
    content: '';
    position: absolute;
    background: var(--note);
    pointer-events: none;
  }
  &::before { inset: -1px auto auto -1px; width: 38px; height: 2px; }
  &::after {
    inset: auto -1px -1px auto;
    width: 16px;
    height: 16px;
    clip-path: polygon(0 100%, 100% 0, 100% 100%);
  }

  @media (min-width: 600px) {
    > .alert-content::before {
      content: '';
      float: right;
      width: 108px;
      height: 41px;
      pointer-events: none;
    }
  }
}

:is(.tabs-content, .alert-box) .alert-box {
  clear: both;
  display: grid;
  grid-template-columns: max-content minmax(0, 1fr);
  align-items: start;
  gap: 7px 22px;
  padding: 15px 22px 15px 14px;
  background: var(--panel);
  border-inline: 0;
  font-size: 15px;

  > .alert-label {
    margin: 2px 0 0;
    padding: 3px 17px 3px 8px;
    background: var(--note);
    color: var(--screen);
    font: 800 13px/19px var(--sans);
    letter-spacing: .04em;
    gap: 5px;
    clip-path: polygon(0 0, 100% 0, calc(100% - 9px) 100%, 0 100%);
    .alert-icon { width: 15px; height: 15px; }
  }

  > .alert-content { padding-bottom: 0; }

  html:not(.no-art) &::before, html:not(.no-art) &::after {
    content: '';
    position: absolute;
    pointer-events: none;
    background: var(--note);
  }
  &::before {
    inset: 17px auto auto 89px;
    width: 3px;
    height: 25px;
    transform: skewX(-20deg);
    opacity: .55;
  }
  &::after {
    inset: -1px 0 auto auto;
    width: 6px;
    height: 6px;
    clip-path: polygon(0 0, 100% 0, 100% 100%);
    opacity: .8;
  }
  @media (max-width: 599px) {
    grid-template-columns: minmax(0, 1fr);
    padding: 12px 14px 13px;
    > .alert-label { margin: 0; }
    &::before { top: 12px; }
  }
  @media (max-width: 365px) { font-size: 14px; }
}

.content-prose > .alert-box {
  padding: 14px 0 0;
  border: 0;
  border-top: 1px solid var(--line);
  background: none;
  .alert-content { color: var(--muted); font-size: 14px; padding: 0; }
  .alert-content :deep(a[href]) { color: var(--hot); }
}
</style>
