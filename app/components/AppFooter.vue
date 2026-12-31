<script setup lang="ts">
const currentYear = useState("copyright-year", () => new Date().getFullYear());
</script>

<template>
  <div
    class="footer-container"
    data-lock-container
  >
    <p
      class="greetings"
      data-lock-marked
      data-lock-bg="#FFBE0B0D"
      data-lock-border="transparent"
    >
      <strong class="greetings-strong">----- W E L L C O M E -----</strong>
    </p>
    <div class="info">
      <div
        class="copyright"
        data-lock-marked
      >
        © {{ currentYear }}
        <a
          href="https://github.com/TouHikari/blog"
          target="_blank"
          rel="noopener noreferrer"
          >TouHikari's Blog</a
        >
      </div>
      <div
        class="driver"
        data-lock-marked
      >
        Powered by
        <a
          class="nuxt-link"
          href="https://nuxt.com/"
          target="_blank"
          rel="noopener noreferrer"
        >
          <Icon name="simple-icons:nuxt" size="16" aria-hidden="true" />
          Nuxt 4 </a
        >.
      </div>
    </div>
    <a
      class="rss-link"
      href="/rss.xml"
      type="application/rss+xml"
      target="_blank"
      rel="noopener noreferrer"
    ><Icon name="mdi:rss" size="16" aria-hidden="true" />RSS 订阅</a>
    <div id="site-runtime-display">
      <ClientOnly fallback="ONLINE / LOGGED_IN_FOR">
        <SiteUptime />
      </ClientOnly>
    </div>
    <div
      class="beian"
      data-lock-marked
    >
      <a
        class="beian-link"
        href="https://beian.miit.gov.cn/"
        target="_blank"
        rel="noopener noreferrer"
        >陕ICP备2025068002号</a
      >
    </div>
  </div>
</template>

<style lang="scss" scoped>
@use "~/styles/font-stacks" as *;
@use "~/styles/variables" as *;
@use "~/styles/terminal-glow" as *;

.footer-container {
  display: flex;
  flex-direction: column;
  text-align: center;
  font: .875rem/1.8 $font-mono;
  border-top: 1px solid $rule;
  padding: 1.5rem 1rem 2rem;
  margin-top: 1.5rem;
  user-select: none;
}

.greetings {
  color: $amber;
  cursor: default;
  position: relative;
  z-index: 0;
  padding: 5px 0;

  &::before {
    content: "";
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    animation: yellow-breathing 2s infinite ease-in-out;
    opacity: 0;
    transition: opacity 0.5s ease;
    z-index: -1;
  }

  &:hover::before {
    opacity: 1;
  }

  .greetings-strong {
    position: relative;
    z-index: 1;
    transition: all 0.1s ease-in-out;

    &:hover {
      text-shadow:
        0 0 5px currentcolor,
        0 0 21px currentcolor;
      @include flicker-effect();
    }
  }
}

.info {
  display: flex;
  flex-direction: column;
  text-align: center;
  margin-bottom: 4px;
}

.rss-link {
  --footer-link: #{$home-link};
  align-self: center;
  padding: 5px 8px;
  margin-bottom: 11px;

  .iconify {
    margin-right: 5px;
    vertical-align: -3px;
  }

  &:not(:hover, :focus-visible) .iconify { color: $brand-glow; }
}

.nuxt-link {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  vertical-align: middle;
}

#site-runtime-display {
  min-height: calc(42px + 1.24 * clamp(18px, 4.6vw, 23px));
  color: $muted;
}

.beian {
  margin-top: 20px;
}

@keyframes yellow-breathing {
  0%,
  100% {
    background-color: rgba($cyberpunk-yellow, 0);
    box-shadow: 0 0 5px rgba($cyberpunk-yellow, 0);
  }

  50% {
    background-color: rgba($cyberpunk-yellow, 0.1);
    box-shadow: 0 0 15px rgba($cyberpunk-yellow, 0.1);
  }
}

</style>
