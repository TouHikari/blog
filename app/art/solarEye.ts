type Motion = [number, number, number, number]

const blinks: Motion[] = [
  [2980, 62, 32, 104],
  [8580, 56, 27, 96],
  [13380, 67, 30, 111],
  [19570, 60, 32, 94],
  [24430, 63, 34, 115],
  [30590, 55, 28, 97],
  [35930, 64, 31, 107],
  [41420, 58, 29, 101]
]
const recenter = (index: number): Motion => {
  const [start, down, pause] = blinks[index]!
  return [start + down, pause + 7, 0, 0]
}
const looks: Motion[] = [
  [1550, 54, -22, -4.5],
  [2280, 35, -19, -3],
  recenter(0),
  [5360, 47, 13, 5],
  [6070, 36, 16, 4],
  [7440, 50, 0, 0],
  [10960, 43, -10, 3.8],
  [12720, 42, -18, -2],
  [13850, 52, 0, 0],
  [17990, 49, 16, -1],
  [18940, 40, 7, 3],
  recenter(3),
  [22310, 47, -14, -6],
  recenter(4),
  [27510, 44, 10, 5],
  [28170, 35, 13, 4],
  [29860, 47, 0, 0],
  [33510, 51, -17, -3],
  [34860, 36, -12, -2],
  recenter(6),
  [39010, 41, 9, 1],
  [40920, 42, 0, 0]
]
// 两帧横跨整个闭眼段时，补采一次闭合姿态，不推迟之后的动作。
export function sampleSolarBlink(previous: number, current: number) {
  if (current - previous < 0.027) return current
  const base = previous - (previous % 44)
  for (const [start, down, pause] of blinks) {
    const shut = base + (start + down) / 1000
    if (previous < shut && current >= shut + pause / 1000) return shut + pause * 0.0007
  }
  return current
}
export function solarGaze(time: number) {
  const t = (time % 44) * 1000
  let x = 0,
    y = 0,
    blink = 0,
    active = false
  for (const [start, duration, dx, dy] of looks) {
    const elapsed = t - start
    if (elapsed < -70) break
    if (elapsed <= duration + 35) active = true
    if (elapsed < 0) break
    if (elapsed < duration) {
      const u = elapsed / duration
      const v = 1 - (1 - u) ** 2.35
      x += (dx - x) * v
      y += (dy - y) * v
      break
    }
    x = dx
    y = dy
  }
  for (const [start, down, pause, up] of blinks) {
    const elapsed = t - start
    if (elapsed < -70) break
    if (elapsed > down + pause + up + 35) continue
    active = true
    if (elapsed < 0) break
    if (elapsed < down) {
      const u = elapsed / down
      blink = u * (1.45 + u * (0.1 - 0.55 * u))
    } else if (elapsed < down + pause) {
      blink = 1
    } else if (elapsed < down + pause + up) {
      const u = (elapsed - down - pause) / up
      blink = (1 - u) ** 2.65
    }
    break
  }
  return { x, y, blink, active }
}

type Shape = Path2D | string
type Paint = string | CanvasGradient | CanvasPattern
type Context = CanvasRenderingContext2D

export function createSolarPainter() {
  const W = 660,
    H = 216,
    ink = '#0c0d0c',
    acid = '#d1ff39',
    lilac = '#b9b7ff',
    ice = '#f3f5ff'
  const { PI, sin, cos, abs, sqrt, pow } = Math
  const tau = PI * 2
  const surface = (w: number, h: number) => {
    const el = document.createElement('canvas')
    el.width = w
    el.height = h
    return el.getContext('2d')!
  }
  function kit(c: Context) {
    function tint(x: number, y: number, u: number, v: number, ...colors: string[]) {
      const grad = c.createLinearGradient(x, y, u, v)
      colors.forEach((color, i) => grad.addColorStop(i / (colors.length - 1), color))
      return grad
    }
    function draw(d: Shape, fill: Paint | null, stroke?: Paint, width = 0.95) {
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
    const dots = c.createPattern(d.canvas, 'repeat')!
    dots.setTransform(new DOMMatrix().scale(0.5))
    function plate(d: Shape, color: Paint, outline = ice) {
      const p = draw(d, color)
      draw(p, dots, outline, 0.84)
      return p
    }
    return { c, draw, tint, plate }
  }
  const cache = new Map<number, { g: ReturnType<typeof kit>; over: Context }>()
  function sheet(s: number) {
    if (!cache.has(s)) {
      const c = surface(W * s, H * s)
      c.scale(s, s)
      c.lineJoin = 'round'
      const over = surface(W * s, 24 * s)
      cache.set(s, { g: kit(c), over })
    }
    return cache.get(s)!
  }
  function transfer(to: Context, layer: HTMLCanvasElement, over: Context, s: number, time: number) {
    const y1 = 129,
      y2 = 73,
      dir = -1,
      a = 0.8
    const band = (y: number, h: number, offset: number, col?: string, alpha = 1) => {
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
        to.fillStyle = ink
        to.fillRect(0, dy / s, W, ht / s)
        to.drawImage(layer, 0, dy, W * s, ht, offset, dy / s, W, ht / s)
      }
    }
    to.drawImage(layer, 0, 0, W, H)
    to.save()
    for (let i = 0; i < 4; i++) {
      const sign = dir * (i % 2 ? 1 : -1)
      const y = [y1, y2, y1 + 9, y2 - 19][i]! + Math.round(2 * sin(i * 6))
      const h = [3.5, 1.5, 1, 2][i]!
      const dx = sign * a * [8, 15, 24, 4][i]!
      band(y, h, dx)
      band(y, h, dx * 1.9, sign < 0 ? lilac : acid, 0.57)
    }
    const clock = time % 44
    for (const [start, x, y, sign] of [
      [11.67, 426, 117, 1],
      [25.95, 124, 132, -1],
      [38.22, 439, 52, 1]
    ] as const) {
      const u = (clock - start) / 0.16
      if (u < 0 || u >= 1) continue
      const k = Math.sin(Math.PI * u) ** 2
      to.save()
      to.beginPath()
      to.rect(x, y, 103, 4)
      to.clip()
      band(y, 1.5, 2.1 * sign, lilac, 0.31 * k)
      band(y + 2, 1, -1.4 * sign, acid, 0.22 * k)
      to.restore()
    }

    for (let i = 0; i < 12; i++) {
      const left = i % 2 === 0
      const px = (left ? 115 : 551) + (left ? 1 : -1) * ((i * 61) % 144)
      const y = i < 6 ? y1 + (i % 3) * 4 : y2 - (i % 4) * 8
      const n = i * 17.53
      const width = (9 + ((i * 71) % 55)) * 0.57
      to.globalAlpha = Math.min(0.96, 0.28 + 0.22 * sin(n))
      to.fillStyle = [lilac, acid, ice][i % 3]!
      to.fillRect(px + sin(n) * 13 - 22, y, width, i % 4 ? 1 : 2)
    }
    to.restore()
  }
  function render(c: Context, w: number, h: number, t: number) {
    const s = w * c.getTransform().a > 475 ? 2 : 1
    const { g, over } = sheet(s)
    const a = g.c
    a.save()
    a.clearRect(0, 0, W, H)
    paint(g, t)
    a.restore()
    const scale = Math.min(w / W, h / H)
    c.save()
    c.translate((w - W * scale) * 0.69, (h - H * scale) / 2)
    c.scale(scale, scale)
    transfer(c, a.canvas, over, s, t)
    c.restore()
  }

  const oval = (x: number, y: number, rx: number, ry = rx, a = 0, b = tau, turn = 0) => {
    const p = new Path2D()
    p.ellipse(x, y, rx, ry, turn, a, b)
    return p
  }
  const washer = (r: number, hole: number) => {
    const p = oval(0, 0, r)
    p.addPath(oval(0, 0, hole))
    return p
  }
  let seed = 8791
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const sprays = new Path2D(),
    rays = new Path2D(),
    fibers = new Path2D()
  const scratch = new Path2D(),
    stipple = new Path2D()
  for (let i = 0; i < 4000; i++) {
    const a = 1.4 + rnd() * 3.5
    const flare = (0.4 + 0.6 * cos(a * 11) ** 6) * (0.32 + sin(a / 2) ** 6)
    const r = 97 + pow(rnd(), 4) * 45 * flare
    const x = r * cos(a),
      y = r * sin(a),
      s = 0.14 + 0.7 * rnd()
    sprays.moveTo(x + s, y)
    sprays.arc(x, y, s, 0, tau)
    if (i < 680) {
      const l = 103 + pow(rnd(), 4) * 56 * flare
      rays.moveTo(94 * cos(a), 94 * sin(a))
      rays.lineTo(l * cos(a + 0.01), l * sin(a + 0.01))
      rays.lineTo(98 * cos(a + 0.013), 98 * sin(a + 0.013))
      const f = tau * rnd(),
        u = 14 + rnd() * 23
      fibers.moveTo(u * cos(f), u * sin(f))
      fibers.lineTo(45 * cos(f + 0.045), 45 * sin(f + 0.045))
      fibers.lineTo(41 * cos(f + 0.069), 41 * sin(f + 0.069))
    }
    const v = rnd() * tau,
      q = sqrt(rnd()) * 105
    scratch.moveTo(q * cos(v), q * sin(v))
    scratch.arc(0, 0, q, v, v + rnd() ** 3 * 0.25)
  }
  for (let j = -40; j <= 40; j++)
    for (let i = -36; i <= 36; i++) {
      const x = (i + (j & 1) * 0.5) * 3.1,
        y = j * 2.68
      const r = Math.max(0.05, 1.63 * ((x * x + y * y) / 11000) ** 2 + 0.23 * sin(x * 0.14 + y * 0.07))
      if (r < 0.2 || x * x + y * y > 11025) continue
      stipple.moveTo(x + r, y)
      stipple.arc(x, y, r, 0, tau)
    }
  const editions = new Map<Path2D, HTMLCanvasElement>()
  function impression(c: Context, shape: Path2D, col: string, r: number, stroke = 0) {
    if (!editions.has(shape)) {
      const film = document.createElement('canvas')
      film.width = film.height = r * 4
      const pen = film.getContext('2d')!
      pen.setTransform(2, 0, 0, 2, r * 2, r * 2)
      if (stroke) {
        pen.strokeStyle = col
        pen.lineWidth = stroke
        pen.stroke(shape)
      } else {
        pen.fillStyle = col
        pen.fill(shape, 'evenodd')
      }
      editions.set(shape, film)
    }
    c.drawImage(editions.get(shape)!, -r, -r, r * 2, r * 2)
  }
  function paint(g: ReturnType<typeof kit>, t: number) {
    const { c, draw, plate, tint } = g
    const pulse = sin(0.87 * t),
      drift = sin(0.43 * t)
    const steel = tint(-85, -87, 86, 88, lilac, ice, '#7872a8', ink, lilac, ice)
    const silver = tint(-246, 0, 247, 0, lilac, ice, '#4a446d', ice, lilac, '#656290', ice)
    const anodized = tint(0, -100, 0, 100, ice, '#56507b', lilac, ice, '#37334f', ink, lilac, '#4c4866', ice)
    const chartreuse = tint(-68, -43, 22, 50, acid, '#f4ffd4', acid, '#80992e')
    const clip = (p: Shape, fn: () => void) => {
      c.save()
      c.clip(typeof p === 'string' ? new Path2D(p) : p, 'evenodd')
      fn()
      c.restore()
    }
    const stroke = (p: Shape, col: Paint, w = 0.8) => draw(p, null, col, w)
    const shards = (list: [number, number, number, number][]) => {
      list.forEach(([x, y, s, a], i) => {
        c.save()
        c.translate(x + 3 * sin(i + t * 0.57), y + 2 * cos(i + t * 0.73))
        c.rotate(a + 0.12 * sin(i + t * 0.53))
        c.scale(s, s)
        draw('M-11 3L4 -6L12 -4L-4 5Z', i % 3 ? lilac : acid, ink, 1.3)
        draw('M-11 3L4 -6L-4 5Z', i % 3 ? ice : chartreuse)
        draw('M-4 5L1 -2L12 -4Z', ink)
        c.restore()
      })
    }
    c.save()
    c.lineJoin = 'round'
    c.translate(347, 108)
    const orbit = (front: boolean) => {
      c.save()
      c.translate(-17, 0)
      c.rotate(-0.248 + 0.018 * drift)
      const a = front ? 0 : PI,
        h = 39 + 3 * pulse
      for (const [r, y, w, col] of [
        [321, h + 10, 0.8, ice],
        [305, h + 7, 0.55, lilac],
        [258, h - 6, 1, acid],
        [268, h - 4, 0.55, ice]
      ] as const) {
        stroke(oval(0, 0, r, y, a, a + PI), col, w)
      }
      const band = (start: number, end: number, outer: number, inner: number, col: Paint, offset: number) => {
        const p = oval(0, offset, outer, h + 5, start, end)
        p.ellipse(0, offset, inner, h - 3, 0, end, start, true)
        p.closePath()
        draw(p, ink, ink, 3)
        plate(p, col, lilac)
        stroke(oval(0, offset, outer - 5, h + 3, start, end), ice, 1)
        stroke(oval(0, offset, inner + 4, h - 1, start, end), ink, 1.25)
      }
      const shift = drift * 0.08
      for (const [j, k, r, u, col, d] of [
        [0, 0.45, 296, 257, silver, 0],
        [0.49, 0.65, 297, 258, acid, 1],
        [0.68, 1.18, 293, 256, silver, 0],
        [1.21, 1.78, 292, 257, silver, -1],
        [1.8, 2.43, 296, 254, silver, 0],
        [2.46, 2.54, 299, 259, lilac, -2],
        [2.58, PI, 296, 257, silver, 0]
      ] as const)
        band(a + j + (j ? shift : 0), a + k + (k === PI ? 0 : shift), r, u, col, d)
      for (let i = 0; i < 90; i++) {
        const theta = a + ((i * 0.035 + t * 0.055) % PI)
        if (abs(cos(theta)) < 0.73) continue
        const x = cos(theta),
          y = sin(theta)
        stroke(
          `M${302 * x} ${(h + 8) * y}L${(i % 6 ? 310 : 318) * x} ${(h + (i % 6 ? 9 : 11)) * y}`,
          i % 6 ? lilac : acid,
          0.85
        )
      }
      c.restore()
    }
    orbit(false)
    shards([
      [-245, 21, 0.72, -0.48],
      [-211, 20, 0.4, 0.37],
      [-182, 75, 1.05, -0.39],
      [151, -79, 0.74, -0.48],
      [230, -22, 0.45, 0.12],
      [253, -34, 0.95, -0.53]
    ])
    c.save()
    c.translate(-24 + 2 * drift, 0)
    c.rotate(0.043 * drift)
    impression(c, rays, acid, 167)
    impression(c, sprays, acid, 157)
    draw(oval(0, 0, 100), chartreuse, acid, 2.8)
    stroke(oval(0, 0, 106, 106, 2.13, 4.32), acid)
    c.restore()
    const moon = oval(0, 0, 102)
    draw(moon, '#100f19', ice, 1.25)
    clip(moon, () => {
      c.rotate(-0.31 + 0.025 * drift)
      draw(stipple, steel)
      for (let j = 0; j < 39; j++) {
        const r = 101 - j * 0.89
        stroke(oval(0, 0, r, r, 3.17 + 0.025 * j, 6.6 - 0.044 * j), j % 4 ? steel : ice, j % 4 ? 0.45 : 1)
        stroke(oval(0, 0, r, r, 0.11 + j * 0.014, 2.85 - 0.034 * j), steel, 0.62)
      }
      for (let i = 0; i < 17; i++) {
        stroke(oval(0, 0, 102, 18 + i * 4.8, 0.19, 3.15, -0.35), '#afa6ff65', 0.55)
      }
      draw('M-103 6Q-48 -3 -20 -32Q35 -80 111 -23Q36 -54 -5 -15L-39 6Z', ink)
      plate('M-112 6Q-69 4 -24 -38Q34 -85 100 -31Q29 -68 -18 -27Q-57 6 -112 6Z', steel, lilac)
      plate('M-96 27Q-32 54 19 27Q60 9 114 -6Q72 12 29 41Q-33 76 -96 27Z', steel, lilac)
      stroke('M-99 25Q-42 80 30 46Q70 21 102 11M-63 -19Q25 -107 99 -41', ice, 1.1)
      impression(c, scratch, '#07060bc5', 107, 0.63)
    })
    c.save()
    c.rotate(-0.315 + 0.025 * drift)
    const fissure =
      'M-145 4C-69 6 -56 -5 -12 -29C38 -55 62 -14 145 -13C66 -10 56 21 10 29C-40 36 -51 4 -145 4Z'
    const { x, y, blink } = solarGaze(t)
    const shut = Math.max(0, Math.min(1, blink))
    const upper = (b: number) =>
      `M-145 4C${-69 - 12 * b} ${6 - 2 * b} ${-56 + 12 * b} ${-5 + 19 * b} ${-12 + 16 * b} ${-29 + 41 * b}C${38 + 14 * b} ${-55 + 65 * b} ${62 + 5 * b} ${-14 + 3 * b} 145 -13`
    const lower = (b: number) =>
      `C${66 + b} ${-10 - b} ${56 - 4 * b} ${21 - 11 * b} ${10 - 6 * b} ${29 - 17 * b}C${-40 - 4 * b} ${36 - 22 * b} ${-51 - 30 * b} 4 -145 4`
    const opening = shut ? upper(shut) + lower(shut) + 'Z' : fissure
    draw(fissure, ink, ink, 6)
    if (shut) {
      c.save()
      c.globalAlpha *= shut
      stroke(fissure, lilac, 0.7)
      for (const f of [0.21, 0.49, 0.72, 0.88]) {
        stroke(upper(shut * f), steel, 0.75)
        stroke('M145 -13' + lower(shut * f), steel, 0.55)
      }
      c.restore()
      stroke(opening, ink, 5)
    }
    if (shut < 1)
      clip(opening, () => {
        c.translate(13 + x, -3 + y)
        if (x || y) {
          const k = 1 / (52 * 52 * (1 + sqrt(Math.max(0, 1 - (x * x + y * y) / (52 * 52)))))
          c.transform(1 - k * x * x, -k * x * y, -k * x * y, 1 - k * y * y, 0, 0)
        }
        draw(oval(0, 0, 51), steel)
        plate(washer(48, 40), anodized, ink)
        draw(oval(0, 0, 41), chartreuse, ink, 3)
        c.rotate(0.315 - 0.025 * drift)
        c.save()
        c.rotate(0.12 * sin(t * 0.53))
        impression(c, fibers, ink, 47)
        c.restore()
        if (x || y) c.translate(0.093 * x, 0.09 * y - 0.026 * x)
        c.scale(1 + 0.16 * pulse, 1)
        draw('M0 -40Q-18 1 0 38Q16 2 0 -40Z', ink, ink, 2)
        if (x || y) c.translate(-0.084 * x, 0.026 * x - 0.14 * y)
        stroke('M4 -22Q10 0 4 20', ice, 1)
      })
    stroke(shut === 1 ? upper(1) : opening, ice, 1.25 + shut * 0.62)
    draw(
      `M-243 8L-62 0L${-11 + 15 * shut} ${-29 + 41 * shut}L-60 4Z M${13 - 9 * shut} ${29 - 17 * shut}L83 -4L208 -16L86 -1Z`,
      acid
    )
    stroke('M-174 6Q-72 14 -8 39M-29 -24Q24 -65 77 -28Q95 -18 182 -17', lilac, 1.1)

    c.restore()
    orbit(true)
    draw('M-278 99Q-226 88 -111 46L-134 59Z M137 -40L273 -97L211 -67Z', acid)
    c.restore()
  }

  return render
}
