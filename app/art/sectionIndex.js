const patterns = new Map()
function halftone(small) {
  if (patterns.has(small)) return patterns.get(small)
  const dots = new Path2D()
  const pitch = small ? 7 : 4
  for (let j = -26; j <= 26; j++) {
    for (let i = -45; i <= 45; i++) {
      const x = (i + (j % 2) / 2) * pitch,
        y = j * pitch * 0.83
      const r = pitch * (0.24 + 0.11 * Math.sin(x * 0.032 + y * 0.045))
      dots.moveTo(x + r, y)
      dots.arc(x, y, r, 0, Math.PI * 2)
    }
  }
  patterns.set(small, dots)
  return dots
}
export function drawSection(ctx, w, h, t, kind) {
  const c = ctx,
    ink = '#0c0d0c',
    acid = '#d1ff39',
    lilac = '#b9b7ff',
    ice = '#f3f5ff'
  const small = w < 240,
    swing = Math.sin(t * 0.94),
    weight = small ? 1.65 : 0.85
  c.save()
  c.translate(w * 0.58, h * 0.5)
  c.scale(w / 470, h / 172)
  c.lineJoin = 'round'
  const tint = (x, y, endX, endY, ...colors) => {
    const g = c.createLinearGradient(x, y, endX, endY)
    colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v))
    return g
  }
  const foil = tint(-146, 44, 130, -45, '#535095', lilac, ice, '#8782de', '#5952a7', ice)
  const edge = tint(-150, 0, 150, 0, '#736bbc', '#1e1b36', '#464187', ink, '#817ad8')
  const lime = tint(-120, 45, 135, -44, '#7ca406', acid, '#eeffac', acid)
  const draw = (d, fill, stroke, width = weight) => {
    const p = typeof d === 'string' ? new Path2D(d) : d
    if (fill) {
      c.fillStyle = fill
      c.fill(p, 'evenodd')
    }
    if (stroke) {
      c.lineWidth = width
      c.strokeStyle = stroke
      c.stroke(p)
    }
    return p
  }
  const dots = halftone(small)
  const plate = (d, color, outline = ice) => {
    const p = draw(d, color)
    c.save()
    c.clip(p, 'evenodd')
    draw(dots, '#090a12ce')
    c.restore()
    draw(p, null, outline)
  }
  const code = (x, y, color, height = 13) => {
    c.fillStyle = color
    for (const width of [3, 1, 1, 4, 2, 1, 3, 1, 2, 4, 1, 1, 2, 3]) {
      c.fillRect(x, y, width, height)
      x += width + 1.7
    }
  }
  c.save()
  c.transform(1, -0.28, 1, 0.28, -12, 17)
  const fade = c.createRadialGradient(0, 0, 30, 0, 0, 160)
  fade.addColorStop(0, '#aca6ff80')
  fade.addColorStop(1, '#aca6ff00')
  c.strokeStyle = fade
  c.lineWidth = 1
  c.beginPath()
  for (let i = -156; i <= 156; i += 12) {
    c.moveTo(-160, i)
    c.lineTo(160, i)
    c.moveTo(i, -160)
    c.lineTo(i, 160)
  }
  c.stroke()
  c.restore()
  draw('M-172 44L33 -20L152 16L-44 81Z', '#000000ba', '#8882cf55')
  c.translate(0, 1.6 * swing)
  if (kind === 'about') {
    c.save()
    c.transform(1, -0.24, 0.68, 0.68, 0, -2)
    const lift = Math.sin(t * 1.12) * 4
    const back = 'M-112 -39L-8 -105Q0 -110 8 -105L112 -39V48H-112Z'
    draw('M-112 -39L-120 -30V60H104L112 48H-112Z', edge, lilac)
    draw('M-116 -33V54H108', null, ice, 1)
    plate(back, foil)
    draw('M-106 -35L-5 -98Q0 -101 5 -98L106 -35V40H-106Z', edge, ink, 2)
    draw('M-96 -35L0 -93L96 -35V41H-96Z', ink, lilac)
    c.save()
    c.translate(0, lift)
    draw('M-105 -66H91L99 -58V34H-105Z', lilac, ink, 2)
    draw('M-102 -61H94L102 -53V39H-102Z', ink, ice)
    plate('M-98 -57H96L104 -49V42H-98Z', foil)
    draw('M-91 -50H89L97 -42V34H-91Z', ink)
    code(-79, -40, ice, 19)
    draw('M-15 -39H80M-15 -31H56M-15 -23H69', null, lilac, 3)
    draw('M-67 -12H16', null, acid, 4)
    c.restore()
    draw('M-112 -39L-8 20H8L112 -39V48H-112Z', edge, ice)
    plate('M-112 -32L0 31L112 -32V48H-112Z', foil)
    draw('M-110 -26L0 36L110 -26M-112 48L-14 9H14L112 48', null, ink, 2)
    draw('M-112 48L-12 5Q0 0 12 5L112 48L108 53H-116Z', edge, lilac)
    plate('M-116 53L-12 10Q-3 6 6 10L108 53Z', lime, acid)
    draw('M-93 49L-6 13L85 49Z', null, ink, 1.6)
    draw('M-37 42H25', null, ink, 3)
    draw('M-5 39A21 21 0 1 1 -5 -3A21 21 0 1 1 -5 39Z', ink, acid, 2)
    draw('M-5 1L-1 14L12 18L-1 22L-5 35L-9 22L-22 18L-9 14Z', acid)
    c.restore()
  } else if (kind === 'archive') {
    for (let i = 3; i >= 0; i--) {
      c.save()
      c.translate((1.5 - i) * (6 + 2 * swing), -31 + i * 20)
      const face = 'M-144 9L35 -42H53L146 -13V-6L-30 45H-50L-144 16Z'
      draw('M-144 16V23L-50 52H-30L146 1V-6L-30 45H-50Z', edge, lilac)
      draw('M-144 19L-50 48H-30L146 -3', null, i === 1 ? acid : ice, 0.7)
      plate(face, i === 2 ? lime : foil)
      draw('M-137 13L42 -38L135 -10L-41 41Z', null, ink, 1.3)
      draw('M-117 5L-83 -5L16 26L-18 36Z', acid, ink)
      draw('M-18 36V43L16 33V26Z', '#85a41a', ink)
      draw('M63 18L107 5L116 8L72 21Z', i % 2 ? lilac : acid, ink)
      if (!i) {
        draw('M-63 -7L32 -34L89 -16L-5 11Z', ink, ice)
        c.transform(1, -0.285, 1, 0.31, -51, -7)
        code(0, 0, ice, 21)
        draw('M0 28H80M0 36H57M0 42H72', null, lilac, 2)
        draw('M63 0H80V21H63Z', acid)
      }
      c.restore()
    }
  } else if (kind === 'category') {
    c.save()
    c.transform(1, -0.235, 0, 1, 0, 0)
    plate('M-94 28L-151 -56L-146 -62H-78L-59 -51H64L75 -46L126 28Z', foil)
    draw('M-94 28L-139 -47H69L126 28Z', ink, lilac)
    for (let i = 0; i < 3; i++) {
      c.save()
      c.translate(i * 9, 11 * i + (i - 1) * swing * 2)
      const x = -113 + i * 62
      const card = 'M-86 2L-122 -41H' + x + 'l3 -9h44l11 9H90L110 2Z'
      draw(card, [lilac, acid, '#ebeaff'][i], ink, 2)
      draw('M-107 -35H83M-104 -31H35', null, ink, 1.4)
      c.restore()
    }
    draw('M-94 28H126L165 -21V-15L128 34H-94Z', edge, lilac)
    plate('M-94 28L-57 -17H-3L11 -26H159L165 -21L126 28Z', lime, acid)
    draw('M-83 23L-53 -12H0L14 -21H158L124 23Z', null, ink, 1.5)
    draw('M-60 16L-42 -6H44L26 16Z', ink)
    c.transform(1, 0, -0.8, 1, -37, -2)
    code(0, 0, ice)
    draw('M140 -13V20M148 -13V20M156 -13V20', null, ink, 4)
    c.restore()
  } else {
    for (let i = 2; i >= 0; i--) {
      c.save()
      c.translate(-29 + i * 17, 13 - i * 8)
      c.rotate(-0.34 + i * (0.185 + 0.013 * swing))
      const tag = 'M-125 -10L-92 -29H106L114 -22V22L106 29H-92L-125 10Z'
      const hole = 'M-91 0A8 8 0 1 1 -107 0A8 8 0 1 1 -91 0Z'
      draw('M-125 10V15L-92 34H106L114 27V22L106 29H-92Z', edge, lilac)
      plate(tag + hole, i ? foil : lime, i ? ice : acid)
      draw('M-86 0A13 13 0 1 1 -112 0A13 13 0 1 1 -86 0Z' + hole, ink, ice)
      draw('M-76 -28V28M78 -28V28', null, ink, 2)
      draw('M-66 -20H68V20H-66Z', ink)
      code(-56, -12, ice, 24)
      draw('M7 -11H56M7 -5H38M7 10H48', null, i ? lilac : acid, 3)
      draw('M85 14L101 -14M93 14L109 -14', null, ink, 4)
      c.restore()
    }
    const cord = 'M-121 46C-154 57 -191 47 -173 16C-160 -7 -119 -13 -96 -6'
    draw(cord, null, ink, 5)
    draw(cord, null, ice, 2.5)
    draw(cord, null, lilac, 0.9)
  }
  c.restore()
}
