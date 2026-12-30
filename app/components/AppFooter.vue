<script setup lang="ts">
import { ref, onMounted, onUnmounted } from "vue";
import { SITE_BIRTHDAY } from "#imports";

const siteRuntimeDisplay = ref<string>("");
const isPulse = ref(false);
const currentYear = useState("copyright-year", () => new Date().getFullYear());
let intervalId: ReturnType<typeof setInterval> | null = null;
let pulseId: ReturnType<typeof setTimeout> | undefined;

async function updateSiteRuntime() {
  const siteBirthday = new Date(SITE_BIRTHDAY);
  const now = new Date();
  let timeDiff = now.getTime() - siteBirthday.getTime();

  // 重置并触发动画
  isPulse.value = false;
  clearTimeout(pulseId);
  pulseId = setTimeout(() => {
    isPulse.value = true;
  }, 50);

  if (isNaN(timeDiff) || timeDiff < 0) {
    siteRuntimeDisplay.value =
      "TouHikari [STATUS:ONLINE] System clock anomaly detected. Awaiting synchronization...";
    return;
  }

  const days = Math.floor(timeDiff / (1000 * 60 * 60 * 24));
  timeDiff -= days * (1000 * 60 * 60 * 24);

  const hours = Math.floor(timeDiff / (1000 * 60 * 60));
  timeDiff -= hours * (1000 * 60 * 60);

  const minutes = Math.floor(timeDiff / (1000 * 60));
  timeDiff -= minutes * (1000 * 60);

  const seconds = Math.floor(timeDiff / 1000);

  // Format: %dd %hh:%mm:%ss
  const runtimeString = `${days}d ${String(hours).padStart(2, "0")}h:${String(minutes).padStart(2, "0")}m:${String(seconds).padStart(2, "0")}s`;

  siteRuntimeDisplay.value = `${runtimeString}`;
}

onMounted(() => {
  // 立即更新一次
  updateSiteRuntime();
  // 每秒更新一次
  intervalId = setInterval(updateSiteRuntime, 1000);
});

onUnmounted(() => {
  clearTimeout(pulseId);
  if (intervalId) {
    clearInterval(intervalId);
  }
});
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
    <div
      id="site-runtime-display"
      :class="{ 'runtime-pulse': isPulse }"
      data-lock-marked
      data-lock-bg="#FF408020"
      data-lock-border="transparent"
    >
      <p class="runtime-container">
        <span class="runtime-prefix"
          >TouHikari [STATUS:ONLINE] LOGGED_IN_FOR:
        </span>
        <ClientOnly>
          <span class="runtime">{{ siteRuntimeDisplay }}</span>
        </ClientOnly>
      </p>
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
  margin-bottom: 20px;
}

.nuxt-link {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  vertical-align: middle;
}

#site-runtime-display {
  font-family: $font-mono;
  color: $amber;
  position: relative;
  background: transparent;
  overflow: hidden;

  &::before {
    content: "";
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: linear-gradient(
      to right,
      $cyberpunk-background-pink,
      transparent
    );
    opacity: 0;
    pointer-events: none;
    z-index: 0;
  }

  &.runtime-pulse::before {
    content: "";
    animation: flash-fade 1s ease-out forwards;
  }

  &::after {
    content: "";
    position: absolute;
    top: 0;
    left: -50%;
    width: 50%;
    height: 100%;
    background: linear-gradient(
      to right,
      transparent,
      $cyberpunk-pink,
      transparent
    );
    opacity: 0.3;
    transform: skewX(-20deg);
    pointer-events: none;
    z-index: 1;
    // opacity: 0;
  }

  &.runtime-pulse::after {
    animation: scan-slide 0.1s ease-out forwards;
  }

  .runtime-container {
    position: relative;
    z-index: 2;
    display: inline-block;
    margin: 0;
    padding: 2.5px 15px;
    word-break: break-all;
  }

  .runtime {
    color: $phosphor;
    overflow-wrap: anywhere;
  }
}

@keyframes flash-fade {
  0% {
    opacity: 1;
    box-shadow: 0 0 15px rgba($cyberpunk-background-pink, 0.1);
  }

  100% {
    opacity: 0;
    box-shadow: none;
  }
}

@keyframes scan-slide {
  0% {
    left: -50%;
    opacity: 0;
  }

  20% {
    opacity: 0.5;
  }

  100% {
    left: 100%;
    opacity: 0;
  }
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

@media (max-width: #{$breakpoint-mobile - 1px}) {
  #site-runtime-display {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
  }
}
</style>
