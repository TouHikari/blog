<script setup lang="ts">
import { labWorks } from '~/utils/labWorks'

usePageSeo('实验室', '探索 TouHikari 的五件交互作品。拖动《寻光》里的曲面与星云，给镜头对焦、为屏幕调谐、敲击键帽，或拨动唱臂。')
</script>

<template>
  <div id="lab" class="inner lab">
    <div class="mast">
      <div class="heading">
        <h1 tabindex="-1">实验室</h1>
        <span class="labcode" aria-hidden="true">[ LAB ]</span>
        <svg class="glyph" viewBox="0 0 62 44" fill="none" aria-hidden="true">
          <g stroke="currentColor" stroke-width="1.45">
            <ellipse
              v-for="angle in [-22, 6, 34, 62, 90, 118]" :key="angle"
              cx="31" cy="22" rx="24" ry="7" :transform="`rotate(${angle} 31 22)`"
            />
          </g>
          <circle cx="31" cy="22" r="5" fill="currentColor" />
          <path d="M52 1L54 7L61 9L54 11L52 17L50 11L44 9L50 7Z" fill="var(--mint)" />
        </svg>
      </div>
      <span class="leader" />
    </div>
    <details class="guide">
      <summary class="how">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" aria-hidden="true">
          <rect x="1.5" y="5" width="21" height="14" rx="2" />
          <path d="M5 9h.1M9 9h.1M13 9h.1M17 9h.1M5 12h.1M9 12h.1M13 12h.1M17 12h.1M8 15h8" />
        </svg>
        操作说明
      </summary>
      <div id="instructions" class="help">
        <p><b>鼠标与触屏</b>轻点或横拖画面。上下滑动可继续浏览，点「原理」查看每件作品的玩法。</p>
        <p><b>键盘</b>Tab 选择画面，方向键微调或选键，空格或回车触发。Home 和 End 到两端，Esc 收起说明。</p>
        <p><b>减少效果</b>点顶栏星芒暂停环境动画。此时「漫游」变为「切换」，五件作品仍可手动操作。</p>
      </div>
    </details>
    <div class="gallery">
      <LabWorkCard v-for="(work, index) in labWorks" :key="work.id" :work="work" :index="index" />
    </div>
    <noscript>当前展示静态画面。启用 JavaScript 后可以拖动画面与漫游。</noscript>
    <a href="#lab" class="to-top">
      回到顶部
      <svg width="15" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M12 21V3M4 11l8-8 8 8" />
      </svg>
    </a>
  </div>
</template>

<style scoped lang="scss">
@use '~/styles/lab-title';

.lab {
  --lab-serif: 'Lab Serif', var(--news);
  --peach: #ff987d;
  --mast-top: clamp(22px, 3.4vh, 45px);
  --title-size: clamp(38px, 3.35vw, 50px);
  position: relative;
  flex-direction: column;
  font: 500 15px/1.65 var(--sans);
  letter-spacing: normal;
}

.mast, .heading, .how, .to-top { display: flex; align-items: center; }
.mast {
  padding: var(--mast-top) 116px clamp(17px, 2.55vh, 34px) 0;
  gap: 28px;
}
.heading { align-items: baseline; gap: 14px; }
h1 {
  margin: 0;
  color: var(--paper);
  font: 900 var(--title-size)/1.22 var(--lab-serif);
  letter-spacing: .02em;
}
.labcode { font: 700 13px/1.3 var(--mono); color: var(--mint); white-space: nowrap; }
.glyph { height: 44px; width: 62px; align-self: center; order: -1; color: var(--hot); }
.leader {
  flex: 1;
  height: 9px;
  mask: linear-gradient(to right, #000a, transparent);
  background: radial-gradient(color-mix(in srgb, var(--muted) 55%, transparent) .8px, transparent .9px) 0 0/4px 4px;
}
.how, .to-top {
  gap: 7px;
  cursor: pointer;
  color: var(--muted);
  font-size: 13px;
  min-height: 40px;
  line-height: 1.3;
}
.how {
  position: absolute;
  right: 0;
  top: calc(var(--mast-top) + var(--title-size) * .61 - 20px);
  list-style: none;
}
.how::-webkit-details-marker { display: none; }
.to-top { align-self: flex-end; margin-top: 16px; font-size: 12px; }
.how:hover, .guide[open] .how, .to-top:hover { color: var(--mint); }
.help { display: flex; gap: 24px; justify-content: space-between; }
.help p { margin: 0; padding-bottom: 24px; font-size: 14px; flex: 1; }
.help b { color: var(--hot); margin-right: 1em; }
.gallery {
  position: relative;
  display: grid;
  align-items: start;
  isolation: isolate;
  overflow-anchor: none;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: clamp(10px, 1.6vh, 27px) 26px;
}
noscript { font-size: 14px; color: var(--muted); }

@media (max-width: 1023px) {
  .gallery { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 20px; }
}
@media (max-width: 767px) {
  .lab { --mast-top: 20px; --title-size: 32px; }
  .mast { padding: 20px 0 18px; }
  .leader { display: none; }
  .heading { gap: 8px; }
  .labcode { font-size: 10.5px; }
  .glyph { width: 38px; height: 31px; }
  .how, .to-top { font-size: 12px; gap: 5px; }
  .how svg { width: 17px; }
  .help { flex-direction: column; gap: 9px; margin-bottom: 22px; }
  .help p { padding: 0; font-size: 13px; }
  .gallery { gap: 14px; }
}
@media (max-width: 365px) {
  .how svg, .labcode { display: none; }
  .gallery { grid-template-columns: 100%; gap: 16px; }
}
</style>
