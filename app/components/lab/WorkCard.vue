<script setup lang="ts">
import type { LabWork } from '~/utils/labWorks'
import { mountLab } from '~/utils/labControls'

const props = defineProps<{ work: LabWork; index: number; reduced: boolean; expanded: boolean }>()
const emit = defineEmits<{ toggle: [id: string] }>()
const article = ref<HTMLElement>()
const mounted = ref(false)
const light = computed(() => props.work.kind === 'light')
const still = computed(() => `/images/lab/still-${props.work.id}.webp`)
let dispose: (() => void) | undefined

onMounted(() => {
  mounted.value = true
  if (article.value) dispose = mountLab(article.value, toRef(() => props.reduced))
})
onBeforeUnmount(() => dispose?.())
</script>

<template>
  <article :id="`piece-${work.id}`" ref="article" class="work" :class="light ? 'glow' : 'object'" :data-id="work.id">
    <div class="picture" :style="{ '--still': `url('${still}')` }">
      <div class="surface" role="img" tabindex="-1" :aria-label="`${work.title}，${work.alt}`">
        <img
          class="still" :src="still" :alt="work.alt" draggable="false"
          :loading="light ? 'eager' : 'lazy'" :fetchpriority="light ? 'high' : 'auto'"
        >
        <div v-if="light" aria-hidden="true" class="light-host" />
        <canvas v-else class="instrument" aria-hidden="true" />
        <div class="index" aria-hidden="true">
          <em>{{ String(index + 1).padStart(2, '0') }}</em> {{ work.word }}
        </div>
        <span class="instrument-status" aria-hidden="true" />
        <span class="reticle" aria-hidden="true" />
        <span class="dial" aria-hidden="true"><span /></span>
      </div>
      <div v-if="light" class="optics">
        <button type="button" class="tour" aria-pressed="false" aria-label="自动漫游" title="自动漫游">
          <svg class="play" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="m6 4 13 8-13 8Z" /></svg>
          <svg class="pause" viewBox="0 0 24 24" stroke="currentColor" stroke-linecap="round" stroke-width="3" aria-hidden="true"><path d="M8 5v14M16 5v14" /></svg>
          <span>漫游</span>
        </button>
      </div>
    </div>
    <div class="label">
      <div class="caption">
        <h2>{{ work.title }}</h2>
        <span :id="`tip-${work.id}`" class="instruction">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path v-if="work.id === 'S4'" d="M3 3l7 18 3-8 8-3ZM13 13l7 7" />
            <path v-else d="M2 12h20M7 7l-5 5 5 5M17 7l5 5-5 5" />
          </svg>
          {{ work.hint }}
        </span>
      </div>
      <span class="gauge" aria-hidden="true"><i /><small class="readout">000</small></span>
      <button
        v-if="mounted" class="note-toggle" type="button" :aria-expanded="expanded"
        :aria-controls="`details-${work.id}`" :aria-label="`${work.title}的操作与原理`"
        @click="emit('toggle', work.id)"
      >
        原理
        <svg class="plus" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" aria-hidden="true">
          <path d="M4 12h16M12 4v16" />
        </svg>
      </button>
    </div>
    <details v-if="!mounted" class="fallback">
      <summary class="note-toggle" :aria-label="`${work.title}的操作与原理`">原理 <span>＋</span></summary>
      <div>
        <p>{{ work.gesture }}</p>
        <p>{{ work.story }}</p>
      </div>
    </details>
  </article>
</template>

<style scoped lang="scss">
.work {
  --accent: var(--mint);
  position: relative;
  min-width: 0;
  scroll-margin: 12px 0;
  overflow-wrap: anywhere;
}
.work[data-id=S3], .work[data-id=X1] { --accent: var(--hot); }
.glow { --accent: var(--peach); grid-column: 1/-1; }
.picture { position: relative; box-sizing: border-box; isolation: isolate; }
.glow .picture { height: clamp(240px, 34svh, 400px); outline: 1px solid #49413e; outline-offset: -1px; }
.object .picture { height: clamp(155px, 21vh, 236px); border-top: 1px solid var(--rule); }
.surface { position: relative; width: 100%; height: 100%; outline-offset: -3px; }
.surface:focus-visible { outline-color: var(--accent); }
.surface > * { pointer-events: none; }
.still, .instrument, .light-host, .light-host :deep(canvas) {
  position: absolute;
  display: block;
  inset: 0;
  width: 100%;
  height: 100%;
}
.still { object-fit: contain; }
.glow .still { background-color: #050809; object-fit: cover; }
.light-host { overflow: hidden; }
.instrument { top: 8%; height: 87%; transition: filter .45s; }
.painted .still { display: none; }
.work:not(.painted) {
  .instrument, .light-host { visibility: hidden; }
  .instruction, .gauge, .dial, .reticle, .optics { display: none; }
}
.painted .surface {
  cursor: ew-resize;
  touch-action: pan-y pinch-zoom;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
}
.painted[data-id=S4] .surface { cursor: pointer; }
.work.active .surface { cursor: grabbing; }
.index {
  position: absolute;
  left: 0;
  top: 10px;
  display: flex;
  align-items: center;
  gap: 8px;
  letter-spacing: .11em;
  color: var(--muted);
  font: 400 10px/1 var(--mono);
}
.index em { font: italic 700 11px/1 var(--mono); color: var(--accent); letter-spacing: 0; }
.glow .index { top: 25px; left: 22px; color: #e4dfda; text-shadow: 0 1px 3px #000; }
.glow .index em { font-size: 13px; font-style: normal; }
.label, .caption, .note-toggle { display: flex; align-items: center; }
.label { --label-height: 56px; min-height: var(--label-height); position: relative; gap: 10px; box-sizing: border-box; }
.glow .label { --label-height: 58px; }
.caption { gap: 10px; flex: 1; flex-wrap: wrap; min-width: 0; }
.glow .caption { gap: 13px; }
h2 {
  margin: 0;
  color: var(--paper);
  font: 900 23px/1.22 var(--lab-serif);
  letter-spacing: .04em;
  transition: color .16s;
}
.glow h2 { font-size: 26px; }
.instruction { display: inline-flex; align-items: center; gap: 5px; color: var(--muted); white-space: nowrap; font: 500 12px/1.5 var(--sans); }
.instruction svg { width: 15px; height: 15px; color: var(--accent); }
.note-toggle {
  cursor: pointer;
  border: none;
  background: none;
  padding: 0;
  color: var(--muted);
  font: 500 12px/1.3 var(--sans);
  gap: 5px;
  min-width: 44px;
  height: 42px;
  justify-content: flex-end;
  flex: none;
}
.plus { width: 16px; height: 16px; transition: transform .3s cubic-bezier(.18,.7,.28,1); color: var(--accent); }
.note-toggle[aria-expanded=true] .plus { transform: rotate(45deg); }
.label:has([aria-expanded=true]) h2, .note-toggle:is(:hover,[aria-expanded=true]) { color: var(--accent); }
.fallback { position: relative; font-size: 14px; line-height: 1.85; }
.fallback summary { position: absolute; top: -49px; right: 0; list-style: none; }
.fallback summary::-webkit-details-marker { display: none; }
.fallback span { color: var(--accent); }
.fallback[open] span { transform: rotate(45deg); }
.label:has(+ .fallback) { padding-right: 54px; }
.instrument-status {
  position: absolute;
  right: 0;
  top: 8px;
  color: var(--accent);
  font: 500 11px/1.35 var(--sans);
  opacity: 0;
  transition: opacity .15s;
  white-space: nowrap;
  background: var(--screen);
}
.glow .instrument-status { top: 19px; right: 15px; }
.surface[aria-disabled=true] .instrument-status { opacity: 1; }
.object:is(.adjusting,.active), .object .surface:focus-visible {
  .instrument-status { opacity: 1; }
  .reticle { display: none; }
}
.gauge { display: none; }
.glow .gauge { display: flex; align-items: center; gap: 10px; margin-right: 18px; color: var(--muted); }
.gauge i {
  width: 110px;
  height: 9px;
  background: linear-gradient(to right, var(--accent) var(--pos), #41423e var(--pos));
  mask: repeating-linear-gradient(to right, black 0 2px, transparent 2px 5px);
}
.readout { font: 400 11px var(--mono); min-width: 3.5ch; }
.readout::after { content: '%'; }
.optics { position: absolute; z-index: 2; top: 17px; right: 18px; }
.tour {
  display: inline-flex;
  justify-content: center;
  align-items: center;
  cursor: pointer;
  padding: 0 12px;
  gap: 7px;
  height: 34px;
  border-radius: 3px;
  color: #f3f2ed;
  border: 1px solid #ffffff38;
  background: rgba(13,13,12,.61);
  font: 500 12px/1.3 var(--sans);
  backdrop-filter: blur(8px);
}
.tour:hover, .tour[aria-pressed=true] { color: var(--accent); border-color: var(--accent); }
.tour svg { width: 16px; height: 16px; }
.tour[aria-pressed=false] .pause, .tour[aria-pressed=true] .play, .tour[hidden] { display: none; }
.dial { position: absolute; height: 1px; bottom: 0; left: 0; right: 0; background: #9ea19538; }
.glow .dial { height: 2px; }
.dial span { display: block; position: relative; height: 100%; background: var(--accent); width: var(--pos); }
.object .dial span { background: color-mix(in srgb, var(--accent) 55%, transparent); }
.dial span::after {
  content: '';
  position: absolute;
  right: -1px;
  top: 50%;
  transform: translateY(-50%);
  width: 2px;
  height: 7px;
  background: var(--accent);
}
.work[data-id=M4] { --target: 66%; }
.work[data-id=S3] { --target: 72%; }
.work:is([data-id=M4],[data-id=S3]) .dial::after {
  content: '';
  position: absolute;
  left: var(--target);
  bottom: 3px;
  width: 6px;
  height: 3px;
  transform: translateX(-50%);
  background: var(--accent);
  clip-path: polygon(0 0, 100% 0, 50% 100%);
  opacity: .72;
}
.work[data-id=S4] .dial span { display: none; }
.reticle {
  width: 14px;
  height: 14px;
  position: absolute;
  top: 11px;
  right: 0;
  background: linear-gradient(var(--accent) 0 0) center/100% 1px no-repeat, linear-gradient(var(--accent) 0 0) center/1px 100% no-repeat;
  opacity: .75;
}
.glow .reticle { opacity: 1; right: auto; top: auto; bottom: 14px; left: 18px; width: 10px; height: 10px; }
.object:is(.active,:focus-within) {
  h2 { color: var(--accent); }
  .instrument { filter: drop-shadow(0 0 8px rgba(203,204,255,.12)); }
}

@media (hover: hover) {
  .object:hover h2 { color: var(--accent); }
  .object:hover .instrument { filter: drop-shadow(0 0 8px rgba(203,204,255,.12)); }
  .object .surface:hover .instrument-status { opacity: 1; }
  .object .surface:hover .reticle { display: none; }
}
@media (max-width: 1023px) {
  .glow .picture { height: clamp(236px, 35vw, 305px); }
  .object .picture { height: 185px; }
}
@media (max-width: 767px) {
  .glow .picture { height: clamp(216px, 53vw, 310px); }
  .glow .index { top: 16px; left: 12px; font-size: 9px; gap: 4px; z-index: 1; }
  .glow .index em { font-size: 10px; }
  .optics { top: 4px; right: 6px; }
  .tour { padding: 0 8px; height: 38px; gap: 5px; background: transparent; border: none; backdrop-filter: none; text-shadow: 0 1px 5px #000; }
  .glow .surface::after { content: ''; position: absolute; inset: 0 0 auto; height: 64px; background: linear-gradient(#060706c4, transparent); pointer-events: none; }
  .tour svg { width: 15px; height: 15px; }
  .glow h2 { font-size: 23px; }
  .glow .gauge { display: none; }
  .object .picture { height: clamp(123px, 32vw, 187px); }
  .instrument { height: 82%; top: 15%; }
  .object .index { top: 9px; font-size: 8px; gap: 4px; }
  .object .index em { font-size: 9px; }
  .object .reticle { width: 9px; height: 9px; top: 8px; }
  .glow .label { min-height: 52px; }
  .object .fallback summary { top: -57px; }
  .object .label { gap: 2px; min-height: 72px; padding: 5px 0; }
  .object h2 { font-size: 19px; }
  .object .caption { align-items: flex-start; flex-direction: column; gap: 3px; }
  .object .instruction { gap: 3px; font-size: 11px; }
  .object .instruction svg { width: 13px; }
  .object .note-toggle { justify-content: center; gap: 2px; }
  .object .plus { width: 15px; height: 15px; }
}
@media (max-width: 540px) {
  .instrument-status { top: 6px; font-size: 10px; }
  .glow .instrument-status { top: 12px; }
}
@media (max-width: 365px) {
  .object .picture { height: 166px; }
  .object .caption { flex-direction: row; align-items: center; gap: 10px; }
  .object .label { min-height: 52px; padding-block: 2px; }
  .object .fallback summary { top: -47px; }
}
</style>
