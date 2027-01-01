import { createSheets, transfer, W, H } from './press.js'
import { drawFocus } from './focus.js'
import { drawTerminal } from './terminal.js'
import { drawOrbit } from './orbit.js'
import { createKeys, frame } from './keyboard.js'
const painters = { M4: drawFocus, S3: drawTerminal, S4: drawTerminal, X1: drawOrbit }

/** @type {import('../../../utils/labControls').LabPainterFactory} */
export const mountPainter = (work, id) => {
  const canvas = work.querySelector('canvas.instrument')
  if (!(canvas instanceof HTMLCanvasElement) || id === 'light') throw Error('Missing instrument')
  return createInstrument(canvas, id)
}

/** @param {HTMLCanvasElement} canvas
 * @param {'M4'|'S3'|'S4'|'X1'} id
 */
export function createInstrument(canvas, id) {
  const { sheet, dispose: release } = createSheets()
  const keys = id === 'S4' ? createKeys() : null
  let disposed = false
  function draw(t, p, power, _x, y, pulse, detail = {}) {
    if (disposed || !canvas.clientWidth || !canvas.clientHeight || !painters[id]) return
    const { width, height, cx, cy, sx, sy } = frame(canvas, id)
    if (canvas.width !== width) canvas.width = width
    if (canvas.height !== height) canvas.height = height
    const c = canvas.getContext('2d')
    if (!c) throw Error('Canvas 2D unavailable')
    const s = width > 530 || height > 270 ? 2 : 1
    const { g, over } = sheet(s)
    const a = g.c
    a.save()
    a.clearRect(0, 0, W, H)
    painters[id](g, t, {
      id,
      value: p,
      hover: power,
      pointerY: y,
      hit: pulse,
      selected: detail?.index ?? keys?.initial,
      strokes: detail?.strokes ?? 0,
      down: detail?.down ?? false,
    })
    a.restore()
    c.clearRect(0, 0, width, height)
    c.save()
    c.setTransform(sx, 0, 0, sy, width / 2 - cx * sx, height / 2 - cy * sy)
    const distortion = id === 'M4' ? 0.23 + power * 0.09 + pulse * 0.14 : id === 'S3' ? 0.08 : 0
    transfer(c, a.canvas, over, s, t, id, distortion)
    c.restore()
  }
  return {
    keys,
    draw,
    dispose() {
      disposed = true
      release()
    },
  }
}
