<template>
  <p class="slogan">
    <span class="brand">touhikari</span><span class="at">@</span><span
      class="host">localhost</span><span class="path">:~$ </span>
    <span class="slogan-text">
      {{ currentText }}<span class="cursor">_</span>
    </span>
  </p>
</template>

<script setup lang="ts">
const { currentText } = useTypewriter()
</script>

<style lang="scss" scoped>
@use '~/styles/font-stacks' as *;
@use '~/styles/variables' as *;

.slogan {
  font-family: $font-mono;
  text-align: left;
  color: $rose;
  overflow-wrap: anywhere;
  margin: 0;
  user-select: none;
}

.brand {
  color: $phosphor;
}

.at {
  color: $gray-500;
}

.host {
  color: $amber;
}

.path {
  color: $white;
}

.cursor {
  animation: blink 1s infinite;
}
</style>
