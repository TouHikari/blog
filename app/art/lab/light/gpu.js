function resources(gl) {
  const owned = []
  function create(kind) {
    const handle = gl['create' + kind]()
    if (!handle) throw new Error('Cannot allocate WebGL ' + kind)
    owned.push([kind, handle])
    return handle
  }
  function link(vertex, fragment, names) {
    const program = create('Program')
    for (const [type, source] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ]) {
      const shader = gl.createShader(type)
      if (!shader) throw new Error('Cannot allocate WebGL shader')
      try {
        gl.shaderSource(shader, source)
        gl.compileShader(shader)
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader))
        gl.attachShader(program, shader)
      } finally {
        gl.deleteShader(shader)
      }
    }
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program))
    return { program, u: Object.fromEntries(names.map(name => [name, gl.getUniformLocation(program, name)])) }
  }
  function release() {
    if (gl.isContextLost()) return
    gl.useProgram(null)
    for (const [kind, handle] of owned.reverse()) gl['delete' + kind](handle)
    owned.length = 0
  }
  return { create, link, release }
}

export function createLayer(canvas, alpha, setup, invalidate) {
  let gl, allocations, render
  function disable(error) {
    render = null
    canvas.style.opacity = '0'
    allocations?.release()
    allocations = null
    if (!gl?.isContextLost()) console.warn(error)
  }
  function initialize() {
    try {
      gl = canvas.getContext('webgl2', {
        alpha,
        premultipliedAlpha: !alpha,
        antialias: false,
        depth: false,
        preserveDrawingBuffer: false,
      })
      if (!gl) return
      allocations = resources(gl)
      render = setup(gl, allocations)
    } catch (error) {
      disable(error)
    }
  }
  function lost(event) {
    event.preventDefault()
    render = null
    allocations = null
    canvas.style.opacity = '0'
    invalidate()
  }
  function restored() {
    initialize()
    invalidate()
  }
  canvas.addEventListener('webglcontextlost', lost)
  canvas.addEventListener('webglcontextrestored', restored)
  initialize()
  return {
    draw(...args) {
      if (!render) return false
      try {
        render(...args)
        return true
      } catch (error) {
        disable(error)
        return false
      }
    },
    dispose() {
      canvas.removeEventListener('webglcontextlost', lost)
      canvas.removeEventListener('webglcontextrestored', restored)
      render = null
      allocations?.release()
      allocations = null
      if (gl && !gl.isContextLost()) gl.getExtension('WEBGL_lose_context')?.loseContext()
      gl = null
    },
  }
}
