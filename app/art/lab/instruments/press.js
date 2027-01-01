export const W = 660,
  H = 216,
  ink = '#0c0d0c',
  acid = '#d1ff39',
  lilac = '#b9b7ff',
  ice = '#f3f5ff'
const { sin, cos, PI } = Math,
  tau = PI * 2
const surface = (w, h) => {
  const el = document.createElement('canvas')
  el.width = w
  el.height = h
  return el.getContext('2d')
}
function kit(c) {
  function tint(x, y, u, v, ...colors) {
    const grad = c.createLinearGradient(x, y, u, v)
    colors.forEach((color, i) => grad.addColorStop(i / (colors.length - 1), color))
    return grad
  }
  function draw(d, fill, stroke, width = 0.95) {
    const p = typeof d === 'string' ? new Path2D(d) : d
    if (fill) {
      c.fillStyle = fill
      c.fill(p, 'evenodd')
    }
    if (stroke) {
      c.strokeStyle = stroke
      c.lineWidth = width
      c.stroke(p)
    }
    return p
  }
  const d = surface(96, 84)
  d.scale(2, 2)
  d.fillStyle = '#080817db'
  for (let i = 0; i <= 12; i++)
    for (let j = 0; j <= 12; j++) {
      const x = (i + (j & 1) * 0.5) * 4,
        y = j * 3.5
      d.beginPath()
      d.arc(x, y, 1.04 + 0.22 * cos((y * tau) / 42) * sin((x * tau) / 48), 0, tau)
      d.fill()
    }
  const dots = c.createPattern(d.canvas, 'repeat')
  dots.setTransform(new DOMMatrix().scale(0.5))
  function plate(d, color, outline = ice) {
    const p = draw(d, color)
    draw(p, dots, outline, 0.84)
    return p
  }
  function code(x, y, color, h = 13) {
    c.fillStyle = color
    for (const v of [3, 1, 1, 4, 2, 1, 3, 1, 2, 4, 1, 1, 2, 3]) {
      c.fillRect(x, y, v, h)
      x += v + 1.7
    }
  }
  function grid(x, y, r = 165) {
    c.save()
    c.translate(x, y)
    c.transform(1, -0.27, 1, 0.27, 0, 0)
    const fade = c.createRadialGradient(0, 0, 0, 0, 0, r)
    fade.addColorStop(0, '#aca6ffac')
    fade.addColorStop(1, '#aca6ff00')
    c.beginPath()
    for (let i = -r; i <= r; i += 13) {
      c.moveTo(-r, i)
      c.lineTo(r, i)
      c.moveTo(i, -r)
      c.lineTo(i, r)
    }
    c.strokeStyle = fade
    c.lineWidth = 0.9
    c.stroke()
    c.restore()
  }
  const foil = tint(145, 48, 490, 160, '#595796', lilac, ice, '#8681d4', '#555194', ice)
  const edge = tint(150, 0, 535, 0, '#736bbc', '#1e1b36', '#464187', ink, '#817ad8')
  const lime = tint(170, 14, 422, 135, '#82aa0c', acid, '#f1ffb4', acid)
  return { c, ink, acid, lilac, ice, draw, tint, plate, code, grid, foil, edge, lime }
}
export function createSheets() {
  const cache = new Map()
  function sheet(s) {
    if (!cache.has(s)) {
      const c = surface(W * s, H * s)
      c.scale(s, s)
      c.lineJoin = 'round'
      const over = surface(W * s, 24 * s)
      cache.set(s, { g: kit(c), over })
    }
    return cache.get(s)
  }
  return {
    sheet,
    dispose() {
      for (const { g, over } of cache.values()) {
        g.c.canvas.width = 0
        over.canvas.width = 0
      }
      cache.clear()
    },
  }
}
const style = {
  M4: [157, 98, 1, 3.36],
  S3: [83, 144, 1, 3.23],
  S4: [116, 63, 1, 2.83],
  X1: [108, 161, -1, 3.54],
}
export function transfer(to, layer, over, s, time, id, strength) {
  const [y1, y2, dir, period] = style[id]
  const phase = (time / period + 0.035) % 1
  const rise = Math.exp(-(((phase - 0.43) * 15) ** 2))
  const tail = Math.exp(-(((phase - 0.535) * 36) ** 2))
  const kick = rise + 0.54 * tail
  const a = strength * (0.8 + 0.23 * sin(3.4 * time) + 1.15 * kick)
  const band = (y, h, offset, col, alpha) => {
    const dy = Math.round(y * s),
      ht = Math.max(1, Math.round(h * s))
    if (col) {
      over.globalCompositeOperation = 'source-over'
      over.clearRect(0, 0, W * s, ht)
      over.drawImage(layer, 0, dy, W * s, ht, 0, 0, W * s, ht)
      over.globalCompositeOperation = 'source-in'
      over.fillStyle = col
      over.fillRect(0, 0, W * s, ht)
      to.globalAlpha = alpha
      to.drawImage(over.canvas, 0, 0, W * s, ht, offset, dy / s, W, ht / s)
      to.globalAlpha = 1
    } else {
      to.clearRect(0, dy / s, W, ht / s)
      to.drawImage(layer, 0, dy, W * s, ht, offset, dy / s, W, ht / s)
    }
  }
  to.drawImage(layer, 0, 0, W, H)
  if (!strength) return
  to.save()
  for (let i = 0; i < 4; i++) {
    const sign = dir * (i % 2 ? 1 : -1)
    const y = [y1, y2, y1 + 9, y2 - 19][i] + Math.round(2 * sin(i * 6 + time * (1 + i * 0.19)))
    const h = [3.5, 1.5, 1, 2][i]
    const dx = sign * a * [8, 15, 24, 4][i]
    band(y, h, dx)
    band(y, h, dx * 1.9, sign < 0 ? lilac : acid, 0.57)
  }
  if (kick > 0.035) {
    const traveler = 24 + (((phase - 0.288) * 516 + id.charCodeAt(1) * 21 + 200) % 162)
    for (let i = 0; i < 10; i++) {
      const dy = Math.round(traveler) + i * 2
      const dx = strength * dir * kick * (20 * sin(i * 0.39 + 0.7) + 6 * cos(i * 1.9))
      band(dy, 2, dx)
      if (i < 7) band(dy, 2, dx * 1.4 + 5, lilac, 0.35 * kick)
    }
    band(y1 - 19, 6, -23 * kick * dir * strength)
    band(y1 - 18, 2, 15 * kick * dir * strength, acid, 0.76 * kick)
    band(y2 + 7, 9, 14 * kick * dir * strength)
  }
  for (let i = 0; i < 12; i++) {
    const left = i % 2 === 0
    const px = (left ? 115 : 551) + (left ? 1 : -1) * ((i * 61) % 144)
    const y = i < 6 ? y1 + (i % 3) * 4 : y2 - (i % 4) * 8
    const n = i * 17.53 + time * 1.86
    const width = (9 + ((i * 71) % 55)) * (0.57 + kick * 0.63)
    to.globalAlpha = Math.min(0.96, (0.28 + 0.22 * sin(n) + kick * 0.41) * strength)
    to.fillStyle = [lilac, acid, ice][i % 3]
    to.fillRect(px + sin(n) * 13 - 22, y, width, i % 4 ? 1 : 2)
  }
  to.restore()
}
