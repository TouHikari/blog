// 光投射系统：光源固定在视口中心（可被光标微扰），发光文字按位似模型向外投出投影。
// 设计与参数说明见 docs/light-casting-guide.md
const SCOPE_SELECTOR = "[data-light-cast-scope]";
// 只投标题：正文字内联元素（`strong`）故意不在候选集里
const CANDIDATE_SELECTOR = "h1,h2,h3,h4,h5,h6";
const OFF_SELECTOR = '[data-glow-cast="off"]';
// 宿主钩子用属性而非 class：Vue 重渲染会重写 class，但不会动它不认识的属性
const HOST_ATTR = "data-glow-cast";
const HOST_VALUE = "on";
const LAYER_CLASS = "glow-cast-layer";
const BAND_ATTR = "data-glow-band";

// 视口外元素不写变换；留出缓冲，让边缘元素在进入视口前就已就位
const VIEWPORT_MARGIN = 160;
// 亚像素位移不值得触发一次样式写入
const WRITE_EPSILON = 0.01;

type Band = "near" | "mid" | "far";

interface LightTokens {
  strength: number;
  radiusRatio: number;
  ease: number;
  settle: number;
  bandNear: number;
  bandFar: number;
  bandHysteresis: number;
}

interface CastTarget {
  el: HTMLElement;
  layer: HTMLElement;
  k: number;
  pageLeft: number;
  pageTop: number;
  width: number;
  height: number;
  band: Band | null;
  lastX: number;
  lastY: number;
}

const readNumber = (styles: CSSStyleDeclaration, name: string, fallback: number) => {
  const value = Number.parseFloat(styles.getPropertyValue(name));
  return Number.isFinite(value) ? value : fallback;
};

const readCastRatio = (el: HTMLElement) => {
  const value = Number.parseFloat(getComputedStyle(el).getPropertyValue("--glow-cast-k"));
  return Number.isFinite(value) && value > 0 ? value : null;
};

// 读宿主文字时必须排除投影层自身，否则重连时会把光斑文字再复制一份
const hostText = (el: HTMLElement, layer: HTMLElement) => {
  let text = "";
  for (const node of el.childNodes) {
    if (node !== layer) text += node.textContent ?? "";
  }
  return text;
};

// 迟滞按当前档位放宽阈值，避免光源在阈值附近来回漂时反复改写属性
const resolveBand = (u: number, current: Band | null, tokens: LightTokens): Band => {
  if (current === null) {
    return u < tokens.bandNear ? "near" : u < tokens.bandFar ? "mid" : "far";
  }

  const h = tokens.bandHysteresis;

  if (current === "near") {
    return u < tokens.bandNear + h ? "near" : u < tokens.bandFar + h ? "mid" : "far";
  }
  if (current === "mid") {
    return u < tokens.bandNear - h ? "near" : u < tokens.bandFar + h ? "mid" : "far";
  }
  return u < tokens.bandNear - h ? "near" : u < tokens.bandFar - h ? "mid" : "far";
};

export default defineNuxtPlugin((nuxtApp) => {
  if (import.meta.server) return;

  nuxtApp.hook("app:mounted", () => {
    // 触摸设备不启用；系统「减少动态效果」偏好命中时整体禁用（效果只提供完整形态）
    if (window.matchMedia("(pointer: coarse)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const init = () => {
      // dev HMR 重复初始化防护
      document.querySelectorAll(`.${LAYER_CLASS}`).forEach((layer) => layer.remove());
      document.querySelectorAll(`[${HOST_ATTR}]`).forEach((host) => {
        host.removeAttribute(HOST_ATTR);
        host.removeAttribute(BAND_ATTR);
      });

      const rootStyles = window.getComputedStyle(document.documentElement);
      const tokens: LightTokens = {
        strength: readNumber(rootStyles, "--light-mouse-strength", 0.25),
        radiusRatio: readNumber(rootStyles, "--light-mouse-radius-ratio", 0.12),
        ease: readNumber(rootStyles, "--light-mouse-ease", 0.12),
        settle: readNumber(rootStyles, "--light-mouse-settle", 0.15),
        bandNear: readNumber(rootStyles, "--light-band-near", 0.35),
        bandFar: readNumber(rootStyles, "--light-band-far", 0.7),
        bandHysteresis: readNumber(rootStyles, "--light-band-hysteresis", 0.05),
      };

      const targets: CastTarget[] = [];
      const hosts = new Set<HTMLElement>();
      let cursorX = window.innerWidth / 2;
      let cursorY = window.innerHeight / 2;
      // 光源相对视口中心的偏移：由光标驱动，逐帧阻尼收敛
      let offsetX = 0;
      let offsetY = 0;
      let frameId = 0;
      let resizeObserver: ResizeObserver | null = null;

      const measure = (target: CastTarget) => {
        const rect = target.el.getBoundingClientRect();
        target.pageLeft = rect.left + window.scrollX;
        target.pageTop = rect.top + window.scrollY;
        target.width = rect.width;
        target.height = rect.height;

        const ratio = readCastRatio(target.el);
        if (ratio !== null) target.k = ratio;

        // 位置变了，已写入的变换与档位判定同时作废
        target.lastX = Number.NaN;
        target.lastY = Number.NaN;
        target.band = null;
      };

      const render = () => {
        const scrollX = window.scrollX;
        const scrollY = window.scrollY;
        const width = window.innerWidth;
        const height = window.innerHeight;
        const lightX = width / 2 + offsetX;
        const lightY = height / 2 + offsetY;
        const radius = Math.hypot(width, height) / 2;

        for (const target of targets) {
          const top = target.pageTop - scrollY;
          if (top + target.height < -VIEWPORT_MARGIN || top > height + VIEWPORT_MARGIN) {
            continue;
          }

          // 位似投影：位移 = k × (光源 − 宿主原点)，缩放 = 1 + k
          const x = target.k * (lightX - (target.pageLeft - scrollX));
          const y = target.k * (lightY - top);
          // 缓存为 NaN 表示尚未写过，不能参与差值比较（NaN 比较恒为 false）
          const moved =
            Number.isFinite(target.lastX) && Number.isFinite(target.lastY)
              ? Math.abs(x - target.lastX) > WRITE_EPSILON ||
                Math.abs(y - target.lastY) > WRITE_EPSILON
              : true;
          if (moved) {
            target.lastX = x;
            target.lastY = y;
            const scale = (1 + target.k).toFixed(3);
            target.layer.style.transform =
              `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${scale})`;
          }

          const centerX = target.pageLeft + target.width / 2 - scrollX;
          const centerY = target.pageTop + target.height / 2 - scrollY;
          const u = Math.hypot(centerX - lightX, centerY - lightY) / radius;
          const band = resolveBand(u, target.band, tokens);
          if (band !== target.band) {
            target.band = band;
            target.el.setAttribute(BAND_ATTR, band);
          }
        }
      };

      // 返回 true 表示光源仍在收敛，需要继续排帧
      const stepLight = () => {
        const width = window.innerWidth;
        const height = window.innerHeight;
        const limit = Math.hypot(width, height) * tokens.radiusRatio;

        let x = (cursorX - width / 2) * tokens.strength;
        let y = (cursorY - height / 2) * tokens.strength;
        const distance = Math.hypot(x, y);
        if (distance > limit) {
          const clamp = limit / distance;
          x *= clamp;
          y *= clamp;
        }

        offsetX += (x - offsetX) * tokens.ease;
        offsetY += (y - offsetY) * tokens.ease;

        if (Math.abs(x - offsetX) < tokens.settle && Math.abs(y - offsetY) < tokens.settle) {
          offsetX = x;
          offsetY = y;
          return false;
        }
        return true;
      };

      const schedule = () => {
        if (frameId) return;
        frameId = requestAnimationFrame(() => {
          frameId = 0;
          const converging = stepLight();
          render();
          if (converging) schedule();
        });
      };

      const measureAll = () => {
        pruneTargets();
        for (const target of targets) measure(target);
        render();
        scheduleSync();
      };

      const detach = (target: CastTarget) => {
        target.layer.remove();
        target.el.removeAttribute(HOST_ATTR);
        target.el.removeAttribute(BAND_ATTR);
        resizeObserver?.unobserve(target.el);
        hosts.delete(target.el);
      };

      const pruneTargets = () => {
        for (let index = targets.length - 1; index >= 0; index -= 1) {
          const target = targets[index];
          if (!target) continue;
          // 跨行片段的内联宿主无法在单一线框内复现断行，投影会塌成零宽竖排
          if (!target.el.isConnected || target.el.getClientRects().length > 1) {
            detach(target);
            targets.splice(index, 1);
          }
        }
      };

      const attach = (el: HTMLElement, ratio: number) => {
        const layer = document.createElement("div");
        layer.className = LAYER_CLASS;
        layer.setAttribute("aria-hidden", "true");
        layer.setAttribute("inert", "");
        // 只复制文字：光斑是单色的，内联结构无意义，反而带来重复链接与 id 冲突；
        // 排版属性（字体、字号、行高、对齐、折行）全部从宿主继承，折行结果与原文一致
        layer.textContent = el.textContent;

        el.setAttribute(HOST_ATTR, HOST_VALUE);
        el.appendChild(layer);
        hosts.add(el);
        resizeObserver?.observe(el);

        const target: CastTarget = {
          el,
          layer,
          k: ratio,
          pageLeft: 0,
          pageTop: 0,
          width: 0,
          height: 0,
          band: null,
          lastX: Number.NaN,
          lastY: Number.NaN,
        };
        measure(target);
        targets.push(target);
      };

      const syncTargets = () => {
        pruneTargets();

        for (const scope of document.querySelectorAll<HTMLElement>(SCOPE_SELECTOR)) {
          for (const el of scope.querySelectorAll<HTMLElement>(CANDIDATE_SELECTOR)) {
            if (hosts.has(el) || el.closest(OFF_SELECTOR)) continue;
            if (el.getClientRects().length > 1) continue;

            const ratio = readCastRatio(el);
            if (ratio === null) continue;

            attach(el, ratio);
          }
        }

        // 先完成定位再绘制，避免投影层在原点闪现一帧
        render();
      };

      resizeObserver = new ResizeObserver((entries) => {
        for (const entry of entries) {
          const target = targets.find((item) => item.el === entry.target);
          if (target) measure(target);
        }
        schedule();
      });

      // Vue 重渲染会用 textContent 覆写静态文字子节点，把我们插入的层一并抹掉，
      // 因此每次 DOM 变化都先同步重连（微任务内完成，不会闪一帧）
      const repairTargets = () => {
        for (const target of targets) {
          if (!target.el.isConnected) continue;

          if (!target.layer.isConnected) {
            target.el.setAttribute(HOST_ATTR, HOST_VALUE);
            target.el.appendChild(target.layer);
          }

          const text = hostText(target.el, target.layer);
          if (target.layer.textContent !== text) {
            target.layer.textContent = text;
            measure(target);
            schedule();
          }
        }
      };

      // 正文由查询异步返回，page:finish 时标题可能还不在 DOM 里，只能靠观察 DOM 补齐；
      // 合并到一次延迟任务，避免大量节点插入时逐条重建
      let syncTimer: ReturnType<typeof setTimeout> | null = null;
      const scheduleSync = () => {
        if (syncTimer !== null) return;
        syncTimer = setTimeout(() => {
          syncTimer = null;
          syncTargets();
        }, 120);
      };

      new MutationObserver(() => {
        repairTargets();
        scheduleSync();
      }).observe(document.body, {
        childList: true,
        subtree: true,
      });

      syncTargets();


      window.addEventListener(
        "mousemove",
        (event: MouseEvent) => {
          cursorX = event.clientX;
          cursorY = event.clientY;
          schedule();
        },
        { passive: true },
      );

      document.addEventListener("mouseleave", () => {
        cursorX = window.innerWidth / 2;
        cursorY = window.innerHeight / 2;
        schedule();
      });

      window.addEventListener("scroll", schedule, { passive: true });
      window.addEventListener("resize", measureAll);
      // 字体与图片晚到会改变文字位置，但不一定改变宿主尺寸，ResizeObserver 抓不到
      window.addEventListener("load", measureAll);
      document.fonts?.ready.then(measureAll);

      nuxtApp.hook("page:finish", () => {
        scheduleSync();
      });
    };

    // 首次注入必须等 Suspense 解析完，否则会在水合前插节点，触发整个子树的水合不匹配
    let started = false;
    const start = () => {
      if (started) return;
      started = true;
      init();
    };

    nuxtApp.hook("app:suspense:resolve", () => {
      requestAnimationFrame(start);
    });
    nuxtApp.hook("page:finish", () => start());

    // 兜底：上述钩子都未触发（或已在水合前就触发完）时也要初始化
    setTimeout(start, 1200);
  });
});
