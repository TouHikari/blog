const { cos, sin, PI } = Math
const cache = new Map()
function dye(c, x, y, X, Y, colors) {
  const g = c.createLinearGradient(x, y, X, Y)
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color))
  return g
}
function dots(c, color, size, r) {
  const key = color + size + ':' + r
  if (cache.has(key)) return cache.get(key)
  const tile = document.createElement('canvas')
  tile.width = tile.height = size * 2
  const p = tile.getContext('2d')
  if (!p) return color
  p.fillStyle = color
  for (const i of [0.5, 1.5]) {
    p.beginPath()
    p.arc(size * i, size * i, r, 0, PI * 2)
    p.fill()
  }
  const fill = c.createPattern(tile, 'repeat') ?? color
  cache.set(key, fill)
  return fill
}
export function drawArticle(c, w, h, t, seed) {
  const u = t * 0.38 + seed * 3.1
  c.save()
  c.scale(w / 530, h / 210)
  const path = (d, paint, alpha = 1) => {
    const p = typeof d === 'string' ? new Path2D(d) : d
    c.fillStyle = paint
    c.globalAlpha = alpha
    c.fill(p)
    c.globalAlpha = 1
    return p
  }
  const offset = 14 * sin(u * 0.85)
  const spectrum = dye(c, 118 + offset, 198, 460 + offset, 34, [
    '#282a51',
    '#7162d9',
    '#9aa8ff',
    '#edeffd',
    '#aaa6ec',
    '#615dc3',
    '#e4edff'
  ])
  c.save()
  c.translate(0, offset * 0.6)
  const back = path('M46 161L294 28L233 104L484 -33L383 125L167 199Z', spectrum, 0.52)
  path(back, dots(c, '#0c0d0c', 4, 2.33))
  path('M126 187L285 39L159 186L57 215Z', '#c7f637', 0.76)
  c.restore()
  const rotate = 0.052 * sin(u + 0.7)
  c.translate(333, 108)
  c.rotate(rotate - 0.329)
  c.translate(-333, -108)
  for (let layer = 0; layer < 2; layer++) {
    c.save()
    if (layer) c.translate(48 + 2 * offset, 19 + offset * 0.8)
    const band = new Path2D(
      'M48 123C122 44 348 -28 434 25C535 89 269 203 124 205L208 170C332 142 411 87 401 67C387 35 178 68 48 151Z'
    )
    c.save()
    c.translate(0, 6)
    path(band, '#8477fa')
    c.restore()
    path(band, layer ? spectrum : '#c7c8ce')
    c.save()
    c.clip(band)
    path(band, dots(c, layer ? '#18162f' : '#0d0e11', 3, layer ? 1.15 : 1.82), layer ? 0.77 : 1)
    c.strokeStyle = layer ? '#171529' : '#14171e'
    for (let i = 0; i < 32; i++) {
      c.beginPath()
      c.moveTo(37, 139 + i * 2)
      c.bezierCurveTo(145, 36 + i * 1.5, 384, -36 + i * 2.8, 434 - i * 1.3, 32 + i * 1.4)
      c.bezierCurveTo(520 - i * 3, 81 + i, 327, 189 - i * 0.95, 110, 211 - i * 0.77)
      c.globalAlpha = 0.46 + 0.16 * sin(0.6 * i + u)
      c.lineWidth = 0.65 + 1.45 * cos(i * 0.174 + u * 0.6) ** 10
      c.stroke()
    }
    c.restore()
    c.restore()
  }
  const z = offset * 0.86
  c.save()
  c.translate(z, -4)
  path('M45 161L415 88L338 117L564 92L379 139L451 115L135 172Z', '#0a0c0c')
  path('M44 157L425 73L321 116L563 89L297 149L343 121L113 169Z', '#171a11')
  const hot = path('M39 154L445 65L322 113L564 78L291 143L341 111L99 162Z', '#d2ff2b')
  c.save()
  c.clip(hot)
  path('M14 120L374 48L215 156L61 178Z', dots(c, '#1b2412', 3, 1.39))
  path('M364 72L525 64L442 149L326 150Z', dots(c, '#1b2412', 3, 0.89))
  const shine = 295 + 177 * sin(u * 1.74)
  c.fillStyle = dye(c, shine - 54, 111, shine + 54, 130, ['#e7ff7600', '#f6ffbed9', '#d6fc6300'])
  c.fillRect(26, 45, 506, 130)
  c.restore()
  path('M189 160L526 99L450 119Z', '#eceefb')
  c.restore()
  c.save()
  c.translate(0, offset * 0.3)
  path('M282 210L549 115L520 181L412 213Z', dots(c, '#a9b7ff', 4, 1.58), 0.67)
  path('M463 16L566 -18L556 51Z', '#342966', 0.87)
  for (let j = 0; j < 5; j++) {
    c.save()
    c.translate(446 + j * 9 + z * 0.32, 165)
    path('M0 13L9 0H14L5 13Z', j < 2 ? '#caff25' : '#9ba6b8', 0.95)
    c.restore()
  }
  c.restore()
  c.restore()
}
