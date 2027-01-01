<script setup lang="ts">
import type { LabWork } from '~/utils/labWorks'

defineProps<{ work: LabWork; index: number; reduced: boolean }>()
const lenses = [[34, 3, 19], [57, 6, 27], [75, 7, 30], [110, 11, 39], [154, 7, 29], [184, 4, 18]] as const

function wave(i: number) {
  return `M5 ${49 + i * .8} C48 ${86 - i * 2.3} 70 ${33 + i * 2.7} 108 49 S162 ${-14 + i * 5} 215 ${45 + i * .65}`
}
</script>

<template>
  <section
    :id="`details-${work.id}`" class="notebox" :data-source="work.id"
    :aria-label="`${work.title}的操作与原理`" hidden
  >
    <div class="study">
      <div class="blueprint">
        <svg viewBox="0 0 220 92" fill="none" stroke="currentColor" stroke-width=".95" stroke-linejoin="round" aria-hidden="true">
          <path d="M2 8V2H8m204 0h6v6M2 84v6h6m204 0h6v-6" opacity=".65" />
          <template v-if="work.id === 'light'">
            <path v-for="(_, i) in 14" :key="i" :d="wave(i)" :opacity="i % 4 ? .48 : 1" />
            <g transform="translate(157 42)" opacity=".52">
              <rect
                v-for="(_, i) in 5" :key="i" x="-21" y="-21" width="42" height="42"
                :transform="`rotate(${12 * i}) scale(${1 - i * .15})`"
              />
            </g>
            <circle cx="108" cy="49" r="2.3" />
          </template>
          <template v-else-if="work.id === 'M4'">
            <path stroke-dasharray="2 4" d="M0 46H220" />
            <ellipse v-for="[x, rx, ry] in lenses" :key="x" :cx="x" cy="46" :rx="rx" :ry="ry" />
            <path d="M5 31H57L110 46 155 24 214 36M5 61H57L110 46 155 68 214 56" stroke-width="1.4" />
            <circle cx="110" cy="46" r="3.5" />
            <path opacity=".6" d="M54 12h24m-4-4 4 4-4 4M164 84h-24m4-4-4 4 4 4" />
          </template>
          <template v-else-if="work.id === 'S3'">
            <path d="M4 73H216M145 8V80" stroke-dasharray="2 4" />
            <path v-for="(_, i) in 48" :key="i" :d="`M${14 + i * 4} 73v${i % 4 ? -4 : -8}`" opacity=".54" />
            <path d="M4 51l8-10 5 17 3-10 4 1 6-18 4 26 3-13 9 9 7-13 8 10h7l4 6 10-17 6 10h19l8-7 4 4h16l4-9 6-21 6 41 4-10h14l6-9 6 14 8-4 2-14 6 26 4-17 5 9 6-14 4 10" stroke-width="1.35" />
            <circle cx="145" cy="16" r="3" />
          </template>
          <template v-else-if="work.id === 'S4'">
            <g transform="translate(17 32) skewY(-11)">
              <g v-for="(_, i) in 3" :key="i" :transform="`translate(${i * 47} ${i === 1 ? 10 : 0})`">
                <path d="M0 3 9-5H34L40 2V22L31 30H0ZM0 3H31L40 2M31 3V30" />
                <path v-if="i === 1" d="M8 17h15V9m-11 4-4 4 4 4" stroke-width="2.5" />
              </g>
            </g>
            <path d="M87 5v14m-4-5 4 5 4-5M16 82H206M16 69H206" />
            <circle v-for="(_, i) in 24" :key="i" :cx="22 + i * 7.7" :cy="i % 3 ? 74 : 77" r="1.65" />
          </template>
          <g v-else-if="work.id === 'X1'" transform="rotate(-11 105 48)">
            <ellipse v-for="(_, i) in 9" :key="i" cx="95" cy="46" :rx="15 + i * 8.1" :ry="6 + i * 3.45" />
            <path d="M10 46H184M95 10v73" opacity=".44" stroke-dasharray="2 3" />
            <path d="M189 37 142 46l-8 4-7-9 11-2 50-10Z" fill="var(--screen)" stroke-width="1.55" />
            <circle cx="138" cy="48" r="3" />
            <ellipse cx="189" cy="33" rx="10" ry="10" />
            <circle cx="189" cy="33" r="2.3" />
          </g>
        </svg>
      </div>
      <div class="study-hint">
        <div class="legend"><span>{{ String(index + 1).padStart(2, '0') }} / {{ work.word }}</span><b>{{ work.title }}</b></div>
        <p>{{ work.gesture }}</p>
      </div>
      <p class="study-story">{{ work.story }}<span v-if="work.kind === 'light' && !reduced" class="roam-tip">点「漫游」可以看完整段变化。</span></p>
    </div>
  </section>
</template>

<style scoped lang="scss">
.notebox {
  --accent: var(--mint);
  grid-column: 1/-1;
  min-width: 0;
  position: relative;
  overflow: hidden;
  overflow-wrap: anywhere;
}
.notebox[data-source=light] { --accent: var(--peach); }
.notebox:is([data-source=S3],[data-source=X1]) { --accent: var(--hot); }
.study {
  border-block: 1px solid var(--rule);
  display: grid;
  grid-template-columns: 19% minmax(0,1fr) minmax(0,1.35fr);
  column-gap: clamp(18px,3vw,50px);
  align-items: center;
  padding: 22px 2%;
  font-size: 14px;
  line-height: 1.85;
  text-wrap: pretty;
}
.study::before {
  content: '';
  position: absolute;
  top: 0;
  left: clamp(0px, calc(var(--marker) - 48px), calc(100% - 48px));
  height: 2px;
  width: 48px;
  background: var(--accent);
}
p { margin: 0; }
.blueprint {
  position: relative;
  align-self: stretch;
  display: grid;
  align-items: center;
  color: var(--accent);
  background: radial-gradient(#aeaeaa26 .85px,transparent 1px) 0 0/6px 6px;
}
.blueprint svg { width: 100%; max-height: 97px; }
circle { fill: currentColor; stroke: none; }
.legend { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; margin-bottom: 6px; }
.legend b { color: var(--paper); font: 900 20px/1.35 var(--lab-serif); }
.legend span { color: var(--accent); font: 700 11px/1.5 var(--mono); letter-spacing: .07em; }
.study-story { border-inline-start: 1px solid var(--rule); padding-inline-start: clamp(18px,3vw,50px); }
@media (max-width: 850px) {
  .study { padding: 18px 0; grid-template-columns: 23% 1fr; row-gap: 9px; }
  .study-story { grid-column: 2; border: 0; padding: 0; }
  .blueprint { grid-row: 1/3; }
}
@media (max-width: 540px) {
  .study { line-height: 1.8; display: block; padding: 14px 0 18px; }
  .study-hint, .study-story { text-align: justify; }
  .study-hint p { clear: both; }
  .study-story { margin-top: 7px; }
  .blueprint { float: right; width: 36%; height: 48px; }
  .legend { min-height: 48px; flex-direction: column; align-items: flex-start; gap: 1px; margin-bottom: 10px; }
  .legend span { font-size: 10px; }
}
</style>
