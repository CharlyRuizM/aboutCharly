// Degradado animado tipo "mesh": ruido fbm con deformación de dominio, en WebGL.
// Se pausa fuera de pantalla o con la pestaña oculta; con movimiento reducido dibuja un solo cuadro.
const FRAG = `
precision mediump float;
uniform vec2 r; uniform float t;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int k = 0; k < 5; k++){ v += a * n(p); p = p * 2.02 + 17.0; a *= 0.5; } return v; }
void main(){
  vec2 uv = gl_FragCoord.xy / r; uv.x *= r.x / r.y;
  float s = t * 0.045;
  vec2 q = vec2(fbm(uv * 1.3 + s), fbm(uv * 1.3 + vec2(5.2, 1.3) - s));
  vec2 w = vec2(fbm(uv * 1.3 + 3.6 * q + vec2(1.7, 9.2) + s * 1.4), fbm(uv * 1.3 + 3.6 * q + vec2(8.3, 2.8) - s));
  float f = fbm(uv * 1.3 + 3.6 * w);
  vec3 deep = vec3(0.04, 0.045, 0.09), blue = vec3(0.23, 0.29, 1.0), pink = vec3(1.0, 0.31, 0.64), lilac = vec3(0.69, 0.55, 0.98), ice = vec3(0.56, 0.61, 1.0);
  vec3 c = mix(deep, blue, smoothstep(0.15, 0.85, f));
  c = mix(c, pink, smoothstep(0.35, 0.95, length(q)) * 0.85);
  c = mix(c, lilac, smoothstep(0.4, 1.0, w.x) * 0.55);
  c = mix(c, ice, smoothstep(0.62, 0.95, f * w.y) * 0.5);
  c *= 0.55 + 0.6 * smoothstep(-0.2, 1.1, uv.y + 0.3 * f);
  gl_FragColor = vec4(c, 1.0);
}`

export function gradient(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl', { antialias: false, premultipliedAlpha: false })
  if (!gl) return
  const sh = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); return s }
  const prog = gl.createProgram()!
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.0,1.0);}'))
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG))
  gl.linkProgram(prog)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return
  gl.useProgram(prog)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const loc = gl.getAttribLocation(prog, 'p')
  gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
  const uR = gl.getUniformLocation(prog, 'r'), uT = gl.getUniformLocation(prog, 't')

  const resize = () => {
    const dpr = Math.min(devicePixelRatio || 1, 1.5), w = canvas.clientWidth, h = canvas.clientHeight
    canvas.width = Math.round(w * dpr * 0.6); canvas.height = Math.round(h * dpr * 0.6) // resolución reducida: el degradado es suave
    gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform2f(uR, canvas.width, canvas.height)
  }
  const draw = (ms: number) => { gl.uniform1f(uT, ms / 1000); gl.drawArrays(gl.TRIANGLES, 0, 3) }
  resize(); addEventListener('resize', () => { resize(); if (still) draw(12000) })

  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  canvas.classList.add('is-on')
  if (still) return draw(12000)
  let raf = 0, visible = true
  const start = performance.now() - 12000
  const loop = (now: number) => { draw(now - start); raf = requestAnimationFrame(loop) }
  const sync = () => { cancelAnimationFrame(raf); if (visible && !document.hidden) raf = requestAnimationFrame(loop) }
  new IntersectionObserver(es => { visible = es[0].isIntersecting; sync() }).observe(canvas)
  document.addEventListener('visibilitychange', sync)
  sync()
}
