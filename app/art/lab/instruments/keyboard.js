export const rows = [
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2],
    [1.5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.5],
    [2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2],
    [2.5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.5],
    [1.5, 1.5, 1, 6, 1, 1, 1, 1, 1, 1],
  ],
  projection = [1, -0.235, 0.93, 0.65, 134, 105]
export function frame(canvas, id) {
  const w = canvas.clientWidth,
    h = canvas.clientHeight
  const ratio = Math.min(2.5, Math.max(1.5, devicePixelRatio))
  const width = Math.round(w * ratio),
    height = Math.round(h * ratio)
  const [cx, cy, span] = {
    M4: [330, 108, 648],
    S3: [335, 106, 598],
    S4: [350, 103, 586],
    X1: [315, 108, 634],
  }[id]
  const sx = Math.min(width / span, height / 211),
    sy = Math.min(height / 225, sx * 1.36)
  return { width, height, cx, cy, sx, sy }
}
export function createKeys() {
  const keys = []
  const byRow = rows.map((widths, row) => {
    let left = 9
    return widths.map((units, col) => {
      const key = {
        row,
        col,
        index: keys.length,
        x: left + units * 9 - 1 + 9.3,
        y: 11 + row * 16,
        units,
      }
      left += units * 18
      keys.push(key)
      return key
    })
  })
  function nearest(items, distance) {
    return items.reduce((best, item) => (distance(item) < distance(best) ? item : best))
  }
  function geometry(canvas) {
    const box = canvas.getBoundingClientRect()
    const surface = canvas.closest('.surface').getBoundingClientRect()
    const { width, height, sx, sy, cx, cy } = frame(canvas, 'S4')
    const scaleX = (sx * box.width) / width
    const scaleY = (sy * box.height) / height
    const [a, b, c, d, e, f] = projection
    const originX = box.left - surface.left + box.width / 2 + (e - cx) * scaleX
    const originY = box.top - surface.top + box.height / 2 + (f - cy) * scaleY
    return {
      center({ x, y }) {
        return [
          (originX + (a * x + c * y) * scaleX) / surface.width,
          (originY + (b * x + d * y) * scaleY) / surface.height,
        ]
      },
      pick(x, y) {
        const u = (x * surface.width - originX) / scaleX
        const v = (y * surface.height - originY) / scaleY
        const det = a * d - b * c
        const px = (d * u - c * v) / det,
          py = (a * v - b * u) / det
        const row = Math.max(0, Math.min(rows.length - 1, Math.round((py - 11) / 16)))
        return nearest(byRow[row], (key) => Math.abs(px - key.x) - key.units * 9).index
      },
    }
  }
  return {
    count: keys.length,
    initial: byRow[2][6].index,
    center: (canvas, index) => geometry(canvas).center(keys[index]),
    project: (canvas) => geometry(canvas).pick,
    pick: (canvas, x, y) => geometry(canvas).pick(x, y),
    describe(index) {
      const { row, col, units } = keys[index]
      return units === 6 ? '空格键' : '第' + (row + 1) + '行第' + (col + 1) + '列'
    },
    move(index, key) {
      if (key === 'Home') return 0
      if (key === 'End') return keys.length - 1
      if (key === 'ArrowLeft') return Math.max(0, index - 1)
      if (key === 'ArrowRight') return Math.min(keys.length - 1, index + 1)
      const { row, x } = keys[index]
      const adjacent = byRow[row + (key === 'ArrowUp' ? -1 : key === 'ArrowDown' ? 1 : 0)]
      return adjacent
        ? nearest(adjacent, (item) => Math.abs(item.x - x) - item.units * 9).index
        : index
    },
  }
}
