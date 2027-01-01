const { PI, sin, cos } = Math
const tau = PI * 2
const oval = (x, y, rx, ry = rx, a = 0, b = tau, turn = 0) => {
  const p = new Path2D()
  p.ellipse(x, y, rx, ry, turn, a, b)
  return p
}
const washer = (r, hole) => {
  const p = oval(0, 0, r)
  p.addPath(oval(0, 0, hole))
  return p
}
export function drawFocus(g, t, { value, pointerY, hover }) {
  const { c, ink, ice, lilac, acid, draw, plate, tint, grid } = g
  const pulse = sin(0.87 * t)
  const steel = tint(-85, -87, 86, 88, lilac, ice, '#7872a8', ink, lilac, ice)
  const anodized = tint(
    0,
    -100,
    0,
    100,
    ice,
    '#56507b',
    lilac,
    ice,
    '#37334f',
    ink,
    lilac,
    '#4c4866',
    ice,
  )
  const chartreuse = tint(-68, -43, 22, 50, acid, '#f4ffd4', acid, '#80992e')
  const clip = (p, fn) => {
    c.save()
    c.clip(typeof p === 'string' ? new Path2D(p) : p, 'evenodd')
    fn()
    c.restore()
  }
  const stroke = (p, col, w = 0.8) => draw(p, null, col, w)
  const shards = (list) => {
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
  {
    grid(325, 144, 258)
    c.translate(330, 108)
    c.rotate(-0.216)
    const focus = (value - 0.66) * 75
    const ticks = (n, r, h, col, angle) => {
      const p = new Path2D()
      for (let i = 0; i < n; i++) {
        const a = (i * tau) / n + angle,
          q = r - (i % 6 ? h * 0.44 : h)
        p.moveTo(q * cos(a), q * sin(a))
        p.lineTo(r * cos(a), r * sin(a))
      }
      stroke(p, col, 1.22)
    }
    const lens = (x, r, k, depth, type) => {
      c.save()
      c.translate(x, (pointerY - 0.5) * hover * x * 0.035 * Math.abs(value - 0.66))
      c.scale(k, 1)
      const d = depth / k
      const shell = `M0 ${-r}h${-d}a${r} ${r} 0 0 0 0 ${2 * r}h${d}a${r} ${r} 0 0 1 0 ${-2 * r}Z`
      plate(shell, anodized, ice)
      for (let i = 1; i < depth; i += 4) {
        stroke(oval(-i / k, 0, r, r, PI / 2, 1.5 * PI), i % 12 === 1 ? ink : lilac, 1.5)
      }
      if (type === 'glass') {
        const surface = oval(0, 0, r)
        draw(surface, '#9790dd3a', ice, 2)
        clip(surface, () => {
          draw(`M${-r} -85L${r} 85V94L${-r} -76Z`, '#ece8ff70')
          plate(`M${-r} 0Q0 ${-1.56 * r} ${r} 0Q0 ${-2.5 * r} ${-r} 0Z`, steel, ice)
          draw(`M${-r} 0Q0 ${1.3 * r} ${r} 0Q0 ${2.3 * r} ${-r} 0Z`, chartreuse)
        })
        stroke(oval(0, 0, r - 6, r - 6, 3.56, 5.45), ice, 3)
        stroke(oval(0, 0, r - 3), lilac)
        stroke(oval(0, 0, r - 8, r - 8, 0.12, 1.84), ink, 2)
      } else {
        const hole = r * (type === 'iris' ? 0.78 : 0.82)
        plate(washer(r, hole), steel, ice)
        draw(washer(r - 3, hole + 4), ink, lilac)
        ticks(144, r - 5, r - hole - 10, ice, t * 0.028 + value)
        stroke(oval(0, 0, hole + 2), acid, 2.2)
        if (type === 'iris') {
          draw(oval(0, 0, hole), ink)
          const aperture = 9 + 34 * value + 1.7 * pulse
          draw(oval(0, 0, aperture + 6), chartreuse)
          c.rotate(value * 1.52 + 0.08 * pulse)
          const sector = tau / 9
          for (let i = 0; i < 9; i++) {
            const blade = new Path2D()
            blade.arc(0, 0, hole - 1, 0, sector)
            blade.quadraticCurveTo(56, 60, aperture * cos(1 + sector), aperture * sin(1 + sector))
            blade.lineTo(aperture * cos(1), aperture * sin(1))
            blade.quadraticCurveTo(81, 10, hole - 1, 0)
            blade.closePath()
            plate(blade, i % 3 ? steel : anodized, ink)
            stroke(`M${aperture * cos(1)} ${aperture * sin(1)}Q81 10 ${hole - 1} 0`, ink, 2.5)
            draw(oval(57, 31, 4), ink, ice, 1)
            stroke('M55 33L59 29', ice, 1.3)
            c.rotate(sector)
          }
          draw(oval(0, 0, aperture * 0.61), ink, acid, 2)
          stroke(oval(0, 0, aperture * 0.45, aperture * 0.45, 3.3, 5.1), ice, 2)
        }
      }
      c.restore()
    }
    const spread = (value - 0.66) * 62
    const exit = 218 + focus * 1.8
    for (const sign of [-1, 1]) {
      const ray = new Path2D()
      ray.moveTo(-306, sign * 14)
      ray.lineTo(-220 - focus, sign * 39)
      ray.lineTo(11, sign * (9 + value * 24))
      ray.lineTo(exit, sign * 24)
      ray.lineTo(299, sign * spread)
      stroke(ray, acid, 1.7)
    }
    stroke('M-253 -35L-81 -81H71L251 -31M-261 39L-96 81H77L233 46', lilac, 0.8)
    shards([
      [-248, -36, 0.82, -0.52],
      [-233, 37, 0.52, 1.4],
      [-192, -64, 1, 0.8],
      [-132, 62, 0.5, 0.18],
      [132, 71, 1.3, -0.57],
      [182, 69, 0.58, -0.98],
      [229, -41, 0.76, 0.22],
      [269, 21, 1.1, 0.6],
    ])
    lens(-220 - focus, 45, 0.51, 6, 'glass')
    lens(-159 - focus, 66, 0.56, 12, 'ring')
    lens(-109 - focus * 0.4, 78, 0.61, 9, 'glass')
    lens(-44, 93, 0.77, 22, 'ring')
    lens(11, 99, 0.82, 32, 'iris')
    lens(115 + focus, 79, 0.5, 8, 'ring')
    lens(172 + focus, 64, 0.47, 7, 'glass')
    lens(218 + focus * 1.8, 45, 0.41, 4, 'glass')
    draw('M-308 0L-169 -2L-85 0L-175 2Z M12 0L170 -2L317 0L169 2Z', acid)
    for (const sign of [-1, 1]) {
      stroke('M11 0L' + exit + ' ' + sign * 15 + 'L299 ' + sign * spread, ice, 1.45)
      draw(oval(299, sign * spread, Math.max(2, 6 - Math.abs(spread))), ice, acid, 1.8)
    }
    draw(oval(11, 0, 4 + 1.4 * pulse), ice, acid, 2)
  }
  c.restore()
}
