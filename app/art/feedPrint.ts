type Context = CanvasRenderingContext2D
const { sin, PI } = Math
const clamp = (x: number) => Math.max(0, Math.min(1, x))
const soft = (x: number) => clamp(x) ** 2 * (3 - 2 * clamp(x))
function surface(node: HTMLCanvasElement, width: number, height: number) {
  const scale = Math.min(1.5, devicePixelRatio || 1)
  const x = Math.ceil(width * scale),
    y = Math.ceil(height * scale)
  if (x !== node.width || y !== node.height) {
    node.width = x
    node.height = y
  }
  const ctx = node.getContext('2d')!
  ctx.setTransform(scale, 0, 0, scale, 0, 0)
  ctx.clearRect(0, 0, width, height)
  return ctx
}

function ramp(c: Context, x: number, y: number, u: number, v: number, steps: [number, string][]) {
  const g = c.createLinearGradient(x, y, u, v)
  for (const [stop, ink] of steps) g.addColorStop(clamp(stop), ink)
  return g
}

export function drawFeedSeam(node: HTMLCanvasElement, w: number, energy: number, near: number) {
  const ctx = surface(node, w, 24)
  const [start, middle, end] = ['#89976c', '#acb594', '#8e899e'] as const
  const pres = clamp(energy) * sin(PI * near)
  ctx.save()
  ctx.translate(0, 12.5)
  const stripe = (a: number, b: number) =>
    ramp(ctx, a, 0, b, 0, [
      [0, start + '00'],
      [0.21, start],
      [0.49, middle],
      [0.76, end],
      [1, end + '00']
    ])
  ctx.globalAlpha = 0.3
  const r = Math.min(0.16 * w, 104)
  ctx.fillStyle = stripe(w * 0.5 - r, w * 0.5 + r)
  ctx.fillRect(w * 0.5 - r, -0.5, 2 * r, 1)
  ctx.translate(w * 0.5, 0)
  for (let i = -1; i <= 1; i++) {
    const a = (i ? 3 : 6.5) * (1 + pres * 0.1)
    ctx.save()
    ctx.translate(i * 17, 0)
    ctx.rotate((near - 0.5) * PI * 0.5)
    ctx.beginPath()
    ctx.moveTo(-a, 0)
    ctx.quadraticCurveTo(0, 0.5, 0, -a)
    ctx.quadraticCurveTo(0, 0, a, 0)
    ctx.quadraticCurveTo(0, 0, 0, a)
    ctx.quadraticCurveTo(0, 0, -a, 0)
    ctx.globalAlpha = i ? 0.5 + 0.04 * pres : 0.66 + 0.06 * pres
    ctx.fillStyle = i ? '#a6b47c' : '#d3dfaa'
    ctx.fill()
    ctx.restore()
  }

  ctx.restore()
}
export function createFeedPrint() {
  const paths = new Map<string, Path2D>()
  const cache = new Map<string, CanvasPattern>()
  function inkPrint(
    ctx: Context,
    w: number,
    h: number,
    side: number,
    phase: number,
    clock: number,
    enter: number
  ) {
    const right = side === 1
    const acid = '#d4ff21',
      silver = '#cbd3df',
      black = '#050608'
    const sx = w / 400,
      sy = h / 1000

    function path(d: string) {
      if (!paths.has(d)) paths.set(d, new Path2D(d))
      return paths.get(d)!
    }
    function lay(d: string, ink: string | CanvasPattern | CanvasGradient, opacity: number) {
      ctx.globalAlpha = opacity
      ctx.fillStyle = ink
      ctx.fill(path(d))
    }
    function screen(d: string, ink: string, opacity: number, pitch: number) {
      const key = ink + pitch
      if (!cache.has(key)) {
        const tile = document.createElement('canvas')
        tile.width = tile.height = pitch * 2
        const t = tile.getContext('2d')!
        t.fillStyle = ink
        for (let i = 0; i < 2; i++) {
          t.beginPath()
          t.arc((0.5 + i) * pitch, (0.5 + i) * pitch, pitch * 0.56, 0, Math.PI * 2)
          t.fill()
        }
        cache.set(key, ctx.createPattern(tile, 'repeat')!)
      }
      const pattern = cache.get(key)!
      pattern.setTransform(new DOMMatrix().scale(1 / sx, 1 / sy).rotate(right ? 17 : -13))
      lay(d, pattern, opacity)
    }
    ctx.save()
    ctx.scale(sx, sy)
    ctx.translate(0, (right ? -1 : 1) * (phase * 17 + enter * 14))
    const drift = 48 * Math.sin(clock * 0.19 + phase * 0.41 + side * 2)
    const y = right ? 705 : 305
    const oil = ctx.createLinearGradient(-36, y - 121 + drift, 214, y + 64 + drift)
    ;[
      '#372482',
      '#637bfa',
      '#8de7ff',
      '#5846df',
      '#291e54',
      '#aa72ee',
      '#4949db',
      '#8efcf3',
      '#393579'
    ].forEach((c, i) => oil.addColorStop(i / 8, c))
    const sweep = right
      ? 'M-20 879 C60 702 54 597 317 476 C106 602 232 695 -20 992Z'
      : 'M-20 489 C159 346 40 210 306 66 C115 232 300 281 -20 544Z'
    ctx.save()
    ctx.translate(5, -3)
    lay(sweep, right ? acid : oil, 0.54)
    ctx.restore()
    lay(sweep, right ? oil : silver, right ? 0.72 : 0.47)
    screen(sweep, black, 0.8, 3)
    ctx.save()
    ctx.clip(path(sweep))
    for (let i = 0; i < 30; i++) {
      const u = i / 30
      ctx.beginPath()
      if (right) {
        ctx.moveTo(-25, 861 + u * 180)
        ctx.bezierCurveTo(113 + u * 141, 655, 18 + u * 138, 616, 330, 470)
      } else {
        ctx.moveTo(-24, 443 + u * 126)
        ctx.bezierCurveTo(168 + u * 198, 310, 5 + u * 118, 224, 319, 54)
      }
      ctx.strokeStyle = i % 7 === 0 ? silver : black
      ctx.globalAlpha = 0.68
      ctx.lineWidth = 0.65 + 3.8 * Math.pow(Math.sin(u * 7), 6)
      ctx.stroke()
    }
    ctx.restore()
    ctx.translate(0, (right ? 1 : -1) * (phase * 8 + enter * 7))
    if (right) {
      screen('M-12 24 L210 145 88 266 -12 202Z', silver, 0.44, 4)
      lay('M-10 84 L246 173 -10 134Z', oil, 0.6)
      lay('M-10 138 L170 166 -10 151Z', acid, 0.86)
      lay('M-15 438 L233 566 184 617 -15 529Z', black, 0.97)
      const strip = 'M-15 457 L230 571 166 649 -15 553Z'
      lay(strip, silver, 0.5)
      screen(strip, black, 0.96, 4)
      lay('M-15 545 L262 685 248 688 -15 571Z', acid, 0.8)
      lay('M-15 606 L305 730 -15 629Z', black, 0.98)
      screen('M-10 764 L277 649 92 848 -10 881Z', silver, 0.35, 3)
      lay('M-15 1020 L120 887 34 1060 -15 1110Z', oil, 0.48)
    } else {
      const wedge = 'M-16 94 L178 231 72 392 -16 430Z'
      lay(wedge, oil, 0.72)
      screen(wedge, black, 0.71, 4)
      lay('M-14 365 L272 183 186 269 -14 420Z', black, 0.98)
      lay('M-14 344 L316 159 57 352 -14 387Z', acid, 0.83)
      screen('M-14 350 L230 218 58 360 -14 399Z', black, 0.82, 3)
      lay('M-10 397 L194 265 -10 403Z', silver, 0.77)
      screen('M-10 471 L236 355 74 538 -10 574Z', silver, 0.34, 5)
      lay('M-10 681 L210 937 -10 801Z', oil, 0.54)
      screen('M-10 711 L167 879 85 927 -10 836Z', black, 0.89, 3)
      lay('M-10 789 L128 891 -10 811Z', acid, 0.64)
      screen('M-10 853 L170 974 -10 948Z', silver, 0.37, 3)
    }
    ctx.restore()
  }

  function wing(
    node: HTMLCanvasElement,
    w: number,
    h: number,
    side: number,
    phase: number,
    clock: number,
    enter: number
  ) {
    const ctx = surface(node, w, h)

    ctx.save()
    if (side) {
      ctx.translate(w, 0)
      ctx.scale(-1, 1)
    }
    inkPrint(ctx, w, h, side, phase, clock, enter)
    ctx.restore()
    ctx.globalCompositeOperation = 'destination-in'
    ctx.fillStyle = ramp(ctx, side ? w : 0, 0, side ? 0 : w, 0, [
      [0, '#fff'],
      [0.57, '#fff'],
      [0.78, '#ffffffaf'],
      [1, '#ffffff00']
    ])
    ctx.globalAlpha = (0.65 + 0.25 * soft((w - 70) / 380)) * (0.82 + 0.18 * enter)
    ctx.fillRect(0, 0, w, h)
    ctx.globalAlpha = 1
    ctx.globalCompositeOperation = 'source-over'
  }

  return wing
}
