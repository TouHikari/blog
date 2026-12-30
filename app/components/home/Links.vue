<template>
  <div class="links-container">
    <h2><Icon name="mdi:link-variant" aria-hidden="true" />相关链接</h2>
    <ul class="links-list">
      <li data-lock-marked>
        <a class="links" href="https://github.com/TouHikari" target="_blank" rel="noopener noreferrer">GitHub - TouHikari</a>
      </li>
      <li data-lock-marked>
        <a class="links" href="https://space.bilibili.com/123365221" target="_blank" rel="noopener noreferrer">bilibili | 哔哩哔哩 - HvnZ_Null</a>
      </li>
      <li data-lock-marked>
        <a class="links" href="https://music.163.com/#/user/home?id=436110203" target="_blank" rel="noopener noreferrer">NetEase Music | 网易云音乐 - HvnZ_Null</a>
      </li>
      <li data-lock-marked>
        <a class="links" href="https://notes.owo.cab/" target="_blank" rel="noopener noreferrer">拾星絮语 | 『笔记小站』</a>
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
  display: inline;
  font-weight: 500;
  &::after { content: ' ↗'; font-family: $font-mono; }

  &:hover {
    color: $amber;
    text-decoration: underline;
    text-underline-offset: .2em;
  }
}
</style>
