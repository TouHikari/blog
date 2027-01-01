import { watch, type Ref } from 'vue'
import { labWorks, type LabWork } from './labWorks'

type WorkId = LabWork['id']
interface Keys {
  count: number
  initial: number
  describe(index: number): string
  move(index: number, key: string): number
  project(canvas: HTMLCanvasElement): (x: number, y: number) => number
}
interface Detail {
  index: number
  strokes: number
  down: boolean
}
interface Painter {
  keys: Keys | null
  draw(time: number, value: number, power: number, x: number, y: number, pulse: number, detail: Detail): void
  dispose(): void
}
export type LabPainterFactory = (work: HTMLElement, id: WorkId, invalidate: () => void) => Painter
const painters = import.meta.glob<LabPainterFactory>('../art/lab/*/index.js', { import: 'mountPainter' })
const initial: Record<WorkId, number> = { light: 0, M4: .39, S3: .595, S4: 0, X1: .42 }
const clamp = (n: number) => Math.min(1, Math.max(0, n))
interface Drag {
  id: number
  x: number
  y: number
  u: number
  v: number
  start: number
  active: boolean
  origin: number
  distance: number
  axis?: 'x' | 'y'
}
interface Travel {
  start: number
  to: number
  duration: number
  elapsed: number
  roaming: boolean
}

export function mountLab(work: HTMLElement, reduced: Readonly<Ref<boolean>>) {
  const config = labWorks.find(entry => entry.id === work.dataset.id)
  const load = config && painters['../art/lab/' + config.kind + '/index.js']
  const surface = work.querySelector<HTMLElement>('.surface')
  if (!config || !surface || !load) return () => {}
  const node = surface
  const requestPainter = load
  const { title, alt } = config
  const id = config.id
  const light = config.kind === 'light'
  const target = id === 'M4' ? .66 : id === 'S3' ? .72 : undefined
  const canvas = node.querySelector<HTMLCanvasElement>('.instrument')
  const tour = work.querySelector<HTMLButtonElement>('.tour')
  const status = node.querySelector<HTMLElement>('.instrument-status')
  const readout = work.querySelector<HTMLElement>('.readout')
  const off = new AbortController()
  const options = { signal: off.signal }
  let factory: LabPainterFactory | undefined, renderer: Painter | undefined, loading = false
  let visible = false, paused = true, hover = false, focus = false
  let dirty = false, frame = 0, indicator = 0, clock = 0, previous = 0, hit = -Infinity
  let p = initial[id], x = .5, y = .5, direction = 1, index = 0, strokes = 0
  let drag: Drag | undefined, key: string | undefined, travel: Travel | undefined

  function invalidate() {
    dirty = true
    if (!paused && !frame && !off.signal.aborted) frame = requestAnimationFrame(draw)
  }

  function updateLabel() {
    if (!tour) return
    const playing = !!travel?.roaming
    const label = reduced.value ? '切换' : playing ? '暂停' : '漫游'
    tour.setAttribute('aria-pressed', String(playing))
    tour.title = reduced.value ? '切换光影场景' : playing ? '暂停漫游' : '自动漫游'
    tour.setAttribute('aria-label', tour.title)
    tour.querySelector('span')!.textContent = label
  }

  function stop() {
    travel = undefined
    updateLabel()
  }

  function go(to: number, roaming = false) {
    direction = to === 1 ? 1 : -1
    if (reduced.value || to === p) {
      p = to
      stop()
    } else {
      travel = { start: p, to, roaming, elapsed: 0, duration: roaming ? 10000 * Math.abs(to - p) : 580 }
      updateLabel()
    }
    invalidate()
  }

  function setValue(value: number) {
    p = target !== undefined && Math.abs(value - target) <= .022 ? target : clamp(value)
    invalidate()
  }

  function strike(next: number) {
    index = next
    hit = performance.now()
    work.dataset.strokes = String(++strokes)
    invalidate()
  }

  function sync() {
    const keys = renderer?.keys
    const number = keys ? index + 1 : Math.round(100 * p)
    if (node.getAttribute('aria-valuenow') === String(number)) return
    const label = keys ? keys.describe(index)
      : id === 'M4' ? (p === target ? '已合焦' : '离焦')
      : id === 'S3' ? (p === target ? '已锁定' : '调谐中')
      : id === 'X1' ? (p < 1 / 3 ? '外圈' : p < 2 / 3 ? '中圈' : '内圈') : ''
    node.setAttribute('aria-valuenow', String(number))
    node.setAttribute('aria-valuetext', keys ? label : [number + '%', label].filter(Boolean).join(' · '))
    if (status) status.textContent = label
    if (!keys) work.style.setProperty('--pos', number + '%')
    if (readout && light) readout.textContent = String(number)
  }

  function activate() {
    if (light) go(p < .5 ? 1 : 0)
    else if (renderer?.keys) strike(index)
    else if (target !== undefined) setValue(p === target ? target - .26 : target)
    else setValue(p >= .995 ? 0 : p + .2)
  }

  function pressed() {
    return !!drag?.active || !!key && (!renderer?.keys || key === ' ' || key === 'Enter')
  }

  function update(show = false) {
    work.classList.toggle('active', pressed())
    if (show && !light) {
      clearTimeout(indicator)
      work.classList.add('adjusting')
      indicator = window.setTimeout(() => work.classList.remove('adjusting'), 1800)
    }
    invalidate()
  }

  function draw(now: number) {
    frame = 0
    if (paused || !factory || off.signal.aborted || !node.clientWidth || !node.clientHeight) return
    const dt = previous ? now - previous : 0
    const down = pressed()
    const engaged = down || hover || focus
    if (!dirty && dt < (engaged || travel ? 32 : 80)) {
      frame = requestAnimationFrame(draw)
      return
    }
    dirty = false
    previous = now
    const motion = !reduced.value
    if (motion && (light || engaged)) clock += Math.min(dt, 100) / 1000
    if (travel) {
      travel.elapsed += dt
      const u = clamp(travel.elapsed / travel.duration)
      const mix = travel.roaming ? u : u * u * (3 - 2 * u)
      p = u === 1 ? travel.to : travel.start + (travel.to - travel.start) * mix
      if (u === 1) stop()
    }
    const pulse = motion ? clamp(1 - (now - hit) / 420) : Number(down)
    const first = !renderer
    try {
      if (!renderer) {
        renderer = factory(work, id, invalidate)
        if (renderer.keys) {
          index = renderer.keys.initial
          work.dataset.strokes = '0'
        }
      }
      renderer.draw(clock, p, Number(engaged), x, y, pulse, { index, strokes, down })
      if (first) {
        node.setAttribute('role', 'slider')
        node.setAttribute('aria-label', title)
        node.setAttribute('aria-describedby', 'tip-' + id)
        node.setAttribute('aria-valuemin', renderer.keys ? '1' : '0')
        node.setAttribute('aria-valuemax', String(renderer.keys?.count ?? 100))
        node.tabIndex = 0
        work.classList.add('painted')
        updateLabel()
      }
      sync()
    } catch (error) {
      fail(error)
      return
    }
    if (motion && (light || engaged || pulse)) {
      if (!frame) frame = requestAnimationFrame(draw)
    } else previous = 0
  }

  function point(event: PointerEvent) {
    const box = node.getBoundingClientRect()
    x = clamp((event.clientX - box.left) / box.width)
    y = clamp((event.clientY - box.top) / box.height)
    return box
  }

  function move(event: PointerEvent) {
    if (!renderer || paused) return
    if (!drag) {
      if (hover && event.pointerType === 'mouse' && !renderer.keys && !reduced.value) {
        point(event)
        invalidate()
      }
      return
    }
    if (drag.id !== event.pointerId) return
    const dx = event.clientX - drag.x
    const dy = event.clientY - drag.y
    if (!drag.axis && Math.max(Math.abs(dx), Math.abs(dy)) >= 6) {
      drag.axis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y'
      if (drag.axis === 'x') {
        stop()
        drag.origin = p
      }
    }
    if (drag.axis !== 'x') return
    const box = point(event)
    const pick = canvas && renderer.keys?.project(canvas)
    if (!drag.active) {
      drag.active = true
      hit = performance.now()
      if (pick) strike(pick(drag.u, drag.v))
      update()
    }
    if (pick) {
      // 稀疏的指针事件也要计入扫过的每一枚键帽。
      const du = x - drag.u, dv = y - drag.v
      const steps = Math.ceil(Math.hypot(du, dv) * 48)
      for (let i = 1; i <= steps; i++) {
        const next = pick(drag.u + du * i / steps, drag.v + dv * i / steps)
        if (index !== next) strike(next)
      }
      drag.u = x
      drag.v = y
    } else {
      if (dx !== drag.distance) direction = Math.sign(dx - drag.distance)
      drag.distance = dx
      setValue(drag.origin + dx / (box.width * .75))
    }
  }

  function release(event: PointerEvent) {
    if (!drag || drag.id !== event.pointerId) return
    if (event.type === 'pointerup') {
      move(event)
      const dx = event.clientX - drag.x
      if (!drag.axis) {
        if (light) activate()
        else if (renderer?.keys && canvas) {
          if (!drag.active) strike(renderer.keys.project(canvas)(drag.u, drag.v))
        } else {
          point(event)
          hit = performance.now()
          setValue(x)
        }
      } else if (light && drag.axis === 'x' && Math.abs(dx) >= 24 &&
        event.timeStamp - drag.start < 280 && Math.sign(dx) === direction) go(dx > 0 ? 1 : 0)
    }
    const show = event.type === 'pointerup' && drag.axis !== 'y'
    drag = undefined
    if (!hover) x = y = .5
    update(show)
  }

  node.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse' && renderer) {
      hover = true
      point(event)
      invalidate()
    }
  }, options)
  node.addEventListener('pointerleave', () => {
    hover = false
    if (!drag) x = y = .5
    invalidate()
  }, options)
  node.addEventListener('pointerdown', event => {
    if (!renderer || paused || !event.isPrimary || event.button !== 0 || drag) return
    node.setPointerCapture(event.pointerId)
    point(event)
    const active = event.pointerType !== 'touch'
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, u: x, v: y, start: event.timeStamp, active, distance: 0, origin: p }
    if (active) {
      hit = performance.now()
      if (renderer.keys && canvas) strike(renderer.keys.project(canvas)(x, y))
      update()
    }
  }, options)
  node.addEventListener('pointermove', move, options)
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) node.addEventListener(type, release, options)
  node.addEventListener('focus', () => {
    focus = node.matches(':focus-visible')
    invalidate()
  }, options)
  node.addEventListener('blur', () => {
    key = undefined
    focus = false
    update()
  }, options)
  node.addEventListener('keydown', event => {
    if (!renderer || paused || event.isComposing || event.altKey || event.ctrlKey || event.metaKey || drag) return
    const values: Record<string, number> = { ArrowLeft: p - .05, ArrowRight: p + .05, ArrowDown: p - .05, ArrowUp: p + .05, Home: 0, End: 1 }
    const next = values[event.key]
    const toggle = event.key === 'Enter' || event.key === ' '
    if (!toggle && next === undefined) return
    event.preventDefault()
    if (toggle && event.repeat) return
    stop()
    focus = true
    key = event.key
    if (!renderer.keys) hit = performance.now()
    if (toggle) activate()
    else if (renderer.keys) {
      index = renderer.keys.move(index, event.key)
      hit = -Infinity
    } else if (next !== undefined) {
      direction = next > p ? 1 : -1
      const crosses = target !== undefined && key.startsWith('Arrow') && (p - target) * (next - target) < 0
      setValue(crosses ? target : next)
    }
    update(true)
  }, options)
  node.addEventListener('keyup', event => {
    if (event.key === key) {
      key = undefined
      update()
    }
  }, options)
  tour?.addEventListener('click', () => {
    if (travel?.roaming) stop()
    else go(p === 1 ? 0 : p === 0 || direction > 0 ? 1 : 0, true)
  }, options)

  function pause() {
    paused = true
    cancelAnimationFrame(frame)
    frame = previous = 0
    if (drag && node.hasPointerCapture(drag.id)) node.releasePointerCapture(drag.id)
    drag = key = undefined
    hover = focus = false
    hit = -Infinity
    x = y = .5
    work.classList.remove('active')
  }

  function refresh() {
    if (off.signal.aborted) return
    if (!visible || document.hidden || document.querySelector('dialog[open]')) return pause()
    paused = false
    if (factory) invalidate()
    else if (!loading) {
      loading = true
      requestPainter().then(create => {
        if (off.signal.aborted) return
        factory = create
        invalidate()
      }).catch(fail)
    }
  }

  const resize = new ResizeObserver(invalidate)
  const intersection = new IntersectionObserver(entries => {
    visible = entries.at(-1)?.isIntersecting ?? false
    refresh()
  })
  const modal = new MutationObserver(refresh)
  const unwatch = watch(reduced, () => {
    if (reduced.value) stop()
    else updateLabel()
    hit = -Infinity
    previous = 0
    invalidate()
  })
  resize.observe(node)
  intersection.observe(node)
  modal.observe(document.body, { attributes: true, subtree: true, attributeFilter: ['open'] })
  document.addEventListener('visibilitychange', refresh, options)
  window.addEventListener('pagehide', pause, options)
  window.addEventListener('pageshow', refresh, options)

  function dispose() {
    if (off.signal.aborted) return
    off.abort()
    unwatch()
    pause()
    clearTimeout(indicator)
    intersection.disconnect()
    resize.disconnect()
    modal.disconnect()
    renderer?.dispose()
    renderer = undefined
  }
  function fail(error: unknown) {
    if (off.signal.aborted) return
    dispose()
    work.classList.remove('painted', 'adjusting')
    node.setAttribute('role', 'img')
    node.setAttribute('aria-disabled', 'true')
    node.setAttribute('aria-label', title + '，' + alt)
    node.tabIndex = -1
    for (const attr of ['aria-valuemin', 'aria-valuemax', 'aria-valuenow', 'aria-valuetext', 'aria-describedby']) node.removeAttribute(attr)
    if (status) status.textContent = '静态预览'
    if (tour) tour.disabled = true
    if (!(error instanceof Error && error.message === 'Canvas 2D unavailable')) console.warn('实验室画面降级', id, error)
  }
  return dispose
}
