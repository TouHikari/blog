import { createLayer } from './gpu.js'
import { screenVertex, nebulaFragment, waveVertex, waveFragment, bloomFragment } from './shaders.js'

/** @type {import('../../../utils/labControls').LabPainterFactory} */
export const mountPainter = (work, _id, invalidate) => {
  const host = work.querySelector('.light-host')
  if (!(host instanceof HTMLElement)) throw Error('Missing light host')
  const scene = createLight(host, invalidate)
  return {
    keys: null,
    draw: (t, value, _power, x, y) => scene.draw(t, value, x * 2 - 1, y * 2 - 1),
    dispose: scene.dispose,
  }
}

const { min, max, sqrt, floor, exp, pow, sin, cos } = Math
const clamp = (x, a = 0, b = 1) => max(a, min(b, x)),
  mix = (a, b, t) => a + (b - a) * t
const cubic = x => x * x * (3 - 2 * x),
  step = (a, b, x) => cubic(clamp((x - a) / (b - a)))
function seeded(i) {
  return () => (i = (Math.imul(i, 1664525) + 1013904223) >>> 0) / 4294967296
}
function canvas() {
  const c = document.createElement('canvas')
  c.width = 1
  c.height = 1
  Object.assign(c.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', pointerEvents: 'none' })
  return c
}
function stops(g, ...colors) {
  colors.forEach((e, i) => g.addColorStop(i / (colors.length - 1), e))
  return g
}
function grad(c, x, y, X, Y, ...colors) {
  return stops(c.createLinearGradient(x, y, X, Y), ...colors)
}
function halo(c, x, y, r, ...colors) {
  if (r <= 0) return
  c.fillStyle = stops(c.createRadialGradient(x, y, 0, x, y, r), ...colors)
  c.fillRect(x - r, y - r, r * 2, r * 2)
}
function seg(c, col, width, ...p) {
  c.beginPath()
  c.moveTo(p[0], p[1])
  for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1])
  c.strokeStyle = col
  c.lineWidth = width
  c.stroke()
}
function poly(c, col, ...p) {
  c.beginPath()
  c.moveTo(p[0], p[1])
  for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1])
  c.closePath()
  c.fillStyle = col
  c.fill()
}

/**
 * @param {HTMLElement} host
 * @param {() => void} invalidate
 */
export function createLight(host, invalidate) {
  const rand = seeded(7143),
    nt = Float32Array.from({ length: 65536 }, rand)
  function noise(x, y) {
    const i = floor(x),
      j = floor(y),
      f = cubic(x - i),
      g = cubic(y - j)
    const a = (j & 255) << 8,
      b = ((j + 1) & 255) << 8,
      u = i & 255,
      v = (i + 1) & 255
    return mix(mix(nt[a + u], nt[a + v], f), mix(nt[b + u], nt[b + v], f), g)
  }
  function clouds(x, y) {
    return (
      noise(x, y) * 0.48 +
      noise(x * 2.03 + 5, y * 2.1) * 0.26 +
      noise(x * 4, y * 4.15) * 0.14 +
      noise(x * 8, y * 8) * 0.08 +
      noise(x * 16, y * 16) * 0.04
    )
  }

  let W,
    H,
    M,
    D,
    lastDpr,
    coast = 0,
    last
  const [land, plate, light, air] = Array.from({ length: 4 }, canvas)

  land.style.background = 'var(--still) center / cover no-repeat'
  const sky = air.getContext('2d')
  if (!sky) throw Error('Canvas 2D unavailable')

  const background = host.style.backgroundColor
  host.style.backgroundColor = '#050809'
  host.append(land, plate, light, air)
  function interference() {
    const n = 512,
      k = seeded(73122),
      a = new Uint8Array(n * n)
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        a[y * n + x] = 255 * clamp(0.5 + (clouds((x * 22.4) / n, (y * 22.4) / n) - 0.5) * 1.16 + k() * 0.05)
      }
    return { n, dat: a }
  }

  function nebulaGPU(g, { create, link }) {
    const { program, u } = link(screenVertex, nebulaFragment, [
      'res',
      'center',
      'look',
      't',
      'p',
      'beat',
      'opening',
      'run',
    ])
    g.useProgram(program)
    const map = interference()
    g.bindTexture(g.TEXTURE_2D, create('Texture'))
    g.texImage2D(g.TEXTURE_2D, 0, g.R8, map.n, map.n, 0, g.RED, g.UNSIGNED_BYTE, map.dat)
    g.generateMipmap(g.TEXTURE_2D)
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR)
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR)

    return function project(t, p, x, y, dx, dy, beat, open, run, rise) {
      g.viewport(0, 0, light.width, light.height)
      // 以光心为原点缩放投影，避免对已渲染的星云二次采样。
      g.uniform2f(u.center, (x * light.width) / W, light.height * (y / H + rise - 1))
      g.uniform2f(u.res, light.width * rise, light.height * rise)
      g.uniform2f(u.look, dx, dy)
      g.uniform1f(u.opening, open)
      g.uniform1f(u.run, run)
      g.uniform1f(u.t, t)
      g.uniform1f(u.p, p)
      g.uniform1f(u.beat, beat)
      g.drawArrays(g.TRIANGLES, 0, 3)
    }
  }
  function planarLight(c, x, y, len, w, angle, stops) {
    c.save()
    c.translate(x, y)
    c.rotate(angle)
    c.scale(len, w)
    halo(c, 0, 0, 1, ...stops)
    c.restore()
  }
  function lowPower(c, t, p, x, y, open, run) {
    c.save()
    c.globalAlpha = step(0.092, 0.597, p)
    c.translate(x, y)
    const length = M * (0.42 + 0.58 * open)
    c.fillStyle = grad(c, -W, -H, W, H, '#030607', '#0c1214', '#05090a')
    c.fillRect(-x, -y, W, H)
    c.globalCompositeOperation = 'lighter'
    planarLight(c, 0, 0, length * 1.41, length * 0.52, -0.49, [
      '#ff522955',
      '#8c371e39',
      '#4151552e',
      '#181f2500',
    ])
    planarLight(c, length * 0.39, -length * 0.17, length * 0.96, length * 0.45, -0.98, [
      '#8daead60',
      '#47606449',
      '#141c2500',
    ])
    planarLight(c, 0, 0, length * 0.76, length * 0.51, 0.16, ['#ffb19395', '#ff401734', '#0e141a00'])
    for (let j = -3; j <= 8; j++) {
      const n = j + (run - floor(run)),
        id = floor(run) - j,
        s = length * 0.139 * exp(0.309 * n)
      const alpha = step(-3, -0.5, n) * (1 - step(6.2, 8, n)) * 0.81
      c.save()
      c.globalAlpha *= alpha
      c.rotate(-0.41 + 0.17 * p + id * 0.09 + 0.25 * sin(0.56 * id + t * 0.078))
      c.translate(0.21 * s * sin(id * 0.713), 0.14 * s * cos(id * 0.88))
      c.transform(1, 0.045, 0.205, 0.73, 0, 0)
      c.strokeStyle =
        sin(id * 2.15 + 1.16) > 0.57
          ? grad(c, -s, s, s, -s, '#ff471580', '#ff613661', '#c4c7be99')
          : grad(c, -s, s, s, -s, '#64848154', '#a5bac179', '#d9e8ddd3')
      for (let i = 0; i < 7; i++) {
        const dim = s * pow(0.934, i)
        c.lineWidth = i === 0 ? 1.31 : 0.56
        c.strokeRect(-dim, -dim, dim * 2, dim * 2)
        c.globalAlpha *= 0.695
      }
      c.restore()
    }
    c.restore()
  }

  function project(t, p, x, y, dx, dy, beat, open, run, rise) {
    const visible = p > 0.035 && rise >= 0.0001
    const painted = visible && nebula.draw(t, p, x, y, dx, dy, beat, open, run, rise)
    light.style.opacity = painted ? '1' : '0'
    if (visible && !painted) {
      sky.save()
      sky.translate(x, y)
      sky.scale(rise, rise)
      sky.translate(-x, -y)
      lowPower(sky, t, p, x, y, open, run)
      sky.restore()
    }
  }
  function gleam(c, x, y, open, beat) {
    const w = clamp(0.0024 * M, 1.1, 3.75) * (0.97 + 0.09 * beat)
    c.save()
    c.globalCompositeOperation = 'lighter'
    planarLight(c, x, y, M * (0.107 + 0.087 * open), M * (0.037 + 0.051 * open), -0.33, [
      '#ff7b466b',
      '#ee3a161b',
      '#cf301408',
      '#bd200900',
    ])
    planarLight(c, x, y, M * (0.133 + 0.069 * open), w * 0.78, 0, ['#fffce6', '#ff92614f', '#fd392300'])
    planarLight(c, x, y, w * 11.5, w * 0.79, -0.65, ['#fffcefd4', '#ffcea831', '#f8562b00'])
    planarLight(c, x, y, w * (2.75 + open), w * 0.78, 0, ['#fff', '#ffffef', '#ffb38800'])
    c.restore()
  }

  function waveGPU(g, { create, link }) {
    const keys = ['time', 'pointer', 'progress', 'sheet', 'heart', 'size']
    const silk = link(waveVertex, waveFragment, keys)
    const shade = link(screenVertex, bloomFragment, keys)
    const obj = create('VertexArray')
    g.bindVertexArray(obj)
    const nx = 364,
      ny = 112,
      points = [],
      indices = []
    for (let j = 0; j <= ny; j++)
      for (let i = 0; i <= nx; i++) {
        points.push(i / nx, j / ny)
        const n = j * (nx + 1) + i
        if (j < ny && i < nx) indices.push(n, n + 1, n + nx + 1, n + 1, n + nx + 2, n + nx + 1)
      }
    const indexCount = indices.length
    const bind = (kind, items) => {
      g.bindBuffer(kind, create('Buffer'))
      g.bufferData(kind, items, g.STATIC_DRAW)
    }
    bind(g.ARRAY_BUFFER, new Float32Array(points))
    g.enableVertexAttribArray(0)
    g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0)
    bind(g.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices))
    g.bindVertexArray(null)
    const texture = create('Texture'),
      buffer = create('Framebuffer')
    g.bindTexture(g.TEXTURE_2D, texture)
    for (const key of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T])
      g.texParameteri(g.TEXTURE_2D, key, g.CLAMP_TO_EDGE)
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR)
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR)
    g.blendFunc(g.ONE, g.ONE)
    let w = 0,
      h = 0
    return function draw(time, progress, x, y, dx, dy) {
      const ratio = min(1.8, max(1.18, lastDpr), sqrt(3000000 / (W * H)))
      const width = floor(W * ratio),
        height = floor(H * ratio)
      if (width !== w || height !== h) {
        plate.width = w = width
        plate.height = h = height
        g.viewport(0, 0, w, h)
        g.bindTexture(g.TEXTURE_2D, texture)
        g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, w, h, 0, g.RGBA, g.UNSIGNED_BYTE, null)
        g.bindFramebuffer(g.FRAMEBUFFER, buffer)
        g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, texture, 0)
        if (g.checkFramebufferStatus(g.FRAMEBUFFER) !== g.FRAMEBUFFER_COMPLETE)
          throw Error('Offscreen framebuffer is incomplete')
        g.bindFramebuffer(g.FRAMEBUFFER, null)
      }
      function use({ program, u }) {
        g.useProgram(program)
        g.uniform1f(u.time, time)
        g.uniform1f(u.progress, progress)
        g.uniform2f(u.size, w, h)
        g.uniform2f(u.pointer, dx, -dy)
        g.uniform2f(u.heart, x / W, 1 - y / H)
      }
      g.bindFramebuffer(g.FRAMEBUFFER, buffer)
      g.clear(g.COLOR_BUFFER_BIT)
      g.enable(g.BLEND)
      g.bindVertexArray(obj)
      use(silk)
      for (let i = 0; i < 4; i++) {
        g.uniform1i(silk.u.sheet, i)
        g.drawElements(g.TRIANGLES, indexCount, g.UNSIGNED_SHORT, 0)
      }
      g.disable(g.BLEND)
      g.bindVertexArray(null)
      g.bindFramebuffer(g.FRAMEBUFFER, null)
      g.generateMipmap(g.TEXTURE_2D)
      use(shade)
      g.drawArrays(g.TRIANGLES, 0, 3)
    }
  }

  function firstLight(t, p, x, y, dx, dy) {
    const a = 1 - step(0.233, 0.446, p)
    const painted = a > 0 && wave.draw(t, p, x, y, dx, dy)
    plate.style.opacity = String(painted ? a : 0)
    land.style.opacity = String(painted ? 0 : a)
  }
  const ash = Array.from({ length: 1270 }, () => [rand(), rand(), rand(), rand(), rand()])
  function drift(t, p, x, y, travel, px, py) {
    const c = sky
    c.save()
    c.globalCompositeOperation = 'lighter'
    const tunnel = step(0.166, 0.84, p)
    for (let i = 0; i < ash.length; i++) {
      const [u, v, s, a, z] = ash[i]
      const d =
        (((z * 1.25 + 1.25 - travel * 0.77 - tunnel * 1.2 - p * 0.37 - t * 0.005) % 1.25) + 1.25) % 1.25
      const scale = 0.52 / (d + 0.036)
      const du = ((((u + 10 - t * 0.014 * (1 - tunnel) + 0.005 * cos(t * 0.35 + z * 101)) % 1) + 1) % 1) - 0.5
      const dv = ((((v + 10 + t * 0.01 * (1 - tunnel) + 0.005 * sin(t * 0.52 + a * 104)) % 1) + 1) % 1) - 0.5
      const X = x + (du * 2.9 + px * 0.015) * W * scale,
        Y = y + (dv * 2.9 + py * 0.013) * H * scale
      if (X > W + 8 || Y > H + 8 || X < -8 || Y < -8) continue
      const size = min(5, (0.25 + s * 1.19) * scale * 0.83),
        fire = z > 0.84
      c.globalAlpha = clamp(
        step(0, 0.18, d) *
          (1 - step(1, 1.25, d)) *
          (0.17 + 0.45 * a) *
          (0.7 + 0.27 * cos(t * 1.37 + 52 * u)) *
          (0.98 - 0.47 * step(0.22, 0.49, p) + tunnel * 0.21),
      )
      c.fillStyle = fire ? '#ff643f' : '#c2d2d2'
      if (d < 0.114) halo(c, X, Y, size * 3, fire ? '#ff643fe3' : '#c5dfdead', '#abcaca00')
      else if (d < 0.37 && p < 0.32) seg(c, c.fillStyle, size * 0.7, X, Y, X - scale * 3, Y + scale * 1.25)
      else c.fillRect(X, Y, size, size)
    }
    c.restore()
  }

  const corners8 = Array.from({ length: 16 }, (_, n) =>
    Array.from({ length: 4 }, (_, b) => (n & (1 << b) ? 1 : -1)),
  )
  const edges8 = []
  for (let n = 0; n < 16; n++)
    for (let stride = 1; stride <= 8; stride *= 2) if (!(n & stride)) edges8.push([n, n + stride])
  function rotate8(v, a, b, theta) {
    const q = v[a],
      s = sin(theta),
      k = cos(theta)
    v[a] = q * k - v[b] * s
    v[b] = q * s + v[b] * k
  }

  function polytope(c, t, p, x, y, px, py, opening, speed) {
    const appear = step(0.104, 0.512, p)
    if (!appear) return
    c.save()
    c.translate(x, y)
    c.globalCompositeOperation = 'lighter'
    for (let j = -3; j <= 7; j++) {
      const id = floor(speed) - j,
        depth = j + speed - floor(speed)
      const s = M * 0.123 * (0.42 + 0.58 * opening) * exp(depth * 0.371)
      const fade = appear * step(-3, -0.75, depth) * (1 - step(5.24, 8, depth))
      const pts = corners8.map(v => {
        const a = v.slice()
        rotate8(a, 0, 3, 0.41 + 0.32 * sin(t * 0.094 + id * 0.28) + p * 0.92)
        rotate8(a, 1, 2, 0.42 + cos(t * 0.095 + id * 0.231) * 0.259)
        rotate8(a, 2, 3, 0.57 * sin(0.61 * id + t * 0.089))
        rotate8(a, 0, 1, -0.22 - 0.125 * id + p * 0.14)
        const rw = 2.81 / (3.23 - a[3]),
          rz = 3.66 / (4.52 - a[2] * rw)
        return [(a[0] * rw + 0.08 * px) * rz * s, (a[1] * rw + 0.08 * py) * rz * s, a[2] * rw * rz, a[3]]
      })
      const lit = sin(id * 2.15 + 1.16) > 0.38
      for (const [a, b] of edges8) {
        const u = pts[a],
          v = pts[b],
          f = clamp(0.51 + u[2] * 0.26 + v[3] * 0.18)
        const fire = lit && v[3] > 0.35 && a % 2 === 0
        const ink = fire ? '#ff4622' : u[3] < -0.29 ? '#8aa8ae' : v[3] > 0.28 ? '#dcebe6' : '#879ca8'
        c.globalAlpha = fade * (fire ? 0.62 : 0.036 + 0.297 * f)
        seg(c, ink, fire ? 0.89 : 0.45 + f * 0.38, u[0], u[1], v[0], v[1])
        c.fillStyle = ink
        c.fillRect(u[0] - 0.75, u[1] - 0.75, 1.48, 1.48)
        if ((a + b + id) % 7 === 0) {
          c.globalAlpha = fade * 0.22
          for (let g = 1; g < 13; g++) {
            const k = g / 13
            c.fillRect(mix(u[0], v[0], k), mix(u[1], v[1], k), 1.2, 0.87)
          }
        }
      }
      if (id % 2 === 0) {
        const u = pts[4],
          v = pts[5],
          a = pts[1],
          b = pts[0]
        c.globalAlpha = fade * 0.107
        poly(
          c,
          grad(c, u[0], u[1], a[0], a[1], lit ? '#ff411b' : '#a0c0be', '#71868323', '#4d6d7f'),
          u[0],
          u[1],
          v[0],
          v[1],
          a[0],
          a[1],
          b[0],
          b[1],
        )
      }
    }
    c.restore()
  }

  function size() {
    const newW = host.clientWidth,
      newH = host.clientHeight,
      dpr = window.devicePixelRatio || 1
    if (!newW || !newH) return false
    if (W === newW && H === newH && lastDpr === dpr) return true
    W = newW
    H = newH
    M = min(W, H)
    lastDpr = dpr
    D = min(dpr, 1.85, 2048 / max(W, H))
    for (const c of [air, light]) {
      const scale = c === light ? min(D, 1.35, 1620 / max(W, H)) : D
      c.width = Math.round(W * scale)
      c.height = Math.round(H * scale)
    }
    sky.setTransform(D, 0, 0, D, 0, 0)
    return true
  }
  const nebula = createLayer(light, true, nebulaGPU, invalidate)
  const wave = createLayer(plate, false, waveGPU, invalidate)
  let disposed = false
  function dispose() {
    if (disposed) return
    disposed = true
    wave.dispose()
    nebula.dispose()
    for (const layer of [land, plate, light, air]) {
      layer.remove()
      layer.width = layer.height = 0
    }
    host.style.backgroundColor = background
  }
  return {
    dispose,
    draw(t, p, px = 0, py = 0) {
      if (disposed || !size()) return
      if (last !== undefined)
        coast += clamp(t - last, 0, 0.1) * step(0.078, 0.6, p) * (0.202 + 0.013 * cos(0.246 * t))
      last = t
      const x = W * (0.445 + 0.055 * step(0.1, 0.69, p) + px * 0.018)
      const y = H * (0.555 - 0.055 * step(0.1, 0.69, p) + py * 0.025)
      const travel = step(0.008, 0.773, p)
      const beat = 0.51 + 0.38 * sin(t * 1.52 + 0.18 * sin(0.83 * t)) + 0.09 * sin(3.04 * t + 0.4)

      const run = -1.61 + 5.4 * step(0.014, 1, p) + coast
      const room = p * mix(0.47, 1, step(0.205, 0.505, p))
      const open = step(0.041, 0.655, room)
      const rise = step(0.268, 0.552, p)

      firstLight(t, p * 0.682, x, y, px, py)
      sky.clearRect(0, 0, W, H)
      project(t, room, x, y, px, py, beat, open, run, rise)
      if (rise > 0) {
        sky.save()
        sky.translate(x, y)
        sky.scale(rise, rise)
        sky.translate(-x, -y)
        polytope(sky, t, room, x, y, px, py, open, run)
        sky.restore()
      }
      drift(t, p, x, y, travel, px, py)

      gleam(sky, x, y, open, beat)
    },
  }
}
