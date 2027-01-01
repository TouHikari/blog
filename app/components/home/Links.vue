<template>
  <div class="links-container">
    <h2><Icon name="mdi:link-variant" aria-hidden="true" />相关链接</h2>
    <ul class="links-list">
      <li data-lock-marked>
        <a class="links" href="https://github.com/TouHikari" target="_blank" rel="noopener noreferrer"><span class="link-name">GitHub - TouHikari</span></a>
      </li>
      <li data-lock-marked>
        <a class="links" href="https://space.bilibili.com/123365221" target="_blank" rel="noopener noreferrer"><span class="link-name">bilibili | 哔哩哔哩 - HvnZ_Null</span></a>
      </li>
      <li data-lock-marked>
        <a class="links" href="https://music.163.com/#/user/home?id=436110203" target="_blank" rel="noopener noreferrer"><span class="link-name">NetEase Music | 网易云音乐 - HvnZ_Null</span></a>
      </li>
      <li>
        <NuxtLink class="links lab-link" to="/lab"><span class="link-name">实验室</span></NuxtLink>
      </li>
      <li data-lock-marked>
        <a class="links rss-link" href="/rss.xml" type="application/rss+xml" target="_blank" rel="noopener noreferrer">
          <span class="link-name"><Icon name="mdi:rss" size="16" aria-hidden="true" />RSS 订阅</span>
        </a>
      </li>
      <li data-lock-marked>
        <a class="links" href="https://notes.owo.cab/" target="_blank" rel="noopener noreferrer"><span class="link-name">拾星絮语 | 『笔记小站』</span></a>
      </li>
    </ul>
  </div>
</template>

<script lang="ts" setup>

</script>

<style scoped lang="scss">
@use '~/styles/variables' as *;
@use '~/styles/font-stacks' as *;
@use '~/styles/sidebar' as *;
@use '~/styles/link-sweep' as *;

h2 {
  @include sidebar-title;
}

.links-container {
  font-family: $font-sans;
}

.links-list {
  display: flex;
  flex-direction: column;
  margin: 0;
  list-style-type: none;
  padding: 0;
}

.links-list li {
  margin-bottom: 0.5rem;
  font-size: 14px;
}

.links {
  display: inline-block;
  max-width: 100%;
  pointer-events: none;
  overflow-wrap: anywhere;
  font-weight: 500;
  color: $home-link;
  .link-name, &::after { pointer-events: auto; cursor: pointer; }
  &::after {
    content: '↗';
    color: $phosphor;
    display: inline-block;
    padding-left: .5em;
    font-family: $font-mono;
    transition: transform .2s, color .18s;
  }

  &:is(:hover, :focus-visible) {
    .link-name { @include sweep-active; }
    &::after { color: $sweep-bg; }
  }
}

.link-name { @include sweep-base; }

.lab-link::after { content: '→'; }

.rss-link {
  pointer-events: auto;
  padding-block: 4px;
  margin-block: -4px;

  .iconify {
    margin-right: 5px;
    vertical-align: -3px;
  }

  &:not(:hover, :focus-visible) .iconify { color: $brand-glow; }
}

@media (prefers-reduced-motion: no-preference) {
  html:not(.no-art) .links {
    transition: transform .18s cubic-bezier(.22, .8, .3, 1);
    &:is(:hover, :focus-visible) {
      transform: translateX(5px);
      &::after { transform: translate(2px, -2px); }
      &.lab-link::after { transform: translateX(2px); }
    }
  }
}
</style>
