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
@use '~/styles/page-heading' as *;

.home-title-container {
  @include page-heading;
}

.blink-fast {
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
