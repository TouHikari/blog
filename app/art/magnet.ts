type Shape = [x: number, y: number, halfWidth: number, halfHeight: number, offsetX: number, offsetY: number, opacity: number]

export function createMagnet() {
  const ns = 'http://www.w3.org/2000/svg'
  const svg = document.createElementNS(ns, 'svg')
  const path = document.createElementNS(ns, 'path')
  svg.setAttribute('class', 'mouse-follower')
  svg.setAttribute('aria-hidden', 'true')
  svg.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:1px;overflow:visible;pointer-events:none;z-index:2200;opacity:0'
  path.style.cssText = 'fill:none;stroke:var(--mint,currentColor);stroke-width:1.3;stroke-linejoin:round'
  svg.append(path)
  document.body.append(svg)

  let last = 0
  let state: Shape = [0, 0, 8, 8, 0, 0, 0]
  const velocity: Shape = [0, 0, 0, 0, 0, 0, 0]
  let goal: Shape = [...state]

  function hide() {
    last = 0
    velocity.fill(0)
    svg.style.opacity = '0'
  }

  function aim(x: number, y: number, rect: DOMRect | undefined, nav: boolean, distance: number) {
    if (rect) {
      const cx = rect.left + rect.width / 2
      const cy = rect.top + rect.height / 2
      goal = [cx, cy, rect.width / 2 + 1, Math.max(13, rect.height / 2 - (nav ? 3 : -1)), x - cx, y - cy, .87]
    } else {
      goal = [x, y, 8, 8, 0, 0, .74 * Math.min(1, (56 - distance) / 25)]
    }
    if (!last || Math.hypot(x - state[0], y - state[1]) > 160) {
      state = [x, y, 8, 8, 0, 0, 0]
      velocity.fill(0)
    }
  }

  function draw() {
    const [x, y, w, h, dx, dy, alpha] = state
    const radius = Math.min(w, h)
    const speed = Math.hypot(velocity[0], velocity[1])
    const stretch = Math.min(.78, speed / 1300) * Math.max(0, Math.min(1, (19 - radius) / 11))
    const ux = velocity[0] / (speed || 1)
    const uy = velocity[1] / (speed || 1)
    const pull = Math.min(4, Math.hypot(dx / w, dy / h) * 4)
    let d = ''
    for (let i = 0; i < 64; i++) {
      const angle = i * Math.PI / 32
      const nx = Math.cos(angle)
      const ny = Math.sin(angle)
      const px = radius * nx + (w - radius) * Math.tanh(6 * nx)
      const py = radius * ny + (h - radius) * Math.tanh(6 * ny)
      const bump = pull * Math.exp(-((px - dx) ** 2 + (py - dy) ** 2) / 440)
      const along = (px * ux + py * uy) * stretch
      const across = (py * ux - px * uy) * stretch * .42
      const a = px + nx * bump + ux * along + uy * across
      const b = py + ny * bump + uy * along - ux * across
      d += (i ? 'L' : 'M') + a.toFixed(2) + ' ' + b.toFixed(2)
    }
    path.setAttribute('d', d + 'Z')
    svg.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)'
    svg.style.opacity = String(alpha)
  }

  function step(now: number) {
    // 用小步积分保持窄目标边缘稳定，后台恢复后不追赶积压帧。
    const dt = last ? Math.min(.04, (now - last) / 1000) : .016
    last = now
    const steps = Math.max(1, Math.ceil(dt * 240))
    const delta = dt / steps
    let moving = false
    for (let i = 0; i < state.length; i++) {
      const frequency = i < 2 ? 43 : 33
      const target = goal[i]!
      let value = state[i]!
      let speed = velocity[i]!
      for (let j = 0; j < steps; j++) {
        speed += ((target - value) * frequency ** 2 - 1.58 * frequency * speed) * delta
        value += speed * delta
      }
      const active = Math.abs(target - value) + Math.abs(speed) / frequency > (i === 6 ? .003 : .04)
      moving ||= active
      state[i] = active ? value : target
      velocity[i] = active ? speed : 0
    }
    draw()
    return moving
  }

  return { aim, step, hide, remove: () => svg.remove() }
}
