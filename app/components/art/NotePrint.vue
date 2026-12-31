<script setup lang="ts">
defineProps<{ type: 'info' | 'warning' | 'danger' }>()
const dots = useId()
</script>

<template>
  <span class="note-print" aria-hidden="true">
    <svg viewBox="0 0 130 104" fill="none">
      <defs>
        <pattern :id="dots" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(15)">
          <circle cx="2" cy="2" r="1.05" fill="currentColor" />
        </pattern>
      </defs>
      <g transform="rotate(-29 83 52)">
        <ellipse rx="54" ry="27" cx="86" cy="52" stroke="currentColor" opacity=".32" />
        <ellipse rx="46" ry="34" cx="93" cy="52" :fill="`url(#${dots})`" opacity=".72" />
        <ellipse rx="43" ry="16" cx="87" cy="52" fill="var(--note-stock)" />
        <ellipse rx="72" ry="13" cx="84" cy="48" stroke="currentColor" stroke-width=".8" opacity=".6" />
        <ellipse rx="64" ry="21" cx="83" cy="52" stroke="currentColor" stroke-width=".6" opacity=".46" />
      </g>
      <g class="offset">
        <template v-if="type === 'warning'">
          <path d="m32 85 28-49h8L40 85Zm12 0 31-53h13L57 85Zm18 0 36-62h6L68 85Zm10 0 32-55h2L74 85Z" fill="currentColor" />
          <path d="m35 39 71-15-51 36 60-11" stroke="currentColor" />
        </template>
        <template v-else-if="type === 'danger'">
          <path fill="currentColor" d="m29 71 31-36h8L37 71zm19 4 24-29h12L60 75zm27-38 23-27h22L96 37zm3 20 21-13h30L95 60z" />
          <path stroke="currentColor" d="M10 84 126 19M28 85l90-45m-56 43 54-28" />
        </template>
        <template v-else>
          <path d="M12 89 124 3l-23 27ZM32 84l92-61-8 16Z" fill="currentColor" opacity=".85" />
          <path d="M17 75 121 0M53 87l70-44" stroke="currentColor" opacity=".7" />
          <path d="M81 85l4-9h3l-4 9zm6 0 4-9h3l-4 9zm6 0 4-9h6l-4 9z" fill="currentColor" />
        </template>
      </g>
    </svg>
  </span>
</template>

<style scoped lang="scss">
.note-print {
  position: absolute;
  inset: 0 0 auto auto;
  width: 115px;
  height: 84px;
  max-height: 100%;
  overflow: hidden;
  color: var(--note);
  pointer-events: none;

  svg {
    position: absolute;
    inset: -10px -10px auto auto;
    width: 130px;
    height: 104px;
  }

  @media (max-width: 599px) {
    width: 105px;
    height: 36px;
    svg { inset: -22.5px -1px auto auto; width: 96px; height: 77px; }
  }
}

@media (prefers-reduced-motion: no-preference) {
  .offset { transition: transform .3s cubic-bezier(.1,.65,.27,1); }
  .alert-box:is(:hover, :focus-within) > .note-print .offset { transform: translate(-4px, 2px); }
}
</style>
