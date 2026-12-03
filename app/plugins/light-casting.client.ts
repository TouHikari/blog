// 光投射系统：光源固定在视口中心（可被光标微扰），标题按平行束向外散出体积光。
// 算法与参数说明见 docs/light-casting-guide.md
const SCOPE_SELECTOR = "[data-light-cast-scope]";
const CANDIDATE_SELECTOR = "h1,h2,h3,h4,h5,h6";
const OFF_SELECTOR = '[data-glow-cast="off"]';
// 宿主钩子用属性而非 class：Vue 重渲染会重写 class，但不会动它不认识的属性
const HOST_ATTR = "data-glow-cast";
const HOST_VALUE = "on";
const BEAM_CLASS = "glow-cast-beam";

// 光场按半分辨率渲染再放大：光束是低频的，字形细节由遮罩承担已经足够
const RENDER_SCALE = 0.5;
// 画布向四周外扩，必须大于最长光束，这样长度变化时不需要重新定位画布
const MAX_PAD = 160;
// 光束长度：随到光源的距离增长，再按字号档位（--glow-cast-k）拉开差距
const BEAM_MIN = 70;
const BEAM_MAX = 150;
const BEAM_RATIO = 0.16;
// 沿射线积分的光步长（CSS px）
const MARCH_STEP = 3;
// 方向过于水平时会把文字沿自身轴向拉丝，强制一个最小竖直分量
const MIN_DIR_Y = 0.45;
const ALPHA_GAIN = 0.32;
const ALPHA_MAX = 0.55;
// 方向或长度变化超过阈值才重算光场，避免滚动时每帧重绘
const REDRAW_ANGLE = (3 * Math.PI) / 180;
const REDRAW_LENGTH = 10;
const VIEWPORT_MARGIN = 200;

interface LightTokens {
  strength: number;
  radiusRatio: number;
  ease: number;
  settle: number;
}

interface BeamBox {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

interface BeamTarget {
  el: HTMLElement;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  mask: HTMLCanvasElement;
  maskCtx: CanvasRenderingContext2D;
  maskData: Uint8ClampedArray | null;
  image: ImageData | null;
  maskKey: string;
  box: BeamBox;
  rgb: [number, number, number];
  k: number;
  pageLeft: number;
  pageTop: number;
  width: number;
  height: number;
  angle: number;
  length: number;
  lastAngle: number;
  lastLength: number;
  dirty: boolean;
}

const readNumber = (styles: CSSStyleDeclaration, name: string, fallback: number) => {
  const value = Number.parseFloat(styles.getPropertyValue(name));
  return Number.isFinite(value) ? value : fallback;
};

const readCastRatio = (el: HTMLElement) => {
  const value = Number.parseFloat(getComputedStyle(el).getPropertyValue("--glow-cast-k"));
  return Number.isFinite(value) && value > 0 ? value : null;
};

// 用于取 currentColor：canvas 只认具体颜色，需要把计算值规范成 rgb 分量
let colorProbe: CanvasRenderingContext2D | null = null;
const toRgb = (color: string): [number, number, number] => {
  colorProbe ??= document.createElement("canvas").getContext("2d");
  const ctx = colorProbe;
  if (!ctx) return [255, 255, 255];

  ctx.fillStyle = "#ffffff";
  ctx.fillStyle = color;
  const value = ctx.fillStyle;

  if (value.startsWith("#")) {
    return [
      Number.parseInt(value.slice(1, 3), 16),
      Number.parseInt(value.slice(3, 5), 16),
      Number.parseInt(value.slice(5, 7), 16),
    ];
  }

  const parts = value.match(/[\d.]+/g);
  return parts && parts.length >= 3
    ? [Number(parts[0]), Number(parts[1]), Number(parts[2])]
    : [255, 255, 255];
};

// 射线 p − u·t 与光栅盒的交集 t 区间；返回 null 说明这条射线根本不经过字形
const intersectBox = (
  px: number,
  py: number,
  box: BeamBox,
  ux: number,
  uy: number,
  length: number,
): [number, number] | null => {
  let tMin = 0;
  let tMax = length;

  if (Math.abs(ux) < 1e-6) {
    if (px < box.x0 || px > box.x1) return null;
  } else {
    let near = (px - box.x1) / ux;
    let far = (px - box.x0) / ux;
    if (near > far) [near, far] = [far, near];
    tMin = Math.max(tMin, near);
    tMax = Math.min(tMax, far);
  }

  if (Math.abs(uy) < 1e-6) {
    if (py < box.y0 || py > box.y1) return null;
  } else {
    let near = (py - box.y1) / uy;
    let far = (py - box.y0) / uy;
    if (near > far) [near, far] = [far, near];
    tMin = Math.max(tMin, near);
    tMax = Math.min(tMax, far);
  }

  return tMax > tMin ? [tMin, tMax] : null;
};

export default defineNuxtPlugin((nuxtApp) => {
  if (import.meta.server) return;

  nuxtApp.hook("app:mounted", () => {
    // 触摸设备不启用；系统「减少动态效果」偏好命中时整体禁用（效果只提供完整形态）
    if (window.matchMedia("(pointer: coarse)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const init = () => {
      // dev HMR 重复初始化防护
      document.querySelectorAll(`.${BEAM_CLASS}`).forEach((node) => node.remove());
      document.querySelectorAll(`[${HOST_ATTR}]`).forEach((host) => host.removeAttribute(HOST_ATTR));

      const rootStyles = window.getComputedStyle(document.documentElement);
      const tokens: LightTokens = {
        strength: readNumber(rootStyles, "--light-mouse-strength", 0.25),
        radiusRatio: readNumber(rootStyles, "--light-mouse-radius-ratio", 0.12),
        ease: readNumber(rootStyles, "--light-mouse-ease", 0.12),
        settle: readNumber(rootStyles, "--light-mouse-settle", 0.15),
      };

      const targets: BeamTarget[] = [];
      const hosts = new Set<HTMLElement>();
      let cursorX = window.innerWidth / 2;
      let cursorY = window.innerHeight / 2;
      // 光源相对视口中心的偏移：由光标驱动，逐帧阻尼收敛
      let offsetX = 0;
      let offsetY = 0;
      let frameId = 0;
      let resizeObserver: ResizeObserver | null = null;

      const buildMask = (target: BeamTarget) => {
        const { el, mask, maskCtx, canvas } = target;
        const styles = window.getComputedStyle(el);
        const lines = el.getClientRects();

        // 折行标题的断行位置与 text-wrap 其它取值有关，复现不可靠，直接退出
        if (lines.length !== 1) {
          target.maskData = null;
          maskCtx.clearRect(0, 0, mask.width, mask.height);
          return;
        }

        const text = el.textContent ?? "";
        const font = `${styles.fontStyle} ${styles.fontWeight} ${styles.fontSize} ${styles.fontFamily}`;
        const key = `${text}|${canvas.width}x${canvas.height}|${font}`;
        if (key === target.maskKey && target.maskData) return;
        target.maskKey = key;

        maskCtx.setTransform(1, 0, 0, 1, 0, 0);
        maskCtx.clearRect(0, 0, mask.width, mask.height);

        const scale = RENDER_SCALE;
        maskCtx.scale(scale, scale);
        maskCtx.font = font;
        maskCtx.fillStyle = "#ffffff";
        maskCtx.textBaseline = "alphabetic";
        // letterSpacing 在部分 TS lib 里还没进类型，运行时才判断是否可用
        const spacing = maskCtx as CanvasRenderingContext2D & { letterSpacing?: string };
        if (spacing.letterSpacing !== undefined) spacing.letterSpacing = styles.letterSpacing;

        const metrics = maskCtx.measureText(text) as TextMetrics & {
          fontBoundingBoxAscent?: number;
          fontBoundingBoxDescent?: number;
        };
        const ascent = metrics.fontBoundingBoxAscent ?? Number.parseFloat(styles.fontSize) * 0.8;
        const descent = metrics.fontBoundingBoxDescent ?? Number.parseFloat(styles.fontSize) * 0.2;
        const lineHeight = Number.parseFloat(styles.lineHeight) || ascent + descent;

        const line = lines[0];
        const rect = el.getBoundingClientRect();
        const x = line.left - rect.left + MAX_PAD;
        const y = line.top - rect.top + MAX_PAD + (lineHeight - ascent - descent) / 2 + ascent;
        maskCtx.fillText(text, x, y);
        maskCtx.setTransform(1, 0, 0, 1, 0, 0);

        const data = maskCtx.getImageData(0, 0, mask.width, mask.height).data;
        target.maskData = data;
        target.box = {
          x0: x * scale,
          y0: (y - ascent) * scale,
          x1: (x + metrics.width) * scale,
          y1: (y + descent) * scale,
        };
      };

      const paint = (target: BeamTarget) => {
        const { canvas, ctx, maskData, box } = target;
        const width = canvas.width;
        const height = canvas.height;
        if (!maskData || !width || !height) return;

        let image = target.image;
        if (!image || image.width !== width || image.height !== height) {
          image = ctx.createImageData(width, height);
          target.image = image;
        }
        const data = image.data;
        // 上一帧的光束必须清干净，否则未命中射线的像素会残留
        data.fill(0);

        const uy = Math.max(MIN_DIR_Y, Math.abs(Math.sin(target.angle))) * (Math.sin(target.angle) >= 0 ? 1 : -1);
        const uxSign = Math.cos(target.angle) >= 0 ? 1 : -1;
        const ux = uxSign * Math.sqrt(Math.max(0, 1 - uy * uy));
        const length = target.length;
        const [r, g, b] = target.rgb;

        const step = MARCH_STEP * RENDER_SCALE;

        for (let y = 0; y < height; y += 1) {
          for (let x = 0; x < width; x += 1) {
            const range = intersectBox(x, y, box, ux, uy, length * RENDER_SCALE);
            if (!range) continue;

            let acc = 0;
            const t0 = Math.floor(range[0] / step) * step;
            const t1 = range[1];
            for (let t = t0; t < t1; t += step) {
              const sx = (x - ux * t) | 0;
              const sy = (y - uy * t) | 0;
              if (sx < 0 || sy < 0 || sx >= width || sy >= height) continue;
              const alpha = maskData[(sy * width + sx) * 4 + 3];
              if (!alpha) continue;
              const decay = 1 - t / (length * RENDER_SCALE);
              acc += (alpha / 255) * decay * decay;
            }

            if (!acc) continue;
            const index = (y * width + x) * 4;
            data[index] = r;
            data[index + 1] = g;
            data[index + 2] = b;
            data[index + 3] = Math.min(ALPHA_MAX, acc * ALPHA_GAIN) * 255;
          }
        }

        ctx.putImageData(image, 0, 0);
      };

      const measure = (target: BeamTarget) => {
        const rect = target.el.getBoundingClientRect();
        const cssWidth = Math.ceil(rect.width) + MAX_PAD * 2;
        const cssHeight = Math.ceil(rect.height) + MAX_PAD * 2;
        const pixelWidth = Math.max(1, Math.round(cssWidth * RENDER_SCALE));
        const pixelHeight = Math.max(1, Math.round(cssHeight * RENDER_SCALE));

        target.pageLeft = rect.left + window.scrollX;
        target.pageTop = rect.top + window.scrollY;
        target.width = rect.width;
        target.height = rect.height;

        if (target.canvas.width !== pixelWidth || target.canvas.height !== pixelHeight) {
          target.canvas.width = pixelWidth;
          target.canvas.height = pixelHeight;
          target.mask.width = pixelWidth;
          target.mask.height = pixelHeight;
          target.canvas.style.width = `${cssWidth}px`;
          target.canvas.style.height = `${cssHeight}px`;
          target.maskKey = "";
          target.maskData = null;
        }

        target.rgb = toRgb(window.getComputedStyle(target.el).color);
        target.dirty = true;
      };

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

      // 每帧最多重绘一个目标：光场积分是毫秒级开销，滚动时靠队列滞后而不是掉帧
      const update = () => {
        const width = window.innerWidth;
        const height = window.innerHeight;
        const scrollY = window.scrollY;
        const lightX = width / 2 + offsetX;
        const lightY = height / 2 + offsetY;
        let painted = false;
        let pending = false;

        for (const target of targets) {
          const top = target.pageTop - scrollY;
          if (top + target.height < -VIEWPORT_MARGIN || top > height + VIEWPORT_MARGIN) continue;

          const centerX = target.pageLeft + target.width / 2 - window.scrollX;
          const centerY = top + target.height / 2;
          const dx = centerX - lightX;
          const dy = centerY - lightY;
          const distance = Math.hypot(dx, dy);
          const angle = Math.atan2(dy, dx);
          const length =
            Math.min(BEAM_MAX, Math.max(BEAM_MIN, distance * BEAM_RATIO)) *
            (0.75 + target.k * 2);

          const stale =
            !Number.isFinite(target.lastAngle) ||
            Math.abs(angle - target.lastAngle) > REDRAW_ANGLE ||
            Math.abs(length - target.lastLength) > REDRAW_LENGTH;
          if (stale) {
            target.angle = angle;
            target.length = length;
            target.dirty = true;
          }

          if (!target.dirty) continue;
          if (painted) {
            pending = true;
            continue;
          }

          buildMask(target);
          paint(target);
          target.lastAngle = target.angle;
          target.lastLength = target.length;
          target.dirty = false;
          painted = true;
        }

        if (pending) schedule();
      };

      const schedule = () => {
        if (frameId) return;
        frameId = requestAnimationFrame(() => {
          frameId = 0;
          const converging = stepLight();
          update();
          if (converging) schedule();
        });
      };

      const measureAll = () => {
        pruneTargets();
        for (const target of targets) measure(target);
        schedule();
        scheduleSync();
      };

      const detach = (target: BeamTarget) => {
        target.canvas.remove();
        target.el.removeAttribute(HOST_ATTR);
        resizeObserver?.unobserve(target.el);
        hosts.delete(target.el);
      };

      const pruneTargets = () => {
        for (let index = targets.length - 1; index >= 0; index -= 1) {
          const target = targets[index];
          if (!target) continue;
          if (!target.el.isConnected) {
            detach(target);
            targets.splice(index, 1);
          }
        }
      };

      const attach = (el: HTMLElement, ratio: number) => {
        const canvas = document.createElement("canvas");
        canvas.className = BEAM_CLASS;
        canvas.setAttribute("aria-hidden", "true");
        canvas.style.left = `${-MAX_PAD}px`;
        canvas.style.top = `${-MAX_PAD}px`;

        const mask = document.createElement("canvas");
        const ctx = canvas.getContext("2d");
        const maskCtx = mask.getContext("2d", { willReadFrequently: true });
        if (!ctx || !maskCtx) return;

        el.setAttribute(HOST_ATTR, HOST_VALUE);
        el.appendChild(canvas);
        hosts.add(el);
        resizeObserver?.observe(el);

        const target: BeamTarget = {
          el,
          canvas,
          ctx,
          mask,
          maskCtx,
          maskData: null,
          image: null,
          maskKey: "",
          box: { x0: 0, y0: 0, x1: 0, y1: 0 },
          rgb: [255, 255, 255],
          k: ratio,
          pageLeft: 0,
          pageTop: 0,
          width: 0,
          height: 0,
          angle: 0,
          length: BEAM_MIN,
          lastAngle: Number.NaN,
          lastLength: Number.NaN,
          dirty: true,
        };

        measure(target);
        targets.push(target);
      };

      const syncTargets = () => {
        pruneTargets();

        for (const scope of document.querySelectorAll<HTMLElement>(SCOPE_SELECTOR)) {
          for (const el of scope.querySelectorAll<HTMLElement>(CANDIDATE_SELECTOR)) {
            if (hosts.has(el) || el.closest(OFF_SELECTOR)) continue;

            const ratio = readCastRatio(el);
            if (ratio === null) continue;

            attach(el, ratio);
          }
        }

        schedule();
      };

      resizeObserver = new ResizeObserver((entries) => {
        for (const entry of entries) {
          const target = targets.find((item) => item.el === entry.target);
          if (target) measure(target);
        }
        schedule();
      });

      // Vue 重渲染会用 textContent 覆写子节点，把画布一并抹掉，因此每次变动都先同步重连
      const repairTargets = () => {
        for (const target of targets) {
          if (!target.el.isConnected) continue;
          if (!target.canvas.isConnected) {
            target.el.setAttribute(HOST_ATTR, HOST_VALUE);
            target.el.appendChild(target.canvas);
            target.dirty = true;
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
      }).observe(document.body, { childList: true, subtree: true });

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
