<template>
  <div class="alert-box" :class="[`type-${type}`]">
    <div class="alert-content">
      <svg
        class="alert-icon" aria-hidden="true" viewBox="0 0 32 32" fill="none" stroke="currentColor"
        stroke-width="2" stroke-linejoin="round" stroke-linecap="round">
        <template v-if="type === 'warning'">
          <path d="M11.8 10.2 3.1 25.4Q2.6 27 4.5 27h23q2 0 1-1.8L17.4 5.4q-1.3-2.1-2.7 0l-1.3 2.3" />
          <path d="M16 12v5.7M16 22v.1" stroke-width="2.8" />
        </template>
        <template v-else-if="type === 'danger'">
          <path d="M16 3.8h5.2l7 7v10.4l-7 7H10.8l-7-7V10.8l7-7h2" />
          <path d="m11.7 11.7 8.6 8.6m0-8.6-8.6 8.6" stroke-width="2.65" />
        </template>
        <template v-else>
          <path d="M23.5 7.1A11.6 11.6 0 1 0 27.5 14M26.7 11.3l-1.1-1.8" />
          <path d="M4 21 1 22M31 10l-3 1" stroke-width="1.25" />
          <path d="M13.5 15h3l-1.7 7h3M16.9 10h.1" stroke-width="2.7" />
        </template>
      </svg>
      <slot />
    </div>
  </div>
</template>

<script setup lang="ts">
interface Props {
  type?: 'info' | 'warning' | 'danger';
}

withDefaults(defineProps<Props>(), {
  type: 'info'
});
</script>

<style scoped lang="scss">
.alert-box {
  position: relative;
  --note: var(--loading);
  --inset: 19px;
  --gutter: 58px;
  --glimmer: color-mix(in srgb, var(--note) 22%, transparent);
  isolation: isolate;
  margin: 1.22em 0;
  padding: var(--inset) 28px var(--inset) var(--gutter);
  background:
    radial-gradient(ellipse 150px 90px at 0 0, var(--glimmer), transparent 72%),
    linear-gradient(102deg, color-mix(in srgb, var(--note) 8%, var(--screen)), color-mix(in srgb, var(--panel) 30%, var(--screen)) 92%);
  box-shadow: inset 0 1px color-mix(in srgb, var(--note) 26%, var(--panel)), inset 0 -1px var(--rule);
  overflow: hidden;

  &::before {
    content: '';
    position: absolute;
    left: 0;
    top: 0;
    bottom: 0;
    width: 3px;
    background: linear-gradient(var(--note), color-mix(in srgb, var(--note) 66%, var(--screen)));
    box-shadow: 0 0 12px var(--glimmer);
  }

  html:not(.no-art) &::after {
    content: '';
    position: absolute;
    inset: 1px 0 auto auto;
    width: 76px;
    height: 14px;
    color: var(--note);
    pointer-events: none;
    background:
      repeating-linear-gradient(116deg, transparent 0 4px, currentColor 4px 6px) right -1px top / 20px 10px no-repeat,
      radial-gradient(circle, currentColor .8px, transparent 1.15px) right 22px top / 4px 4px;
    mask-image: linear-gradient(113deg, transparent 10%, rgba(black,.25) 65%, black 85%);
    clip-path: polygon(0 0, 100% 0, 100% 100%, 45% 100%);
    opacity: .62;
    @media (hover: hover) and (prefers-reduced-motion: no-preference) {
      transition: opacity .2s;
    }
  }
  html:not(.no-art) &:hover::after { opacity: .95; }

  .alert-content {
    color: var(--ink);
    font-size: .95em;
    text-align: start;
    line-height: 1.82;
    overflow-wrap: anywhere;
    :deep(strong) { color: color-mix(in srgb, var(--note) 65%, var(--paper)); }
    :deep(li::marker), :deep(a[href]), :deep(:not(pre) > code) { color: var(--note); }
    :deep(a[href]:hover) { color: var(--paper); }

    :deep(p) {
      margin: 0;

      &:not(:last-child) {
        margin-bottom: .65em;
      }
    }
  }

  .alert-icon {
    position: absolute;
    top: calc(var(--inset) + 1px);
    left: calc((var(--gutter) - 26px) / 2 + 1px);
    width: 26px;
    height: 26px;
    color: var(--note);
    filter: drop-shadow(0 0 5px var(--glimmer));
    pointer-events: none;
  }

  &.type-warning { --note: var(--warning); }
  &.type-danger { --note: var(--danger); }

  @media (max-width: 600px) {
    --inset: 15px;
    --gutter: 43px;
    padding-right: 15px;
    .alert-icon { width: 23px; height: 23px; left: 11px; top: calc(var(--inset) + 2px); }
    html:not(.no-art) &::after { width: 54px; height: 10px; }
    .tabs-content & {
      --inset: 12px;
      --gutter: 37px;
      padding-right: 11px;
      .alert-icon { width: 21px; height: 21px; left: 9px; }
    }
  }
}

.content-prose > .alert-box {
  padding: 14px 0 0;
  border-top: 1px solid var(--line);
  background: none;
  box-shadow: none;
  .alert-content { color: var(--muted); font-size: 14px; }
  .alert-icon, &::before, html:not(.no-art) &::after { display: none; }
  :deep(a[href]) { color: var(--hot); }
}
</style>
