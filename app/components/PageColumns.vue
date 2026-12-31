<script setup lang="ts">
import type { Article } from '~/types'
import { useHeadingDepth } from '~/composables/useHeadingDepth'
import ContentAlert from '~/components/content/Alert.vue'

defineProps<{ article?: Article | null }>()
const heading = useHeadingDepth()
const route = useRoute()
const showLicense = computed(() => route.meta.hideLicense !== true)
</script>

<template>
  <div class="page-frame">
    <div ref="heading" class="inner page-heading">
      <BlogTitle :article="article" />
    </div>
    <div class="content-container">
      <div class="inner columns">
        <div class="main-column">
          <div class="content-prose">
            <slot />
            <ContentAlert v-if="showLicense" type="info" license>
              本文采用 <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">知识共享署名-相同方式共享 4.0 国际许可协议</a> 进行许可。
            </ContentAlert>
          </div>
          <slot name="after" />
        </div>
        <aside v-if="$slots.aside" class="page-tools">
          <slot name="aside" />
        </aside>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
@use '~/styles/variables' as *;

.content-container {
  position: relative;
  border-top: 1px solid $rule;
  padding: 28px 0 48px;
  overflow-wrap: anywhere;
}

.columns {
  display: grid;
  grid-template-columns: $page-columns;
  align-items: start;
  gap: 32px var(--column-gap);
}

.main-column, .page-tools { min-width: 0; }
.page-tools {
  position: sticky;
  top: calc(var(--header-height) + 32px);
}

@media (max-width: #{$breakpoint-tablet - 1px}) {
  .columns { grid-template-columns: minmax(0, 1fr); }
  .page-tools { position: static; }
  .content-container { padding-top: 20px; }
}
</style>
