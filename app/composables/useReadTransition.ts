import { nextTick, onBeforeUnmount, type Ref } from 'vue'

export function useReadTransition(target: Ref<HTMLElement | undefined>) {
  let effect: Animation | undefined
  let revision = 0
  const cancel = () => {
    revision++
    effect?.cancel()
    effect = undefined
  }

  onBeforeUnmount(cancel)

  return async (change: () => void) => {
    const el = target.value
    const before = el?.getBoundingClientRect().height
    cancel()
    const version = revision
    change()
    await nextTick()
    if (!el || !before || version !== revision || !el.animate) return
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    if (media.matches || document.documentElement.classList.contains('no-art')) return
    const after = el.getBoundingClientRect().height
    if (!after || Math.abs(after - before) < 1) return
    effect = el.animate([before, after].map(height => ({
      height: height + 'px', maxHeight: 'none', overflowY: 'hidden', boxSizing: 'border-box',
    })), {
      duration: after > before ? 315 : 240,
      easing: 'cubic-bezier(.22,.73,.23,1)',
    })
    const observer = new MutationObserver(() => {
      if (version === revision && document.documentElement.classList.contains('no-art')) cancel()
    })
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    media.addEventListener('change', cancel)
    const cleanup = () => {
      observer.disconnect()
      media.removeEventListener('change', cancel)
      if (version === revision) effect = undefined
    }
    effect.finished.then(cleanup, cleanup)
  }
}
