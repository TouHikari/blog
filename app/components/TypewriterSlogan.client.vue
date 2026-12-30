<template>
  <p class="slogan" :data-reserve="reserve">
    <span class="line">
      <span class="brand">touhikari</span><span class="at">@</span><span
        class="host">localhost</span><span class="path">:~$ </span><span
        class="slogan-text">{{ currentText }}<span class="cursor">_</span></span>
    </span>
  </p>
</template>

<script setup lang="ts">
import { SLOGANS } from '~/utils/constants'

const { currentText } = useTypewriter()
const width = (s: string) => Array.from(s).reduce((n, c) => n + (c.charCodeAt(0) > 255 ? 2 : 1), 0)
const longest = SLOGANS.reduce((a, b) => width(a) >= width(b) ? a : b)
const reserve = 'touhikari@localhost:~$ ' + longest + '_'
</script>

<style lang="scss" scoped>
@use '~/styles/font-stacks' as *;
@use '~/styles/variables' as *;

.slogan {
  font-family: $font-mono;
  text-align: left;
  display: grid;
  flex: 1;
  min-width: 0;
  color: $ink;
  word-break: break-all;
  text-shadow: 0 0 5px $screen, 0 0 9px $screen;
  overflow-wrap: anywhere;
  margin: 0;
  user-select: none;
  .line, &::before { grid-area: 1 / 1; min-width: 0; }
  &::before { content: attr(data-reserve); visibility: hidden; }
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
  color: $phosphor;
  animation: blink 1s infinite;
}
</style>
