// 光投射：GPU Gems 3《Volumetric Light Scattering as a Post-Process》的体积光散射后处理。
// 标题字形先栅格化成光源纹理，再在整个视口上做径向采样累积。
// 参数与调参结论见 docs/light-casting-guide.md
const SCOPE_SELECTOR = "[data-light-cast-scope]";
const HEADING_SELECTOR = "h1,h2,h3,h4,h5,h6";
const CANVAS_CLASS = "god-rays-canvas";
// 采样次数固定（GLSL ES 1.0 的循环上界必须是常量），density 负责步长
const SAMPLES = 64;
// 光源纹理按半分辨率栅格化：光束本身是低频的，字形由 CSS 文字本体承担清晰度
const SOURCE_SCALE = 0.6;
const LIGHT_EASE = 0.12;
const LIGHT_SETTLE = 0.2;
const VIEWPORT_MARGIN = 160;

interface RayParams {
  density: number;
  weight: number;
  decay: number;
  exposure: number;
  outward: number;
  mouseStrength: number;
}

const readNumber = (styles: CSSStyleDeclaration, name: string, fallback: number) => {
  const value = Number.parseFloat(styles.getPropertyValue(name));
  return Number.isFinite(value) ? value : fallback;
};

export default defineNuxtPlugin((nuxtApp) => {
  if (import.meta.server) return;

  nuxtApp.hook("app:mounted", () => {
    // 触摸设备不启用；系统「减少动态效果」偏好命中时整体禁用（效果只提供完整形态）
    if (window.matchMedia("(pointer: coarse)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const init = () => {
      // dev HMR 重复初始化防护
      document.querySelectorAll(`.${CANVAS_CLASS}`).forEach((node) => node.remove());

      const canvas = document.createElement("canvas");
      canvas.className = CANVAS_CLASS;
      canvas.setAttribute("aria-hidden", "true");
      document.body.appendChild(canvas);

      const gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true });
      if (!gl) return;

      const rootStyles = window.getComputedStyle(document.documentElement);
      const params: RayParams = {
        density: readNumber(rootStyles, "--godrays-density", 0.1),
        weight: readNumber(rootStyles, "--godrays-weight", 1),
        decay: readNumber(rootStyles, "--godrays-decay", 0.93),
        exposure: readNumber(rootStyles, "--godrays-exposure", 2),
        outward: readNumber(rootStyles, "--godrays-outward", 1),
        mouseStrength: readNumber(rootStyles, "--godrays-mouse-strength", 0.04),
      };

      const vertexShader = `
        attribute vec2 aPos;
        varying vec2 vUv;
        void main() {
          vUv = aPos * 0.5 + 0.5;
          gl_Position = vec4(aPos, 0.0, 1.0);
        }`;

      const fragmentShader = `
        precision mediump float;
        varying vec2 vUv;
        uniform sampler2D uSource;
        uniform vec2 uLight;
        uniform float uDensity;
        uniform float uWeight;
        uniform float uDecay;
        uniform float uExposure;
        uniform float uDirection;

        void main() {
          vec2 delta = (vUv - uLight) * (uDensity / float(${SAMPLES})) * uDirection;
          vec2 uv = vUv;
          float decay = 1.0;
          vec3 sum = texture2D(uSource, uv).rgb * uWeight;
          for (int i = 0; i < ${SAMPLES}; i++) {
            uv -= delta;
            sum += texture2D(uSource, uv).rgb * decay * uWeight;
            decay *= uDecay;
          }
          vec3 color = sum * uExposure / float(${SAMPLES});
          float alpha = clamp(max(color.r, max(color.g, color.b)), 0.0, 1.0);
          gl_FragColor = vec4(color, alpha);
        }`;

      const compile = (type: number, source: string) => {
        const shader = gl.createShader(type);
        if (!shader) return null;
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
          gl.deleteShader(shader);
          return null;
        }
        return shader;
      };

      const vertex = compile(gl.VERTEX_SHADER, vertexShader);
      const fragment = compile(gl.FRAGMENT_SHADER, fragmentShader);
      if (!vertex || !fragment) return;

      const program = gl.createProgram();
      gl.attachShader(program, vertex);
      gl.attachShader(program, fragment);
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
      gl.useProgram(program);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

      const buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const position = gl.getAttribLocation(program, "aPos");
      gl.enableVertexAttribArray(position);
      gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

      const texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

      const uniforms: Record<string, WebGLUniformLocation | null> = {};
      for (const name of ["uSource", "uLight", "uDensity", "uWeight", "uDecay", "uExposure", "uDirection"]) {
        uniforms[name] = gl.getUniformLocation(program, name);
      }

      const source = document.createElement("canvas");
      const sourceCtx = source.getContext("2d");

      let dpr = 1;
      let sourceWidth = 1;
      let sourceHeight = 1;
      let needsSource = true;
      let frameId = 0;

      // 光源锚定视口中心，光标只提供一个很小的偏移（微扰）
      const centerX = () => window.innerWidth / 2;
      const centerY = () => window.innerHeight / 2;
      const target = { x: centerX(), y: centerY() };
      const light = { x: target.x, y: target.y };

      const resize = () => {
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        const width = window.innerWidth;
        const height = window.innerHeight;
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;
        sourceWidth = Math.max(1, Math.round(width * SOURCE_SCALE));
        sourceHeight = Math.max(1, Math.round(height * SOURCE_SCALE));
        source.width = sourceWidth;
        source.height = sourceHeight;
        needsSource = true;
      };

      // 把参与投射的标题字形栅格化成光源纹理；正文不参与
      const buildSource = () => {
        if (!sourceCtx) return;
        sourceCtx.setTransform(1, 0, 0, 1, 0, 0);
        sourceCtx.clearRect(0, 0, sourceWidth, sourceHeight);
        sourceCtx.scale(SOURCE_SCALE, SOURCE_SCALE);
        sourceCtx.fillStyle = "#ffffff";
        sourceCtx.textBaseline = "middle";

        for (const scope of document.querySelectorAll<HTMLElement>(SCOPE_SELECTOR)) {
          for (const heading of scope.querySelectorAll<HTMLElement>(HEADING_SELECTOR)) {
            const rect = heading.getBoundingClientRect();
            if (rect.bottom < -VIEWPORT_MARGIN || rect.top > window.innerHeight + VIEWPORT_MARGIN) continue;
            // 折行标题用 fillText 复现断行不可靠，直接跳过（当前站点的标题均为单行）
            if (heading.getClientRects().length !== 1) continue;

            const styles = window.getComputedStyle(heading);
            sourceCtx.font = `${styles.fontStyle} ${styles.fontWeight} ${styles.fontSize} ${styles.fontFamily}`;
            sourceCtx.fillText(heading.textContent?.trim() ?? "", rect.left, rect.top + rect.height / 2);
          }
        }

        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      };

      const render = () => {
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.uniform1i(uniforms.uSource ?? null, 0);
        // 纹理原点在左下，光源的 y 需要翻转
        gl.uniform2f(
          uniforms.uLight ?? null,
          light.x / window.innerWidth,
          1 - light.y / window.innerHeight,
        );
        gl.uniform1f(uniforms.uDensity ?? null, params.density);
        gl.uniform1f(uniforms.uWeight ?? null, params.weight);
        gl.uniform1f(uniforms.uDecay ?? null, params.decay);
        gl.uniform1f(uniforms.uExposure ?? null, params.exposure);
        gl.uniform1f(uniforms.uDirection ?? null, params.outward);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      };

      const tick = () => {
        frameId = 0;

        let moving = false;
        const dx = target.x - light.x;
        const dy = target.y - light.y;
        if (Math.abs(dx) > LIGHT_SETTLE || Math.abs(dy) > LIGHT_SETTLE) {
          light.x += dx * LIGHT_EASE;
          light.y += dy * LIGHT_EASE;
          moving = true;
        } else if (dx !== 0 || dy !== 0) {
          light.x = target.x;
          light.y = target.y;
        }

        if (needsSource) {
          buildSource();
          needsSource = false;
        }
        render();
        if (moving) schedule();
      };

      const schedule = () => {
        if (frameId) return;
        frameId = requestAnimationFrame(tick);
      };

      const invalidateSource = () => {
        needsSource = true;
        schedule();
      };

      resize();
      buildSource();
      render();

      window.addEventListener(
        "mousemove",
        (event: MouseEvent) => {
          const cx = centerX();
          const cy = centerY();
          target.x = cx + (event.clientX - cx) * params.mouseStrength;
          target.y = cy + (event.clientY - cy) * params.mouseStrength;
          schedule();
        },
        { passive: true },
      );

      document.addEventListener("mouseleave", () => {
        target.x = centerX();
        target.y = centerY();
        schedule();
      });

      window.addEventListener("scroll", invalidateSource, { passive: true });
      window.addEventListener("resize", () => {
        target.x = centerX();
        target.y = centerY();
        resize();
        schedule();
      });
      // 字体与图片晚到会改变文字位置，但不一定触发 resize
      window.addEventListener("load", invalidateSource);
      document.fonts?.ready.then(invalidateSource);

      // 正文由查询异步返回：标题可能在首帧之后才进入 DOM，靠 DOM 变化补齐光源纹理
      let syncTimer: ReturnType<typeof setTimeout> | null = null;
      new MutationObserver(() => {
        if (syncTimer !== null) return;
        syncTimer = setTimeout(() => {
          syncTimer = null;
          invalidateSource();
        }, 120);
      }).observe(document.body, { childList: true, subtree: true });

      nuxtApp.hook("page:finish", invalidateSource);
    };

    // 首次建层等 Suspense 解析完，避免和水合抢主线程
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
