<template>
  <div class="home-title-container">
    <div class="title-container">
      <h1 :class="['title', { 'bootup': isMounted }]">Where shadows dance with data streams.
        <span class="blink-fast" aria-hidden="true">|</span>
      </h1>
    </div>
    <div class="slogan-container">
      <Icon v-if="isMounted" name="mdi:heart" class="heart-icon" />
      <TypewriterSlogan />
    </div>
    <ArtSolarEye class="heading-art" />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'

// 确保服务端和客户端渲染一致性
const isMounted = ref(false)

onMounted(() => {
  isMounted.value = true
})
</script>

<style lang="scss" scoped>
@use '~/styles/variables' as *;
@use '~/styles/font-stacks' as *;
@use '~/styles/page-heading' as *;

.home-title-container {
  @include page-heading;
  & {
    min-height: 200px;
    padding-block: 30px 8px;
  }

  .title-container { width: 100%; }
  .title {
    font: 700 clamp(31px, 2.9vw, 40px)/1.2 $font-cyber;
    max-width: min(53%, 605px);
    color: $paper;
    letter-spacing: .002em;
    text-shadow: 0 0 2px rgba($paper, .4), 0 0 11px rgba($paper, .23), 0 0 28px rgba($paper, .16);
  }
  .heading-art {
    width: 61%;
    right: -2%;
    top: 0;
    height: 100%;
    mask-image: linear-gradient(90deg, transparent, black 12%, black 93%, transparent);
  }
  .slogan-container { width: max(445px, 45%); min-height: 48px; }
  .heart-icon { color: $home-heart; }
  html.no-art & .title { text-shadow: none; }

  @media (min-width: $breakpoint-mobile) and (max-width: 1100px) {
    .title { max-width: 416px; }
    .slogan-container { width: 416px; }
    .heading-art { width: min(54%, 100% - 416px); right: 0; }
  }

  @media (max-width: #{$breakpoint-mobile - 1px}) {
    min-height: 0;
    padding: 21px 0 14px;
    .title { max-width: 100%; font-size: clamp(21px, 5.85vw, 27px); line-height: 1.28; }
    .heading-art {
      position: relative;
      inset: auto;
      margin: 8px auto 0;
      width: min(100%, 555px);
      height: clamp(95px, 29vw, 140px);
      mask-image: linear-gradient(to right, transparent, black 5%, black 96%, transparent);
    }
    .slogan-container { width: 100%; margin-top: 10px; min-height: 60px; }
  }
}

.blink-fast {
  color: $phosphor;
  animation: blink 1s infinite;
}

.bootup {
  animation: bootup .48s ease-out;
}

@keyframes bootup {
  0% { opacity: .68; }
  35% { opacity: 1; }
  46% { opacity: .84; }
}
</style>
