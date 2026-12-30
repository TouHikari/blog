export function useHeadingDepth() {
  const heading = ref<HTMLElement>()
  onMounted(() => {
    const rear = heading.value
    const front = rear?.nextElementSibling
    if (!rear || !(front instanceof HTMLElement)) return
    if (CSS.supports('animation-timeline: scroll(root block)') && CSS.supports('animation-range: 0px 1px')) {
      const measure = () => {
        const height = rear.getBoundingClientRect().height
        for (const node of [rear, front]) {
          node.style.setProperty('--depth-range', height + 'px')
          node.classList.toggle('has-scroll-depth', height > 0)
        }
      }
      const size = new ResizeObserver(measure)
      size.observe(rear)
      measure()
      onBeforeUnmount(() => size.disconnect())
      return
    }
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    const root = document.documentElement
    let height = 0
    let frame = 0
    let last = -1

    function paint() {
      frame = 0
      const enabled = !motion.matches && !root.classList.contains('no-art')
      const travel = enabled ? Math.min(height, Math.max(0, window.scrollY)) : 0
      if (!rear || !(front instanceof HTMLElement) || last === travel) return
      if (travel === 0 || last <= 0) rear.classList.toggle('is-layered', travel > 0)
      last = travel
      if (!travel) {
        rear.style.removeProperty('--retreat')
        rear.style.removeProperty('--cut')
        front.style.removeProperty('--lead')
        return
      }
      // 后层补偿与前沿超前的距离相加，裁掉两层之间重叠的部分。
      rear.style.setProperty('--retreat', travel * .59 + 'px')
      rear.style.setProperty('--cut', travel * .77 + 'px')
      front.style.setProperty('--lead', travel * .18 + 'px')
    }

    function scroll() {
      if (last === height && window.scrollY >= height && !motion.matches && !root.classList.contains('no-art')) return
      if (!frame) frame = requestAnimationFrame(paint)
    }
    const size = new ResizeObserver(() => {
      height = rear.offsetHeight
      scroll()
    })
    const preference = new MutationObserver(scroll)
    size.observe(rear)
    preference.observe(root, { attributes: true, attributeFilter: ['class'] })
    motion.addEventListener('change', scroll)
    window.addEventListener('scroll', scroll, { passive: true })
    height = rear.offsetHeight
    paint()
    onBeforeUnmount(() => {
      size.disconnect()
      preference.disconnect()
      motion.removeEventListener('change', scroll)
      window.removeEventListener('scroll', scroll)
      cancelAnimationFrame(frame)
    })
  })
  return heading
}
