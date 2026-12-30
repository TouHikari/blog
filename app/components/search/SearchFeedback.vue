<script setup lang="ts">
const props = defineProps<{
  kind: 'loading' | 'failure' | 'ready' | 'zero'
  text: string
  action?: string
}>()
defineEmits<{ action: [] }>()
const id = useId()
const paths = {
  loading: 'M12 2a10 10 0 1 1-8.66 5',
  failure: 'M4 4l16 16M20 4L4 20',
  ready: 'M2 12l7 7L22 5',
  zero: 'M16 16l5 5M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M7 10h6'
}
const broken = computed(() => props.kind === 'failure')
</script>

<template>
  <div class="feedback" :data-kind="kind">
    <svg aria-hidden="true" viewBox="0 0 128 66" fill="none" stroke="currentColor">
      <defs>
        <pattern :id="id" width="3" height="3" patternUnits="userSpaceOnUse">
          <circle cx="1" cy="1" r="1" fill="var(--screen)" stroke="none" />
        </pattern>
      </defs>
      <g transform="rotate(-19 64 33)">
        <ellipse cx="64" cy="33" rx="63" ry="15" :stroke-dasharray="broken ? '35 15 66 8 32 18 74 21' : '86 3 7 4'" />
        <circle cx="60" cy="33" r="27" fill="currentColor" />
        <circle cx="66" cy="33" r="25" fill="var(--panel)" />
        <path d="M42 38Q56 62 91 30Q84 70 49 51Z" fill="currentColor" />
        <circle cx="63" cy="33" r="26" :fill="`url(#${id})`" stroke="none" />
        <path d="M10 28C-10 53 137 55 119 29C135 58 -8 58 10 28" fill="currentColor" />
        <path v-if="broken" d="M84 36l-8 11h8l-9 13" stroke="var(--panel)" stroke-width="5" />
        <circle cx="103" cy="20" r="4" fill="currentColor" />
      </g>
      <path
        class="track" pathLength="100" transform="translate(52 17)" :d="paths[kind]" stroke-linecap="round" stroke-width="3"
        :stroke-dasharray="kind==='loading' ? '58 10 6 26' : 'none'" />
    </svg>
    <b>{{ text }}</b>
    <button v-if="action" type="button" @click="$emit('action')">{{ action }}</button>
  </div>
</template>

<style scoped lang="scss">
.feedback {
  --signal: var(--hot);
  &[data-kind=loading] { --signal: #74dcff; }
  &[data-kind=failure] { --signal: #ff897d; }
  &[data-kind=ready] { --signal: var(--mint); }
  display: flex;
  align-items: center;
  gap: 16px;
  flex: none;
  margin: 0 var(--pad) 14px;
  padding: 0 12px;
  min-height: 52px;
  color: var(--signal);
  font: 14px/1.55 var(--sans);
  svg { flex: none; width: 120px; }
  button {
    margin-left: auto;
    min-width: 44px;
    min-height: 44px;
    color: inherit;
    background: none;
    border: 0;
    cursor: pointer;
    font: 650 14px var(--sans);
    text-decoration: underline;
    text-underline-offset: 6px;
    white-space: nowrap;
    &:hover { background: color-mix(in srgb, var(--signal) 12%, transparent); }
  }
  &.empty {
    margin: auto;
    padding: 8px;
    flex: 0 1 auto;
    overflow: auto;
    svg { width: 175px; }
  }
}
:global(html.no-art .feedback svg) { display: none; }
@keyframes search-progress { to { stroke-dashoffset: -100; } }
@media (prefers-reduced-motion: no-preference) {
  [data-kind=loading] .track { animation: search-progress 3.2s linear infinite; }
}
@media (max-width: 640px), (max-height: 530px) {
  .feedback {
    margin: 0 10px 8px;
    gap: 8px;
    padding: 4px 6px;
    font-size: 13px;
    svg, &.empty svg { width: clamp(54px, 19vw, 86px); }
  }
}
@media (max-width: 640px) and (min-height: 381px) {
  .feedback.empty {
    flex-direction: column;
    svg { width: 130px; }
    button { margin: auto; }
  }
}
</style>
