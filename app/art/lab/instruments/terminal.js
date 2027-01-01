import { rows, projection } from './keyboard.js'
export function drawTerminal(
  { c, ink, acid, lilac, ice, draw, plate, tint, foil, lime, edge, code, grid },
  t,
  { id, value, pointerY, hover, strokes, selected, down, hit },
) {
  c.save()
  const crt = id === 'S3'
  const line = (p, v = ink, w = 1) => draw(p, null, v, w)
  function cable(p) {
    line(p, ink, 9)
    line(p, lilac, 6)
    line(p, ink, 4)
    c.save()
    c.translate(0, -1)
    line(p, ice, 1.4)
    c.setLineDash([1, 3])
    line(p, ink, 2)
    c.restore()
  }
  grid(324, 141, 222)
  if (crt) {
    draw('M78 150L310 111L445 140L224 189Z', ink, lilac, 0.55)
    cable('M161 118C66 92 29 172 122 169S243 205 149 200C83 197 92 153 196 176S279 144 327 169')
    cable('M191 132C113 84 118 33 174 36C277 42 459 130 551 85S492 4 458 58S578 133 613 81')
    draw('M151 119L247 149L407 127V144L249 174L151 145Z', edge, ice)
    line('M151 136L249 165L407 137', ink, 4)
    line('M151 141L249 170L407 141', ice)
    plate('M141 37L187 25L210 13L315 3L407 14L247 48Z', foil)
    for (let i = 0; i < 14; i++)
      line('M' + (211 + i * 7) + ' ' + (16 - i * 0.59) + 'l32 5', ink, 1.8)
    plate(
      'M141 37L189 29L217 39L252 35L250 165L151 137Q144 135 144 128Z',
      tint(143, 125, 231, 32, lilac, ice, lilac, ink),
    )
    draw('M141 37L188 29L215 39L149 54Z', edge, ice)
    line('M219 40L221 156M229 38L231 158', ink, 2)
    line('M224 40L226 155', ice, 1.5)
    for (let i = 0; i < 11; i++) {
      line('M' + (152 + i * 5.6) + ' ' + (65 + i * 1.37) + 'v27', ink, 3.5)
      line('M' + (154 + i * 5.6) + ' ' + (65 + i * 1.37) + 'v27', ice, 0.85)
    }
    c.save()
    c.transform(1, 0.28, 0, 1, 150, 101)
    draw('M0 0H55V28H0Z', ink, ice)
    draw('M3 4H22V23H3Z', edge, lilac)
    for (let i = 0; i < 5; i++) line('M26 ' + (4 + i * 4) + 'h25', lilac, 1.2)
    draw('M11 8L-6 9V19L11 18Z', edge, lilac)
    line('M-3 10V18M1 10V18M5 10V18', ice)
    c.restore()
    c.save()
    c.transform(1, -0.164, 0.045, 1, 239, 39)
    plate('M-9 6L3 0H168Q178 0 178 12V119Q178 131 166 131H7L-8 123Z', foil)
    draw(
      'M10 1H167Q177 1 177 12V118Q177 129 166 129H11Q1 129 1 118V12Q1 1 10 1Z',
      tint(5, 3, 139, 133, ice, lilac, ice, lilac),
      ink,
      2,
    )
    plate('M12 7H164Q170 7 170 14V105H7V13Q7 7 12 7Z', edge, ink)
    const glass =
      'M23 15Q89 8 154 15Q163 17 163 27Q167 59 162 88Q161 96 151 97Q83 103 24 97Q16 96 15 86Q11 51 15 24Q16 17 23 15Z'
    draw(glass, ink, ice, 2)
    c.save()
    c.clip(new Path2D(glass))
    const glow = c.createRadialGradient(83, 53, 8, 88, 53, 83)
    ;[ice, acid, acid, ink].forEach((v, i) => glow.addColorStop(i / 3, v))
    draw(glass, glow)
    const offset = Math.abs(value - 0.72)
    const noise = 1 - Math.exp((-offset * offset) / 0.026)
    const scan = 14 + ((value * 71 + t * 8) % 84)
    c.fillStyle = '#ffffffa1'
    c.fillRect(12, scan, 153, 4)
    for (let n = 0; n < 95 * noise; n++) {
      c.fillStyle = n % 3 ? ink : lilac
      c.fillRect(
        14 + ((n * 43) % 147),
        14 + ((n * 37 + Math.floor(t * 24)) % 83),
        4 + (n % 21),
        1.8,
      )
    }
    for (let j = 0; j < 14; j++) {
      const y = 13 + ((j * 7 + t * 12) % 98)
      line('M20 ' + y + 'h' + (10 + 18 * Math.cos(j) ** 2) + 'm3 0h5M140 ' + y + 'h16', ink, 1.6)
    }
    c.save()
    const strength = 1 - 0.96 * noise
    c.translate(
      (value - 0.72) * 39 + noise * 6 * Math.sin(t * 4),
      noise * ((pointerY - 0.5) * 9 * hover + 4 * Math.cos(t * 2)),
    )
    const spectre = new Path2D(
      'M38 98L59 77L65 73L58 54Q52 33 72 24Q98 14 110 32L114 45L108 54L110 61L102 64L100 74L94 80L80 76L75 85L90 98Z M81 43Q85 40 96 45L93 54Q91 60 82 56L78 51Z M103 43L110 41L106 51L103 53Z M98 53L101 63L93 62Z M70 58L72 65L79 68L73 72L67 64Z',
    )
    for (let j = 0; j < 37; j++) {
      const y = 20 + j * 2.13
      const bend = Math.sin(j * 11 + 0.52 * t) * 2 + Math.sin(j * 0.6 + t) * 3
      const shift =
        bend * (1.4 - strength) + 28 * (1 - strength) ** 3 * Math.sin(j * 29.18 + t * 1.9)
      c.save()
      c.beginPath()
      c.rect(18, y, 143, j % 6 ? 1.65 : 1.1)
      c.clip()
      c.translate(shift, 0)
      c.globalAlpha = 0.25 + 0.75 * strength
      draw(spectre, ink)
      c.restore()
    }
    line('M32 84L75 74H85M24 87H47M39 43H69M101 33H136M96 65H125M86 71H113M49 37H83', ink, 1.2)
    line('M48 34H116M76 49H99M31 76H83', acid, 1)
    c.restore()
    const wave = new Path2D()
    for (let x = 9; x <= 170; x++) {
      const a = x - 85 - ((value - 0.72) * 98 + noise * 7 * Math.sin(2 * t))
      wave.lineTo(
        x,
        78 +
          Math.sin(x * 0.61 + t * 7) * (1 + 17 * Math.exp((-a * a) / 92)) +
          2 * Math.sin(x * 0.2 + t),
      )
    }
    line(wave, ink, 4)
    line(wave, ice, 1.55)
    c.globalAlpha = 0.32
    for (let i = 9; i < 105; i += 3) line('M10 ' + i + 'q76 -4 160 0', ink, 1.25)
    line('M10 ' + (5 + ((t * 37) % 108)) + 'h162', ice, 6)
    c.restore()
    line('M21 41Q21 21 29 21L60 18', ice, 2)
    draw('M9 109H90V123H9Z', ink)
    code(14, 111, ice, 10)
    draw('M69 112H84V120H69Z', Math.sin(9 * t) > -0.3 ? acid : lilac)
    for (let x = 103; x <= 140; x += 4) line('M' + x + ' 112v10', ink, 2)
    draw('M150 116a8 8 0 1 0 16 0a8 8 0 1 0 -16 0', acid, ink, 3)
    line(
      'M158 116l' + 6 * Math.sin((value - 0.5) * 4) + ' ' + -6 * Math.cos((value - 0.5) * 4),
      ink,
      2,
    )
    c.restore()
  } else {
    cable('M202 103C-11 152 109 22 213 64S481 221 584 136C632 96 541 89 511 137')
    const feed = 12 + strokes
    function paper(p, color, dir) {
      const pos = (u) =>
        [0, 1].map(
          (i) =>
            p[i] * (1 - u) ** 3 +
            3 * p[i + 2] * u * (1 - u) ** 2 +
            3 * p[i + 4] * u * u * (1 - u) +
            p[i + 6] * u ** 3,
        )
      const path = new Path2D(),
        holes = new Path2D(),
        rim = new Path2D()
      for (let i = 0; i <= 52; i++) {
        const [x, y] = pos(i / 52)
        path.lineTo(x, y)
        rim.lineTo(x, y + 4)
      }
      for (let i = 52; i >= 0; i--) {
        const [x, y] = pos(i / 52)
        path.lineTo(x, y + 36)
      }
      path.closePath()
      plate(path, color, ice)
      line(rim, ink, 1.3)
      for (let i = 0; i < 26; i++) {
        const u = (i + 0.5 + dir * -0.5) / 26
        const [x, y] = pos(u),
          [x1, y1] = pos(u + 0.012)
        for (let j = 0; j < 5; j++) {
          if (j !== 2 && Math.sin((i - dir * feed) * 145 + j * 17) < 0) continue
          const a = y + 7 + j * 5
          holes.moveTo(x, a)
          holes.lineTo(x1, a + y1 - y)
          holes.lineTo(x1, a + y1 - y + 3)
          holes.lineTo(x, a + 3)
          holes.closePath()
        }
      }
      draw(holes, ink)
    }
    paper([323, 57, 252, -9, 86, 2, 91, 83], foil, -1)
    paper([91, 83, 93, 127, 270, 12, 399, 17], lime, 1)
    paper([399, 17, 473, 3, 557, 13, 555, 67], foil, 1)
    paper([555, 67, 550, 98, 459, 32, 457, 76], lime, -1)
    paper([457, 76, 460, 134, 589, 153, 623, 92], foil, 1)
  }
  if (crt) c.transform(0.657, -0.124, 0.51, 0.325, 287, 160)
  else c.transform(...projection)
  const top = 'M0 6L6 0H299L306 7V96L300 102H7L0 95Z'
  draw('M-24 35L250 17L294 123H-19Z', ink)
  c.save()
  c.translate(-17, 18)
  draw(top, ink, lilac)
  c.restore()
  plate('M0 6V95L7 102H300L283 120H-10L-17 113V24Z', edge, lilac)
  line('M-5 13V100L2 107H295', ink, 2)
  line('M-9 16V103L-2 111H291', ice, 1.3)
  for (let i = 0; i < 16; i++) line('M' + (15 + i * 5) + ' 112l-5 6', ink, 2)
  plate(top, foil)
  draw('M7 12H299V95H7Z', ink, ice)
  for (let j = 0; j < 4; j++)
    line('M14 ' + (3 + j * 2) + 'h' + (112 + j * 6) + 'l5 -2h52', ink, 0.85)
  code(199, 3, ink, 6)
  for (let j = 0; j < 4; j++)
    draw('M' + (259 + j * 9) + ' 3h7v6h-7Z', Math.floor(t * 4) % 4 === j ? ice : acid, ink)
  let keyIndex = 0

  for (let j = 0; j < 5; j++) {
    let x = 9
    for (const [i, k] of rows[j].entries()) {
      const w = k * 18 - 2
      const push = !crt && keyIndex++ === selected
      const lift = (crt ? 13 : 10) - (push ? (down ? 9 : 6 * hit * hit) : 0)
      const scar = (x / 18 - 7 - (crt ? 0 : 2) + j * 0.63 + 16) % 16
      const bright = (scar < 4 && scar % 1 < 0.73) || k === 6 || (i === 0 && j === 0) || push
      c.save()
      c.translate(x + lift * 0.93, 14 + j * 16 - lift)
      const d = lift * 0.93
      draw(
        'M0 1V13H' + w + 'l-' + d + ' ' + lift + 'h-' + w + 'V' + (lift + 1) + 'Z',
        bright ? lime : edge,
        ink,
        1.4,
      )
      line('M0 13l-' + d + ' ' + lift, lilac, 0.9)
      for (let h = 3; h < w; h += 4) line('M' + h + ' 14l-' + d * 0.8 + ' ' + lift * 0.8, ink, 1)
      draw(
        'M0 1Q' + w * 0.5 + ' 3 ' + w + ' 1V13H0Z',
        push ? (down || hit > 0.5 ? ice : ink) : bright ? acid : j === 0 ? lilac : ice,
        ink,
        1.4,
      )
      if (!crt && push) {
        const color = down || hit > 0.5 ? ink : acid
        line('M0 1H' + w + 'V13H0Z', acid, down ? 4 : 2)
        line('M3 7H' + (w - 3) + 'm-5 -4l5 4l-5 4', color, 2.4)
      } else if (bright) draw('M3 11L' + w * 0.53 + ' 4L' + w * 0.75 + ' 4Z', ink)
      else line('M3 5h' + (3 + (i % 4)) + 'M3 8h2', ink, 1.5)
      c.restore()
      x += k * 18
    }
  }
  c.restore()
}
