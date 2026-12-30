<script setup lang="ts">
import { SITE_BIRTHDAY } from '#imports'

const birthday = new Date(SITE_BIRTHDAY).getTime()
const units = ['d', 'h', 'm', 's']
const elapsed = () => Math.floor((Date.now() - birthday) / 1000)
const seconds = ref(elapsed())
const clock = computed(() => {
  const total = seconds.value
  if (!Number.isFinite(total) || total < 0) return null
  const days = Math.floor(total / 86400)
  const hours = Math.floor(total / 3600) % 24
  const minutes = Math.floor(total / 60) % 60
  const rest = total % 60
  return {
    parts: [String(days), ...[hours, minutes, rest].map(n => String(n).padStart(2, '0'))],
    label: `TouHikari 已在线 ${days} 天 ${hours} 小时 ${minutes} 分 ${rest} 秒`,
    head: Math.floor(rest / 2) + 1
  }
})

let timer: ReturnType<typeof setInterval>
onMounted(() => {
  timer = setInterval(() => { seconds.value = elapsed() }, 1000)
})
onBeforeUnmount(() => clearInterval(timer))
</script>

<template>
  <div v-if="clock" class="uptime" role="timer" aria-live="off" :aria-label="clock.label">
    <div class="status" aria-hidden="true">
      <span class="live" /><span class="on">ONLINE</span> / LOGGED_IN_FOR
    </div>
    <div class="digits" aria-hidden="true">
      <span v-for="(part, i) in clock.parts" :key="units[i]" class="num" :class="{ seconds: i === 3 }">
        <span v-for="(digit, j) in part" :key="j + ':' + digit" class="unit">{{ digit }}</span>
        <span class="sign">{{ units[i] }}</span>
      </span>
    </div>
    <div class="tape" aria-hidden="true">
      <b v-for="n in 30" :key="n" :class="{ lit: n < clock.head, head: n === clock.head }" />
    </div>
  </div>
  <div v-else class="anomaly">
    TouHikari [STATUS:ONLINE] System clock anomaly detected. Awaiting synchronization...
  </div>
</template>

<style lang="scss" scoped>
@use '~/styles/font-stacks' as *;
@use '~/styles/variables' as *;

.uptime {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 9px;
  width: fit-content;
  max-width: 100%;
  box-sizing: border-box;
  margin: 4px auto 0;
  padding-inline: 25px;
  color: $paper;
  font: 600 14px/1.45 $font-mono;
  font-variant-numeric: tabular-nums;

  &::before, &::after {
    content: '';
    position: absolute;
    top: 5px;
    bottom: 2px;
    width: 10px;
    opacity: .7;
    border: 1px solid $amber;
  }
  &::before { left: 0; border-right: 0; }
  &::after { right: 0; border-left: 0; }
}

.status, .digits {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
}

.status {
  font-size: 10px;
  line-height: 1.5;
  letter-spacing: .14em;
  align-items: center;
  gap: 10px;
  color: $muted;
}

.live {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: $phosphor;
}

.digits {
  align-items: baseline;
  font-size: clamp(18px, 4.6vw, 23px);
  line-height: 1.24;
  gap: .42em;
}

.num { display: inline-flex; align-items: baseline; }
.unit { width: 1ch; }
.seconds, .on { color: $phosphor; }
.sign { margin-left: 2px; font-size: .53em; font-weight: 500; color: $muted; }
.anomaly { overflow-wrap: anywhere; }

.tape {
  display: flex;
  width: 100%;
  height: 5px;
  gap: 3px;
  b { flex: 1; background: $amber; opacity: .22; transform: skewX(-24deg); }
  .lit { opacity: .8; }
  .head { background: $phosphor; box-shadow: 0 0 8px $phosphor; opacity: 1; }
}

@media (max-width: #{$breakpoint-mobile - 1px}) {
  .uptime { padding-inline: 15px; }
  .tape { gap: 2px; }
}

@media (prefers-reduced-motion: no-preference) {
  html:not(.no-art) .live {
    box-shadow: 0 0 4px 1px rgba($phosphor, .68), 0 0 14px rgba($phosphor, .55);
    animation: beat 1s ease-out infinite;
  }
  html:not(.no-art) .unit { animation: tick .29s cubic-bezier(.22, .77, .24, 1); }
}

html.no-art .tape { visibility: hidden; }
@media (prefers-reduced-motion: reduce) {
  .tape { visibility: hidden; }
}

@keyframes beat {
  68% { opacity: .45; }
}
@keyframes tick {
  from { opacity: .5; transform: translateY(-.23em); filter: blur(1.5px); }
}
</style>
