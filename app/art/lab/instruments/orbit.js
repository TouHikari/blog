export function drawOrbit(g, t, { value, hit }) {
  const { c, ink, acid, lilac, ice, draw, plate, tint, foil, lime, edge, grid } = g
  const tau = 2 * Math.PI,
    { sin, cos } = Math
  const oval = (x, y, r, h = r, a = 0, b = tau) => {
    const p = new Path2D()
    p.ellipse(x, y, r, h, 0, a, b)
    return p
  }
  const ring = (r, h, color, width = 1, a = 0, b = tau) =>
    draw(oval(0, 0, r, h, a, b), null, color, width)
  const shadow = '#30295d'
  const bit = (i) =>
    ((Math.imul(i + 211, 17376191) ^ (Math.imul(i, 7454513) >>> 5)) & 65535) / 65536
  const spin = t * 1.34 + value * 4
  const h = 0.307
  const track = 188 - 89 * value
  const radius = (a) => {
    const dx = 220 - 130 * cos(a) - 22 * sin(a)
    const dy = 17 - 130 * sin(a) + 22 * cos(a)
    return Math.hypot(dx * cos(0.275) - dy * sin(0.275), (dx * sin(0.275) + dy * cos(0.275)) / h)
  }
  // 唱臂在这个角度区间内单调向内，反求倾斜盘面上的针尖位置。
  let lo = 0.02,
    hi = 0.44
  for (let i = 0; i < 16; i++) {
    const mid = (lo + hi) / 2
    if (radius(mid) > track) lo = mid
    else hi = mid
  }
  const angle = (lo + hi) / 2
  const pulse = hit + 0.35 * Math.pow(0.5 + 0.5 * sin(t * 3.4), 8)
  c.save()
  c.lineJoin = 'round'
  grid(378, 142, 165)
  c.translate(288, 104)
  const flares = new Path2D()
  for (let i = 0; i < 610; i++) {
    const a = (tau * i) / 610,
      r = 83 + bit(i) * 4
    const l = 3 + bit(3 * i) ** 5 * (19 + 10 * sin(a * 19 + t * 3)) + pulse * 6 * bit(i)
    flares.moveTo(r * cos(a), r * sin(a))
    flares.lineTo((r + l) * cos(a + 0.006), (r + l) * sin(a + 0.006))
    flares.lineTo(r * cos(a + 0.009), r * sin(a + 0.009))
  }
  draw(flares, acid)
  draw(oval(0, 0, 86), acid)
  draw(oval(15, 4, 81), ink, acid, 1)
  ring(91, 91, acid, 0.7, 2.01, 4.8)
  ring(99, 99, lilac, 0.6, 3.64, 5.46)
  for (let i = 0; i < 19; i++) {
    c.fillStyle = i % 4 ? ink : acid
    c.fillRect(-62 - bit(i) * 69, -69 + bit(i + 29) * 74, bit(2 * i) * 81, bit(i + 7) * 2)
  }
  c.translate(13, 5)
  c.rotate(-0.275)
  ring(275, 44, ice, 0.8, Math.PI, tau)
  ring(247, 41, lilac, 2, 2.73, 4.33)
  ring(262, 44, acid, 0.9, 4.5, 5.95)
  const groove = (r, color, w, a, b) => ring(r, r * h, color, w, a, b)
  const steel = tint(-202, 0, 200, 0, ice, shadow, lilac, ink, shadow, ice, ink, lilac)
  for (const y of [12, 7, 0]) {
    draw(oval(0, y, 200, 200 * h), y === 7 ? steel : ink, y === 12 ? lilac : ice, 1.35)
  }
  const face = oval(0, 0, 199, 199 * h)
  plate(face, edge, lilac)
  c.save()
  c.clip(face)
  const sweep = spin * 0.36
  for (const offset of [0, Math.PI]) {
    for (const [start, end, color] of [
      [0, 0.21, ink],
      [0.23, 0.34, lilac],
      [0.34, 0.39, ice],
      [0.4, 0.51, shadow],
      [0.52, 0.8, ink],
      [0.85, 1.4, foil],
      [1.41, 1.47, ice],
      [1.48, 1.54, lilac],
      [1.57, 1.82, ink],
      [1.82, 2.3, shadow],
      [2.31, 2.45, lilac],
      [2.46, 2.51, acid],
      [2.54, 2.9, ink],
      [2.96, 3.11, ice],
    ]) {
      const a = start + sweep + offset,
        b = end + sweep + offset
      draw(
        'M0 0L' +
          230 * cos(a) +
          ' ' +
          230 * h * sin(a) +
          'L' +
          230 * cos(b) +
          ' ' +
          230 * h * sin(b) +
          'Z',
        color,
      )
    }
  }
  for (let i = 0; i < 49; i++) groove(64 + i * 2.76, i % 6 ? ink : ice, i % 6 ? 0.86 : 0.65)
  for (let i = 0; i < 132; i++) {
    const a = bit(i) * tau + spin
    groove(
      68 + bit(i + 53) * 127,
      i % 9 ? (i % 2 ? ice : ink) : acid,
      0.5 + bit(i + 7),
      a,
      a + 0.02 + bit(i + 13) * 0.24,
    )
  }
  c.restore()
  groove(track, ink, 7)
  groove(track, acid, 3.2 + hit * 1.4)
  groove(197, ice, 1.5)
  groove(194, ink, 2)
  groove(190, lilac, 1)
  draw(oval(0, 0, 71, 22), ink, ice, 1.3)
  groove(66, lilac, 1)
  c.save()
  c.translate(0, -4)
  draw(oval(0, 0, 58, 19), steel, ice, 1.5)
  draw(oval(0, 0, 54, 17), ink)
  for (let i = 0; i < 8; i++) {
    const a = spin + (i * tau) / 8
    draw(oval(47 * cos(a), 14 * sin(a), 3.4, 1.55), ice)
  }
  draw(oval(0, 0, 40, 13), acid, ink, 1)
  for (let i = 0; i < 82; i++) {
    const a = spin + (i * tau) / 82
    draw(
      'M' + 39 * cos(a) + ' ' + 13 * sin(a) + 'L' + (14 + bit(i) * 18) * cos(a) + ' ' + 8 * sin(a),
      null,
      ink,
      0.85,
    )
  }
  draw(oval(0, 0, 17, 9), ink, acid, 1)
  draw(oval(4, -3, 4, 1.7), ice)
  c.restore()
  ring(275, 44, ice, 0.85, 0, Math.PI)
  ring(275, 44, acid, 2.6, 1.7, 2.86)
  ring(260, 44, ink, 3, 0.65, 2.76)
  ring(260, 44, lilac, 1.25, 0.65, 2.76)
  const orbit = 2.93 - value * 2.7
  draw(oval(275 * cos(orbit), 44 * sin(orbit), 4), acid, ink, 1.5)
  c.restore()

  c.save()
  c.translate(521, 137)
  const wire = 'M18 13C95 16 101 -47 55 -45C15 -43 44 -11 86 -14'
  draw(wire, null, ink, 6)
  draw(wire, null, lilac, 3)
  draw(wire, null, ink, 1)
  draw('M-52 4L-17 -19L53 -9L63 3V21L23 48L-49 35Z', ink, lilac, 1.5)
  plate('M-49 4L-14 -17L54 -7L62 3L22 31L-49 19Z', foil)
  draw('M-49 23L22 35L62 8M-49 31L22 43L62 17', null, lilac, 1)
  draw('M21 31V47M32 24V40', null, acid, 2)
  for (let i = 0; i < 14; i++)
    draw('M' + (-42 + i * 4) + ' ' + (24 + i * 0.67) + 'v6', null, ice, 1.6)
  draw(oval(0, 7, 40, 17), ink, ice, 1)
  draw(oval(0, 1, 40, 17), edge, lilac, 1)
  draw(oval(0, -5, 40, 17), ink, acid, 2)
  c.translate(0, -11)
  c.rotate(angle)
  draw('M-142 4L-128 18L-94 7L-93 -5L-134 -9Z', ink, lilac, 1)
  draw('M-139 4L-128 13L-95 3V-4L-129 4Z', acid, ink, 1)
  const arm =
    'M-132 -4L-110 -11L-83 -11L-16 -23L18 -19L41 -12L49 0L37 14L5 21L-29 16L-96 4L-122 6ZM-88 -4L-33 -14L-40 6L-88 0ZM-30 -14L-20 -16L-27 8L-36 6Z'
  draw(arm, ink, ink, 5)
  plate(arm, foil, ice)
  draw('M-115 -7L-80 -8L-19 -20M-88 3L-25 13L3 16M30 -11L42 -5L38 7L26 11', null, ink, 2)
  draw('M-142 -6L-113 -14L-96 -8L-102 2L-131 10L-142 4Z', ink, ice, 1.5)
  plate('M-141 -7L-112 -15L-96 -10L-126 1Z', lime, acid)
  draw('M-127 3L-102 -6M-127 6L-102 -3', null, lilac, 1)
  draw('M-133 9L-130 22L-125 12Z', ice, ink, 1)
  draw(oval(-130, 22, 5, 2), acid)
  c.save()
  c.translate(-130, 22)
  c.rotate(-angle)
  for (let i = 0; i < 12; i++) {
    c.fillStyle = i % 4 ? acid : ink
    c.fillRect(-12 - bit(i) * 30, i * 1.8 - 7, bit(i + 20) * (44 + 45 * pulse), i % 3 ? 0.8 : 2)
  }
  c.restore()
  for (const [y, r, color, line] of [
    [0, 30, ink, ice],
    [-5, 30, edge, lilac],
    [-9, 29, foil, ice],
    [-10, 23, ink, ink],
    [-11, 18, ink, acid],
    [-13, 11, lilac, ice],
    [-15, 7, ink, ice],
  ])
    draw(oval(0, y, r, r * 0.49), color, line, 1.4)
  draw('M-5 -14L5 -16', null, ice, 1.4)
  c.restore()
}
