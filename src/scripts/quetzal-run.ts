// "Quetzal Run": juego de pixeles tipo dinosaurio de Chrome, versión CDMX.
// Quetzalcóatl salta baches, conos y topes, y se agacha ante tenis colgados y palomas.
// Espacio / ↑ salta, ↓ se agacha. En celular: toca para saltar, mantén el botón para agacharte.

type Sprite = string[]
const PAL: Record<string, string> = {
  G: '#2fbf71', D: '#167848', Y: '#f5c542', R: '#e6394a', T: '#26c6da', K: '#111111', W: '#ffffff',
  O: '#ff8c28', B: '#2a2a36', S: '#c9cbe0', P: '#8d8fa8', L: '#ffb15c',
  N: '#8b5a2b', M: '#c98a4b', F: '#ff4fa3', V: '#8f6bff',
}
const RUN_A: Sprite = [
  '...............TTRR.....', '..............TRRTT.....', '.............TRGGGG.....', '............RGGGGKGGG...',
  '............GGGGGGGGGY..', '...........DGGGGGGYYYY..', '...........GGGGG.YYY....', '..........GGGGD.........',
  '..........GGGD..........', '....DGGGGGGGGD..........', '..DGGYYYYYYGGD..........', '.DGGYDGDGDGYYG..........',
  'TGGDD.......GGG.........', 'RTG..........GGD........', '.R............GGY.......',
]
const RUN_B: Sprite = [
  '...............TTRR.....', '..............TRRTT.....', '.............TRGGGG.....', '............RGGGGKGGG...',
  '............GGGGGGGGGY..', '...........DGGGGGGYYYY..', '...........GGGGG.YYY....', '..........GGGGD.........',
  '...........GGGD.........', '.....DGGGGGGGGD.........', 'RT.DGGYYYYYYGGD.........', '.RTGGYDGDGDGYYG.........',
  '..TGDD.......GGG........', '.............GG.........', '.............YG.........',
]
const DUCK_A: Sprite = [
  '............................TT..', '.........................TRRRT..', '........................RGGGGGG.',
  '..DGGGGGDGGGGGDGGGGGDGGGGGGKGGGY', 'RTGGYYYYYYYYYYYYYYYYYYYGGGGGYYYY', '.RTDGDGDGDGDGDGDGDGDGDGDGGG.YY..',
  '..........................GG....',
]
const DUCK_B: Sprite = DUCK_A.map((r, i) => i === 4 ? '.TGGYYYYYYYYYYYYYYYYYYYGGGGGYYYY' : i === 5 ? 'RRTDGDGDGDGDGDGDGDGDGDGDGGG.YY..' : r)
const CONE: Sprite = ['....O....', '...OOO...', '...OWO...', '..OOOOO..', '..WWWWW..', '..OOOOO..', '.OOOOOOO.', '.WWWWWWW.', '.OOOOOOO.', 'BBBBBBBBB']
const SHOE: Sprite = ['WW......', 'WWW.....', 'WRRWWWW.', 'WWWWWWWW', 'SSSSSSSS']
const PIGEON_A: Sprite = ['....PP.......', '...PSSP......', 'KSSSSSSSSPP..', '.SSSSSSSSSSL.', '...PP........']
const PIGEON_B: Sprite = ['.............', '...........', 'KSSSSSSSSPP..', '.SSSSSSSSSSL.', '..PSSSP......', '...PSP.......']

// Perrito callejero (corre hacia ti) y piñata de estrella colgada
const DOG_A: Sprite = ['..MM............', '.MNNM...........', 'KNKNN...........', '.NNNNNNNNNNNNN.M', '..NNNNNNNNNNNNM.', '..NMMMMMMMMMNN..', '..NN......NN....', '.N..N....N..N...', 'N....N..N....N..']
const DOG_B: Sprite = [...DOG_A.slice(0, 6), '..NN......NN....', '...NN......NN...', '...N.N.....N.N..']
const PINATA: Sprite = [
  '.......O.......', '......OOO......', '......RRR......', '.T....YYY....F.', '.TT..YYYYY..FF.', '..TTYYYYYYYFF..',
  '...YYYYYYYYY...', '..GGYYYYYYYVV..', '.GG..YYYYY..VV.', '.G....RRR....V.', '......OOO......', '.......O.......',
]

const W = 640, H = 200, GROUND = 168, PX = 3
type Kind = 'bache' | 'cono' | 'tope' | 'tenis' | 'paloma' | 'perro' | 'pinata'
type Ob = { kind: Kind; x: number; y: number; w: number; h: number; frame: number }
const LOSE: Record<Kind, string> = {
  bache: 'Te comió un bache.', cono: 'Le diste al cono.', tope: 'El tope ganó.',
  tenis: 'Te enredaste en los tenis colgados.', paloma: 'Choque con paloma.',
  perro: 'El perrito callejero ganó la carrera.', pinata: 'Te pegó la piñata. ¡Dale, dale, dale!',
}

export function quetzalRun(root: HTMLElement) {
  const canvas = root.querySelector('canvas')!
  const ctx = canvas.getContext('2d')!
  canvas.width = W; canvas.height = H
  ctx.imageSmoothingEnabled = false
  const scoreEl = root.querySelector<HTMLElement>('[data-score]')
  const msgEl = root.querySelector<HTMLElement>('[data-msg]')

  let best = 0
  try { best = Number(localStorage.getItem('quetzal-best')) || 0 } catch { /* sin almacenamiento */ }
  let state: 'idle' | 'run' | 'over' = 'idle'
  let y = 0, vy = 0, duck = false, t = 0, speed = 5, score = 0, spawn = 60, last = 0, raf = 0
  let obs: Ob[] = []
  let farX = 0, nearX = 0

  const draw = (sp: Sprite, x: number, yTop: number, s = PX) => {
    sp.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const c = PAL[row[i]]; if (c) { ctx.fillStyle = c; ctx.fillRect(Math.round(x + i * s), Math.round(yTop + j * s), s, s) } } })
  }
  const spW = (sp: Sprite) => Math.max(...sp.map(r => r.length)) * PX
  const spH = (sp: Sprite) => sp.length * PX

  // Fondo: volcanes, Torre Latinoamericana y el Ángel, en dos capas con paralaje
  const sky = () => {
    ctx.fillStyle = '#3a2f7a'
    for (let k = -1; k < 3; k++) {
      const o = k * 420 - (farX % 420)
      ctx.beginPath(); ctx.moveTo(o + 20, 130); ctx.lineTo(o + 95, 78); ctx.lineTo(o + 115, 82); ctx.lineTo(o + 190, 130); ctx.fill()
      ctx.beginPath(); ctx.moveTo(o + 170, 130); ctx.lineTo(o + 230, 96); ctx.lineTo(o + 300, 92); ctx.lineTo(o + 360, 130); ctx.fill()
      ctx.fillStyle = '#d9dcff'; ctx.fillRect(o + 92, 78, 22, 4); ctx.fillRect(o + 232, 94, 62, 3); ctx.fillStyle = '#3a2f7a'
    }
    for (let k = -1; k < 3; k++) {
      const o = k * 360 - (nearX % 360)
      ctx.fillStyle = '#4b3f9e'
      ctx.fillRect(o + 40, 104, 14, 64); ctx.fillRect(o + 42, 96, 10, 8); ctx.fillRect(o + 46, 84, 2, 12) // Torre Latino
      ctx.fillRect(o + 60, 128, 26, 40); ctx.fillRect(o + 92, 136, 30, 32); ctx.fillRect(o + 250, 132, 40, 36)
      ctx.fillRect(o + 190, 112, 6, 56); ctx.fillRect(o + 186, 162, 14, 6) // Ángel: columna
      ctx.fillStyle = '#f5c542'; ctx.fillRect(o + 190, 104, 6, 8); ctx.fillRect(o + 186, 106, 14, 2) // Ángel: figura dorada
      ctx.fillStyle = '#6b5fd0'
      for (let wy = 110; wy < 160; wy += 8) ctx.fillRect(o + 44, wy, 2, 3), ctx.fillRect(o + 49, wy, 2, 3)
    }
  }

  const ground = () => {
    ctx.fillStyle = '#20203a'; ctx.fillRect(0, GROUND, W, H - GROUND)
    ctx.fillStyle = '#e8e9ff'; ctx.fillRect(0, GROUND, W, 2)
    ctx.fillStyle = '#f5c542'
    for (let x = -((t * speed) % 48); x < W; x += 48) ctx.fillRect(x, GROUND + 14, 22, 2) // raya del carril
  }

  const drawOb = (o: Ob) => {
    if (o.kind === 'bache') {
      ctx.fillStyle = '#05050c'; ctx.fillRect(o.x, GROUND, o.w, 6); ctx.fillRect(o.x + 4, GROUND + 6, o.w - 8, 4)
      ctx.fillStyle = '#8d8fa8'; ctx.fillRect(o.x - 4, GROUND - 2, 4, 2); ctx.fillRect(o.x + o.w, GROUND - 2, 4, 2); ctx.fillRect(o.x + o.w / 2, GROUND - 4, 2, 2)
    } else if (o.kind === 'cono') draw(CONE, o.x, GROUND - spH(CONE))
    else if (o.kind === 'tope') {
      for (let i = 0; i < o.w; i += 8) { ctx.fillStyle = (i / 8) % 2 ? '#111' : '#f5c542'; ctx.fillRect(o.x + i, GROUND - 10, 8, 10) }
    } else if (o.kind === 'tenis') {
      ctx.fillStyle = '#0b0b10'; ctx.fillRect(0, o.y - 46, W, 2) // cable de luz
      ctx.fillStyle = '#e8e9ff'; ctx.fillRect(o.x + 8, o.y - 44, 2, 30); ctx.fillRect(o.x + 32, o.y - 44, 2, 24)
      draw(SHOE, o.x, o.y - 15); draw(SHOE, o.x + 24, o.y - 21)
    } else if (o.kind === 'perro') draw(o.frame ? DOG_B : DOG_A, o.x, GROUND - spH(DOG_A))
    else if (o.kind === 'pinata') {
      const sway = Math.round(Math.sin(t / 10) * 4)
      ctx.fillStyle = '#0b0b10'; ctx.fillRect(0, 18, W, 2) // lazo de lado a lado
      ctx.fillStyle = '#e8e9ff'; ctx.fillRect(o.x + 21 + sway / 2, 20, 2, o.y - 20)
      draw(PINATA, o.x + sway, o.y)
    } else draw(o.frame ? PIGEON_B : PIGEON_A, o.x, o.y)
  }

  const player = () => (duck && y === 0) ? (Math.floor(t / 6) % 2 ? DUCK_A : DUCK_B) : (y > 0 ? RUN_A : (Math.floor(t / 6) % 2 ? RUN_A : RUN_B))
  const PX0 = 50

  const add = () => {
    const r = Math.random(), late = score > 250, g = Math.random()
    let o: Ob
    if (late && r < 0.12) o = { kind: 'tenis', x: W, y: GROUND - 30, w: 48, h: 18, frame: 0 }
    else if (late && r < 0.24) o = { kind: 'paloma', x: W, y: GROUND - (Math.random() < 0.6 ? 44 : 84), w: 39, h: 18, frame: 0 }
    else if (late && r < 0.36) o = { kind: 'pinata', x: W, y: GROUND - 36 - spH(PINATA), w: 45, h: spH(PINATA), frame: 0 }
    else if (g < 0.32) o = { kind: 'bache', x: W, y: GROUND, w: 30 + Math.floor(Math.random() * 22), h: 6, frame: 0 }
    else if (g < 0.56) o = { kind: 'cono', x: W, y: GROUND - 30, w: 27, h: 30, frame: 0 }
    else if (g < 0.76 || score < 80) o = { kind: 'tope', x: W, y: GROUND - 10, w: 40, h: 10, frame: 0 }
    else o = { kind: 'perro', x: W, y: GROUND - spH(DOG_A), w: spW(DOG_A), h: spH(DOG_A), frame: 0 }
    obs.push(o)
    spawn = Math.max(38, 90 - speed * 4) + Math.floor(Math.random() * 50)
  }

  const hits = (o: Ob) => {
    const sp = player(), pw = spW(sp), ph = spH(sp)
    const px = PX0 + 6, py = GROUND - ph - y + 4, pw2 = pw - 12, ph2 = ph - 6
    let ox = o.x + 3, oy = o.y, ow = o.w - 6, oh = o.h
    // Bache: si estás en el piso y el cuerpo pasa sobre el hoyo, caes
    if (o.kind === 'bache') return y === 0 && px + 14 < o.x + o.w - 8 && px + pw2 - 14 > o.x + 8
    if (o.kind === 'tenis') { oy = o.y - 21; oh = 21 }
    return px < ox + ow && px + pw2 > ox && py < oy + oh && py + ph2 > oy
  }

  const frame = (now: number) => {
    const dt = Math.min(2.5, (now - last) / (1000 / 60) || 1); last = now
    if (state === 'run') {
      t += dt; speed = Math.min(13, 5 + t / 600); score += speed * dt * 0.05
      farX += speed * 0.15 * dt; nearX += speed * 0.4 * dt
      vy -= (duck ? 1.4 : 0.62) * dt; y = Math.max(0, y + vy * dt); if (y === 0) vy = 0
      if ((spawn -= dt) <= 0) add()
      obs.forEach(o => {
        o.x -= (o.kind === 'paloma' ? speed + 1.5 : o.kind === 'perro' ? speed + 1 : speed) * dt
        if ((o.kind === 'paloma' || o.kind === 'perro') && Math.floor(t / (o.kind === 'perro' ? 5 : 8)) % 2 !== o.frame) o.frame ^= 1
      })
      obs = obs.filter(o => o.x + o.w > -60)
      const hit = obs.find(hits)
      if (hit) end(hit.kind)
    }
    ctx.clearRect(0, 0, W, H); sky(); ground(); obs.forEach(drawOb)
    const sp = player(); draw(sp, PX0, GROUND - spH(sp) - y)
    if (scoreEl) scoreEl.textContent = `${String(Math.floor(score)).padStart(5, '0')}  ·  récord ${String(Math.floor(best)).padStart(5, '0')}`
    if (state === 'run') raf = requestAnimationFrame(frame)
  }

  const start = () => {
    obs = []; t = 0; y = 0; vy = 0; score = 0; speed = 5; spawn = 50; state = 'run'
    root.classList.add('is-playing'); root.classList.remove('is-over'); if (msgEl) msgEl.textContent = ''
    cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(frame)
  }
  const end = (k: Kind) => {
    state = 'over'; root.classList.remove('is-playing'); root.classList.add('is-over')
    if (score > best) { best = score; try { localStorage.setItem('quetzal-best', String(Math.floor(best))) } catch { /* sin almacenamiento */ } }
    if (msgEl) msgEl.textContent = `${LOSE[k]} Toca o presiona espacio para volver a correr.`
  }
  const jump = () => { if (state !== 'run') return start(); if (y === 0 && !duck) vy = 11 }
  const setDuck = (v: boolean) => { duck = v && state === 'run' }

  // Teclado: solo cuando el juego está en pantalla, para no secuestrar el scroll de la página
  let inView = false
  new IntersectionObserver(es => { inView = es[0].isIntersecting }, { threshold: 0.5 }).observe(root)
  addEventListener('keydown', e => {
    if (!inView || e.metaKey || e.ctrlKey || e.altKey) return
    if ([' ', 'ArrowUp', 'w', 'W'].includes(e.key)) { e.preventDefault(); if (!e.repeat) jump() }
    else if (['ArrowDown', 's', 'S'].includes(e.key)) { e.preventDefault(); setDuck(true) }
  })
  addEventListener('keyup', e => { if (['ArrowDown', 's', 'S'].includes(e.key)) setDuck(false) })
  canvas.addEventListener('pointerdown', e => { e.preventDefault(); jump() })
  const duckBtn = root.querySelector<HTMLButtonElement>('[data-duck]')
  const jumpBtn = root.querySelector<HTMLButtonElement>('[data-jump]')
  jumpBtn?.addEventListener('pointerdown', e => { e.preventDefault(); jump() })
  duckBtn?.addEventListener('pointerdown', e => { e.preventDefault(); if (state !== 'run') return start(); setDuck(true) })
  ;['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => duckBtn?.addEventListener(ev, () => setDuck(false)))
  document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'run') { cancelAnimationFrame(raf); state = 'over'; root.classList.remove('is-playing'); if (msgEl) msgEl.textContent = 'Pausa. Toca o presiona espacio para seguir.' } })

  frame(performance.now()) // primer cuadro: escena quieta
}
