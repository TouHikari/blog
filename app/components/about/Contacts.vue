<script setup lang="ts">
defineProps<{
  rows: { label: string; icon: string; href: string; account: string }[]
  compact?: boolean
}>()
</script>

<template>
  <div class="about-contacts" :class="{ compact }">
    <a
      v-for="row in rows" :key="row.href" :href="row.href"
      :target="row.href.startsWith('https:') ? '_blank' : undefined"
      rel="nofollow noopener noreferrer"
    >
      <Icon :name="row.icon" aria-hidden="true" />
      <span>{{ compact ? row.label.split(' | ')[0] : row.label }}</span>
      <small>{{ row.account }}</small>
    </a>
  </div>
</template>

<style scoped lang="scss">
.about-contacts a {
  box-sizing: border-box;
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 9px 0;
  min-height: 54px;
  border-bottom: 1px solid var(--line);
  color: var(--paper);
  font: 500 16px/1.55 var(--sans);
  text-decoration: none;
  overflow-wrap: anywhere;

  .iconify { flex: none; color: var(--hot); }
  small { margin-left: auto; color: var(--ink); font: 14px/1.6 var(--mono); }
  &::after { content: '↗'; color: var(--mint); font: 16px var(--mono); }
  &:hover, &:focus-visible { color: var(--mint); }
}

.compact a {
  min-height: 44px;
  font-size: 14px;
  flex-wrap: wrap;

  small { color: var(--muted); font-size: 12px; }
}

@media (max-width: 650px) {
  .about-contacts a {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    gap: 2px 10px;

    small { grid-column: 2; margin: 0; font-size: 12px; }
    &::after { grid-column: 3; grid-row: 1 / 3; }
  }
}
</style>
