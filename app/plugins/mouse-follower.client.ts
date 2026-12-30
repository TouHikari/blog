import { createMagnet } from "~/art/magnet";

const MARKED_SELECTOR = ".header-container .nav-items a, .header-container .navbar button, .feed-heading > a, .reader button";
const EXCLUDED = "dialog, [inert], [hidden], [aria-disabled=true], :disabled";
const TEXT = "article, .blog-item, pre, input, textarea, select, a, button, [contenteditable]";

export default defineNuxtPlugin((nuxtApp) => {
  if (import.meta.server) return;

  const router = useRouter();
  nuxtApp.hook("app:mounted", () => {
    const enabled = matchMedia("(pointer:fine) and (hover:hover) and (prefers-reduced-motion:no-preference)");
    const controller = new AbortController();
    const { signal } = controller;
    const dispose = () => controller.abort();
    nuxtApp.vueApp.onUnmount(dispose);
    if (import.meta.hot) import.meta.hot.dispose(dispose);

    const init = () => {
      if (signal.aborted) return;
      const root = document.documentElement;
      const follower = createMagnet();

      let mouseX = 0;
      let mouseY = 0;
      let targetElement: HTMLElement | null = null;
      let eventTarget: Element | null = null;
      let frame = 0;
      let visible = false;
      let rectDirty = true;
      const cachedRects = new Map<HTMLElement, DOMRect>();
      const resizeObserver = new ResizeObserver(() => {
        rectDirty = true;
        if (visible) scheduleUpdate();
      });

      const clear = () => {
        cancelAnimationFrame(frame);
        frame = 0;
        eventTarget = targetElement = null;
        if (visible) follower.hide();
        visible = false;
      };

      const blocked = () => !enabled.matches || document.hidden || root.classList.contains("no-art") ||
        document.querySelector("dialog[open]") !== null || !window.getSelection()?.isCollapsed;

      const observeTarget = (el: HTMLElement) => {
        if (!cachedRects.has(el)) resizeObserver.observe(el);
        const rect = el.getBoundingClientRect();
        cachedRects.set(el, rect);
        return rect;
      };

      const measure = () => {
        const controls = document.querySelectorAll<HTMLElement>(MARKED_SELECTOR);
        for (const el of cachedRects.keys()) {
          if (!el.isConnected || !el.matches(MARKED_SELECTOR)) {
            resizeObserver.unobserve(el);
            cachedRects.delete(el);
          }
        }
        for (const control of controls) {
          if (!control.closest("dialog")) observeTarget(control);
        }
        rectDirty = false;
      };

      const aim = (element: Element) => {
        if (!element.isConnected || element.closest(EXCLUDED)) return false;
        const target = element.closest<HTMLElement>(MARKED_SELECTOR);
        if (!target && element.closest(TEXT)) return false;
        if (rectDirty) measure();
        let distance = 56;
        let rect: DOMRect | undefined;
        if (target) {
          rect = cachedRects.get(target) ?? observeTarget(target);
          if (!rect?.width || !rect.height) return false;
        } else {
          for (const [control, box] of cachedRects) {
            if (!box.width || !box.height || control.closest(EXCLUDED)) continue;
            distance = Math.min(distance, Math.hypot(
              Math.max(0, box.left - mouseX, mouseX - box.right),
              Math.max(0, box.top - mouseY, mouseY - box.bottom),
            ));
          }
          if (distance >= 56) return false;
        }
        targetElement = target;
        follower.aim(mouseX, mouseY, rect, !!target?.matches(".nav-items a"), distance);
        return true;
      };

      const update = (now: number) => {
        frame = 0;
        if (eventTarget || rectDirty) {
          const current = eventTarget ?? document.elementFromPoint(mouseX, mouseY);
          eventTarget = null;
          if (!current || blocked() || !aim(current)) return clear();
        }
        if (targetElement && !targetElement.isConnected) return clear();
        visible = true;
        if (follower.step(now)) scheduleUpdate();
      };

      const scheduleUpdate = () => {
        if (!frame) frame = requestAnimationFrame(update);
      };

      const handleMouseMove = (e: PointerEvent) => {
        if (e.pointerType !== "mouse" || e.buttons || !enabled.matches || !(e.target instanceof Element)) {
          clear();
          return;
        }
        mouseX = e.clientX;
        mouseY = e.clientY;
        eventTarget = e.target;
        scheduleUpdate();
      };
      window.addEventListener("pointermove", handleMouseMove, { passive: true, signal });

      const invalidateRect = () => {
        rectDirty = true;
        clear();
      };
      for (const name of ["scroll", "resize", "hashchange"]) {
        window.addEventListener(name, invalidateRect, { capture: true, passive: true, signal });
      }
      for (const name of ["pointerdown", "pointercancel", "click", "dragstart", "visibilitychange", "selectionchange"]) {
        window.addEventListener(name, clear, { capture: true, passive: true, signal });
      }
      window.addEventListener("blur", clear, { signal });
      root.addEventListener("pointerleave", clear, { signal });
      enabled.addEventListener("change", invalidateRect, { signal });
      document.fonts.addEventListener("loadingdone", invalidateRect, { signal });

      // 标语与站点时钟频繁替换文本，不能因此唤醒已停止的弹簧。
      const observer = new MutationObserver((records) => {
        if (!records.some(record => record.type === "attributes" ||
          Array.from(record.addedNodes).some(node => node instanceof Element) ||
          Array.from(record.removedNodes).some(node => node instanceof Element))) return;
        rectDirty = true;
        if (!visible && !frame) return;
        if (blocked() || (targetElement && !targetElement.isConnected)) clear();
        else scheduleUpdate();
      });
      observer.observe(root, { attributes: true, attributeFilter: ["class"] });
      observer.observe(document.body, {
        childList: true, subtree: true, attributes: true,
        attributeFilter: ["open", "hidden", "disabled", "aria-disabled", "inert"],
      });

      const leave = router.afterEach(invalidateRect);
      const finish = nuxtApp.hook("page:finish", () => {
        invalidateRect();
        resizeObserver.disconnect();
        cachedRects.clear();
      });
      signal.addEventListener("abort", () => {
        leave();
        finish();
        clear();
        observer.disconnect();
        resizeObserver.disconnect();
        cachedRects.clear();
        follower.remove();
      }, { once: true });
    };

    if (window.requestIdleCallback) {
      // timeout 兜底：页面持续繁忙时也保证初始化
      const idle = window.requestIdleCallback(init, { timeout: 2000 });
      signal.addEventListener("abort", () => window.cancelIdleCallback(idle), { once: true });
    } else {
      const timer = window.setTimeout(init, 1000);
      signal.addEventListener("abort", () => window.clearTimeout(timer), { once: true });
    }
  });
});
