<script setup lang="ts">
const uid = useId()
const inks = {
  foil: ['#535095', 'var(--hot)', 'var(--paper)', '#8782de', '#5952a7', 'var(--paper)'],
  edge: ['#736bbc', '#1e1b36', '#464187', 'var(--screen)', '#817ad8'],
  lime: ['#83a710', 'var(--mint)', '#eeffac', 'var(--mint)']
}
const paint = (name: string) => `url(#${uid}-${name})`
</script>

<template>
  <svg class="search-art" aria-hidden="true" viewBox="0 0 240 120" stroke-linejoin="round">
    <defs>
      <linearGradient v-for="(colors, name) in inks" :id="`${uid}-${name}`" :key="name" x1="0" y1="90%" x2="100%" y2="10%">
        <stop v-for="(color, i) in colors" :key="i" :offset="i / (colors.length - 1)" :stop-color="color" />
      </linearGradient>
      <pattern :id="uid + '-dots'" width="4" height="4" patternUnits="userSpaceOnUse">
        <circle cx="1" cy="1" r="1" fill="var(--screen)" />
        <circle cx="3" cy="3" r=".65" fill="var(--screen)" />
      </pattern>
    </defs>
    <path d="M23 86L130 66L219 91L94 115Z" fill="var(--screen)" />
    <g transform="translate(110 59) scale(.75)">
      <g v-for="i in [0, 1, 2]" :key="i" :transform="`translate(${-87-i*9} ${-29-i*5}) rotate(${-3-i*5})`">
        <path d="M0 0H136L154 18V100H0Z" :fill="paint(i===2?'foil':'edge')" />
        <path d="M0 0H136L154 18V100H0Z" :fill="paint('dots')" stroke="var(--paper)" />
        <path d="M136 0V18H154Z" fill="var(--mint)" stroke="var(--screen)" />
        <path d="M9 11H55V25H9Z" fill="var(--screen)" />
        <path d="M10 34H115M10 42H53M10 50H121M10 58H90M10 66H107M11 76v15m5 0V76m9 0v15m5 0V76m4 0v15m8 0V76m4 0v15m6 0V76m9 0v15" stroke="var(--screen)" stroke-width="3" />
      </g>
      <g transform="translate(16 -4)">
        <g transform="rotate(32)">
          <path d="M39 -8H122Q135 0 122 12H39Z" :fill="paint('edge')" stroke="var(--paper)" />
          <path d="M57 -13H123Q135 -2 123 9H57Z" :fill="paint('lime')" />
          <path d="M57 -13H123Q135 -2 123 9H57Z" :fill="paint('dots')" stroke="var(--mint)" />
          <path d="M87 -9H119" stroke="var(--paper)" stroke-width="2.5" />
        </g>
        <circle cx="-3" cy="6" r="49" :fill="paint('edge')" stroke="var(--hot)" stroke-width="2" />
        <circle r="49" :fill="paint('lime')" />
        <circle r="49" :fill="paint('dots')" stroke="var(--mint)" />
        <circle r="39" fill="var(--screen)" stroke="var(--paper)" stroke-width="2" />
        <path d="M-31 -7Q-24 -31 -4 -32" fill="none" stroke="var(--paper)" stroke-width="3" />
        <path d="M-12 -18L-19 19M11 -18L4 19M-24 -6H21M-26 7H19" transform="rotate(-13)" fill="none" stroke="var(--mint)" stroke-width="5" />
      </g>
    </g>
  </svg>
</template>

<style scoped>
@media (prefers-reduced-motion: no-preference) {
  .search-art { animation: search-float 5s ease-in-out infinite alternate; }
}
@keyframes search-float {
  from { transform: translateY(-1.4px); }
  to { transform: translateY(1.4px); }
}
</style>
