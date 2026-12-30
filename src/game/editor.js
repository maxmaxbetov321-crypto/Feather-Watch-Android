import { skills, GROUND_Y as Y } from './levels.js'
import { weight, density, World, STEP } from './physics.js'
import { paint, preview, portrait } from './renderer.js'
import {
  materials,
  LIMIT,
  countParts,
  pieces,
  materialOf,
  specials,
  forms,
  shape,
  bounds,
  blank,
  saveMap,
  validate,
  custom,
  zones,
  mirrorItem,
} from './maps.js'

const $ = (id) => document.getElementById(id)
const drawing = $('drawing'),
  ctx = drawing.getContext('2d'),
  root = $('editor')
const birds = Object.keys(skills)
const base = () =>
  map.type === 'single' ? map.items : map.items.filter((i) => i.x < 1230 === (zone === 'left'))
const swatches = {
  fir: '#a65a33',
  snowStone: '#b4c2de',
  snow: '#fff',
  thick: '#256ac0',
  reinforced: '#ffd9b0',
  builder: '#ffcb25',
  brute: '#5d983e',
  sapper: '#e34938',
  winterPig: '#ff9c68',
  winterMinion: '#ffc46d',
  winterKing: '#8afaff',
  winterGuard: '#6594cd',
  cryo: '#87fbea',
  ramp: '#4faeef',
  icicle: '#ccedff',
  snowball: '#edfaff',
  wood: '#eb9946',
  glass: '#6ae1ff',
  stone: '#a5b5cb',
  steel: '#344a62',
  ice: '#ddffff',
  rubber: '#ff729b',
  red: '#ff624f',
  yellow: '#ffce31',
  blue: '#60dcff',
  black: '#171836',
  heavy: '#ba1437',
  white: '#fff',
  green: '#89df4e',
  orange: '#ff9020',
  minion: '#d4fc76',
  pig: '#bfe957',
  guard: '#76aa81',
  king: '#ffe15e',
  boulder: '#979bab',
  tnt: '#fc4c37',
  barrel: '#ff8c42',
}
let audio
export function editorAudio(engine) {
  audio = engine
}
const note = (s) => ($('edNote').textContent = s)
const formNames = {
  long: 'Длинная ↔',
  longV: 'Длинная ↕',
  bar: 'Средняя ↔',
  midV: 'Средняя ↕',
  short: 'Планка ↔',
  shortV: 'Планка ↕',
  post: 'Стойка',
  wall: 'Колонна',
  small: 'Квадрат S',
  cube: 'Квадрат L',
  roof: 'Крыша',
  plate: 'Пластина',
  slopeL: 'Склон ◣',
  slopeR: 'Склон ◢',
  wheel: 'Колесо',
  arch: 'Арка · 3',
}
let map,
  id,
  zone,
  sim,
  back,
  play,
  history,
  drag,
  selected,
  erase,
  ghost,
  tool,
  transform,
  grid = true,
  elapsed = 0
const set = (id, fn) => ($(id).onclick = fn)
const help = 'Выбери деталь и нажми на поле или перетащи её. ПКМ удаляет, R поворачивает, Ctrl+Z отменяет.'
const current = () => (map.type === 'single' ? 'single' : zone)
function ok(fn) {
  try {
    return fn()
  } catch (e) {
    note(e.message)
    return null
  }
}
function button(where, text, action, key) {
  const b = document.createElement('button')
  if (birds.includes(key)) {
    const art = document.createElement('canvas')
    art.width = 200
    art.height = 134
    art.className = 'tinyBird'
    portrait(art, key)
    b.append(art)
  } else if (key) {
    const dot = document.createElement('span')
    dot.className = 'swatch'
    dot.style.background = swatches[key]
    b.append(dot)
  }
  b.append(text)
  $(where).append(b)
  b.onclick = action
  return b
}
function remember() {
  history.push({ map: structuredClone(map), zone })
  if (history.length > 80) history.shift()
}
function change(action) {
  if (sim || drag) return
  remember()
  action()
  selected = -1
  ghost = null
  refresh()
}
function replace(name, value) {
  $(name).textContent = value
}
function refresh() {
  $('theme').value = map.winter ? 'ice' : 'grass'
  root.classList.toggle('polar', map.winter)
  $('edName').value = map.name
  $('mirror').checked = map.mirror
  $('mirrorLabel').hidden = map.type !== 'duel'
  $('side').hidden = map.type !== 'duel' || map.mirror
  replace('side', zone === 'left' ? 'Справа →' : '← Слева')
  $('grid').classList.toggle('active', grid)
  replace('grid', grid ? 'Сетка 10' : 'Без сетки')
  $('erase').classList.toggle('active', erase)
  $('undo').disabled = !history.length
  for (const b of root.querySelectorAll('[data-piece]')) {
    const key = b.dataset.piece
    b.classList.toggle('active', !erase && (key === tool.k || key === tool.f))
  }
  const num = countParts(base())
  replace(
    'zone',
    (sim ? 'Тест' : map.type === 'single' ? 'Крепость' : zone === 'left' ? 'Синяя база' : 'Красная база') +
      ' · ' +
      num +
      ' / ' +
      LIMIT +
      (map.mirror ? ' × 2' : ''),
  )
  $('order').replaceChildren()
  replace('howMany', 'Очередь · ' + map.ammo.length + ' / 32')
  map.ammo.forEach((k, i) =>
    button('order', i + 1 + ' ' + skills[k][0], () => change(() => map.ammo.splice(i, 1)), k),
  )
  const pre = custom(map)
  const thumb = preview(pre)
  $('mini').replaceChildren(thumb)
}
function choose(key) {
  erase = false
  selected = -1
  ghost = null
  if (Object.hasOwn(specials, key)) tool = { k: key, f: 'unit', a: 0 }
  else if (Object.hasOwn(materials, key)) tool = { k: key, f: tool.f === 'unit' ? 'bar' : tool.f, a: 0 }
  else tool = { k: tool.f === 'unit' ? 'wood' : tool.k, f: key, a: 0 }
  refresh()
  note(
    (!Object.hasOwn(materials, tool.k) &&
    !['barrel', 'boulder', 'tnt', 'cryo', 'ramp', 'icicle', 'snowball'].includes(tool.k)
      ? ''
      : weight(materialOf(tool.k)) +
        ' · плотность ' +
        density[materialOf(tool.k)].toLocaleString('ru-RU', { maximumFractionDigits: 5 }) +
        ' · ') + help,
  )
}
for (const [where, entries] of [
  ['mats', materials],
  ['forms', formNames],
  ['units', specials],
]) {
  for (const [key, name] of Object.entries(entries)) {
    const b = button(where, name, () => {}, where === 'forms' ? null : key)
    if (
      Object.hasOwn(materials, key) ||
      ['barrel', 'boulder', 'tnt', 'cryo', 'ramp', 'icicle', 'snowball'].includes(key)
    )
      b.title = name + ' · ' + weight(materialOf(key))
    b.dataset.piece = key
    b.onpointerdown = (e) => {
      if (sim || (e.button !== 0 && e.pointerType !== 'touch')) return
      choose(key)
      if (e.pointerType === 'touch') return
      drag = { i: -1, piece: { ...tool }, dx: 0, dy: 0, external: true }
      b.setPointerCapture(e.pointerId)
    }
    b.onpointermove = (e) => {
      if (drag?.external) move(e)
    }
    b.onpointerup = (e) => {
      if (drag?.external) drop(e)
    }
    b.onpointercancel = cancel
    b.onclick = (e) => {
      if (!e.detail && !sim) choose(key)
    }
  }
}
birds.forEach((k) => {
  const b = button(
    'flock',
    skills[k][0],
    () => {
      if (map.ammo.length >= 32) return note('Очередь заполнена.')
      change(() => map.ammo.push(k))
    },
    k,
  )
  b.title = skills[k][1]
})
function fit() {
  const rect = drawing.getBoundingClientRect(),
    w = rect.width,
    h = rect.height,
    d = Math.min(devicePixelRatio, 2)
  if (!w || !h) return
  if (drawing.width !== Math.round(w * d) || drawing.height !== Math.round(h * d)) {
    drawing.width = Math.round(w * d)
    drawing.height = Math.round(h * d)
  }
  const [l, r] = zones[current()],
    z = Math.min((w - 38) / (r - l), (h - 72) / 610)
  transform = { w, h, d, z, ox: w / 2 - ((l + r) * z) / 2, oy: h - 34 - Y * z, l, r }
}
function loc(e) {
  fit()
  const { left, top } = drawing.getBoundingClientRect(),
    { z, ox, oy } = transform
  return { x: (e.clientX - left - ox) / z, y: (e.clientY - top - oy) / z }
}
function inField(e) {
  const p = loc(e),
    { l, r } = transform
  return p.x >= l - 2 && p.x <= r + 2 && p.y >= 38 && p.y <= Y + 8
}
function hit(p) {
  return map.items.findLastIndex((i) => {
    const a = shape(i),
      dx = p.x - a.x,
      dy = p.y - a.y
    const x = dx * Math.cos(a.angle) + dy * Math.sin(a.angle),
      y = dy * Math.cos(a.angle) - dx * Math.sin(a.angle)
    if (a.r) return Math.hypot(x, y) <= a.r + 1
    if (a.arch)
      return Math.abs(x) <= 70 && Math.abs(y) <= 60 && (y <= -40 || Math.abs(Math.abs(x) - 50) <= 10)
    if (a.k === 'icicle') return y >= -a.h / 3 && y <= (2 * a.h) / 3 - (2 * Math.abs(x) * a.h) / a.w
    if (a.slope) return a.slope * x >= -a.w / 3 && y <= a.h / 3 && y >= (a.slope * x * a.h) / a.w - a.h / 3
    if (a.triangle) return y <= a.h / 3 && y >= (-2 * a.h) / 3 + (Math.abs(x) * 2 * a.h) / a.w
    return Math.abs(x) <= a.w / 2 + 0.2 && Math.abs(y) <= a.h / 2 + 0.2
  })
}
function place(i, x, y) {
  const [l, t, r, b] = bounds(i),
    [lo, hi] = zones[current()]
  // Привязка идёт по нижней грани. Даже круги всегда опираются на пол.
  if (grid) {
    x = Math.round(x / 10) * 10
    y = Y - b - 10 * Math.round((Y - y - b) / 10)
  }
  const limit = (v, min, max) => Math.round(Math.min(max, Math.max(min, v)) * 1000) / 1000
  return { ...i, x: limit(x, lo - l, hi - r), y: limit(y, 40 - t, Y - b) }
}
function move(e) {
  if (sim || !transform) return
  if (!inField(e)) {
    ghost = null
    return
  }
  const p = loc(e)
  if (drag) ghost = place(drag.piece, p.x + drag.dx, p.y + drag.dy)
  else ghost = !erase && hit(p) < 0 ? place(tool, p.x, p.y) : null
}
function cancel() {
  drag = null
  ghost = null
}
function drop(e) {
  if (!drag) return
  const d = drag
  if (inField(e)) {
    move(e)
    if (d.i < 0 && countParts(base()) + countParts([ghost]) > LIMIT) note('Лимит объектов достигнут.')
    else {
      const index = d.i < 0 ? map.items.length : d.i
      if (d.i < 0 || Math.hypot(ghost.x - d.piece.x, ghost.y - d.piece.y) > 0.01) {
        remember()
        map.items[index] = ghost
      }
      selected = index
      note(
        'Выбрано · ' +
          (materials[ghost.k] || specials[ghost.k]) +
          (materials[ghost.k] ||
          ['barrel', 'boulder', 'tnt', 'cryo', 'ramp', 'icicle', 'snowball'].includes(ghost.k)
            ? ' · ' + weight(materialOf(ghost.k))
            : '') +
          ' · ' +
          ghost.a +
          '° · R для поворота',
      )
    }
  }
  cancel()
  refresh()
}
drawing.oncontextmenu = (e) => e.preventDefault()
drawing.onpointerdown = (e) => {
  if (sim || !inField(e)) return
  const p = loc(e),
    i = hit(p)
  if (e.button === 2 || erase) {
    if (i >= 0) change(() => map.items.splice(i, 1))
    return
  }
  if (e.button !== 0 && e.pointerType !== 'touch') return
  const item = map.items[i]
  drag = { i, piece: item || tool, dx: item ? item.x - p.x : 0, dy: item ? item.y - p.y : 0 }
  drawing.setPointerCapture(e.pointerId)
  move(e)
}
drawing.onpointermove = move
drawing.onpointerup = drop
drawing.onpointercancel = cancel
drawing.onpointerleave = () => {
  if (!drag) ghost = null
}
function rotate() {
  if (sim) return
  const i = drag?.piece || map.items[selected] || tool
  const rotation = (i.a + parseInt($('degrees').value)) % 360
  if (drag) {
    drag.piece = { ...i, a: rotation }
    if (ghost) ghost = place(drag.piece, ghost.x, ghost.y)
  } else if (selected >= 0) {
    remember()
    map.items[selected] = place({ ...i, a: rotation }, i.x, i.y)
  } else {
    tool.a = rotation
    ghost = null
  }
  refresh()
  note('Поворот · ' + rotation + '°')
}
function undo() {
  if (sim || drag || !history.length) return
  const last = history.pop()
  map = last.map
  zone = last.zone
  selected = -1
  ghost = null
  refresh()
  note('Действие отменено.')
}
set('rotate', rotate)
set('undo', undo)
set('grid', () => {
  grid = !grid
  refresh()
})
set('erase', () => {
  erase = !erase
  selected = -1
  ghost = null
  refresh()
})
set('clear', () => change(() => (map.items = [])))
set('side', () => {
  zone = zone === 'left' ? 'right' : 'left'
  selected = -1
  ghost = null
  refresh()
})
$('theme').onchange = () =>
  change(() => {
    map.winter = $('theme').value === 'ice'
  })
$('mirror').onchange = () => {
  if (sim) return
  change(() => {
    if (map.mirror) map.items.push(...map.items.map(mirrorItem))
    else map.items = map.items.filter((i) => i.x < 1230)
    zone = 'left'
    map.mirror = !map.mirror
  })
  note(
    map.mirror
      ? 'Правая база копирует левую. Ctrl+Z вернёт прежнюю раскладку.'
      : 'Базы независимы. Кнопка «Справа» переключает сторону.',
  )
}
$('edName').oninput = (e) => {
  map.name = e.target.value
}
function stop() {
  sim?.dispose()
  sim = null
  elapsed = 0
  root.classList.remove('testing')
  for (const el of root.querySelectorAll('button,input,select')) el.disabled = false
  replace('edTest', 'Тест физикой')
}
set('edTest', () => {
  if (sim) {
    stop()
    refresh()
    note(help)
    return
  }
  cancel()
  sim = new World(custom(map), (e) => audio?.play(e.k, 1, e.hit))
  root.classList.add('testing')
  for (const el of root.querySelectorAll('button,input,select'))
    el.disabled = !['edBack', 'edTest'].includes(el.id)
  replace('edTest', '↶ К правке')
  refresh()
  note('Гравитация включена. Возврат к правке восстановит исходное положение объектов.')
})
set('edSave', () =>
  ok(() => {
    id = saveMap(map, id)
    note('Сохранено в «Мои уровни» · ' + map.name)
  }),
)
set('edExport', () =>
  ok(() => {
    const json = JSON.stringify(validate(map), null, 2)
    navigator.clipboard?.writeText?.(json).catch(() => {})
    try {
      const el = document.createElement('a')
      el.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
      el.download = map.name.replace(/[^а-яёa-z0-9 _-]/gi, '_') + '.json'
      el.click()
      setTimeout(() => URL.revokeObjectURL(el.href), 15000)
    } catch {}
    note('JSON скопирован в буфер обмена и отправлен на сохранение.')
  }),
)
export function importFile(done, error) {
  const input = $('importFile')
  input.value = ''
  input.onchange = async () => {
    const file = input.files[0]
    if (!file) return
    try {
      if (file.size > 131072) throw Error('Файл превышает 128 КБ.')
      done(validate(JSON.parse(await file.text())))
    } catch (e) {
      error(e instanceof SyntaxError ? 'Ошибка формата JSON.' : e.message)
    }
  }
  input.click()
}
set('edImport', () => importFile((m) => openEditor(m, undefined, back, play), note))
set('edPlay', () =>
  ok(() => {
    const copy = validate(map)
    root.hidden = true
    play(copy, () => {
      root.hidden = false
      refresh()
    })
  }),
)
set('edBack', () => {
  if (sim) {
    stop()
    refresh()
    return
  }
  cancel()
  root.hidden = true
  back()
})
export function openEditor(m, uid, onBack, onPlay) {
  stop()
  cancel()
  map = structuredClone(m || blank())
  id = uid
  back = onBack
  play = onPlay
  zone = 'left'
  history = []
  tool = { k: 'wood', f: 'bar', a: 0 }
  selected = -1
  erase = false
  root.hidden = false
  $('tools').scrollTop = $('loadout').scrollTop = 0
  fit()
  refresh()
  note(help)
}
export function editorKey(e) {
  if (e.code === 'Escape') {
    if (drag) cancel()
    else $('edBack').click()
    return
  }
  if (e.target.tagName === 'INPUT' && e.target.type === 'text') return
  if (e.code === 'KeyR') rotate()
  if (e.ctrlKey && e.code === 'KeyZ') {
    e.preventDefault()
    undo()
  }
  if (e.code === 'Delete' && selected >= 0) change(() => map.items.splice(selected, 1))
}
export function drawEditor(dt) {
  fit()
  const { w, h, d, z, ox, oy, l, r } = transform
  ctx.setTransform(d, 0, 0, d, 0, 0)
  ctx.clearRect(0, 0, w, h)
  ctx.lineJoin = 'round'
  ctx.translate(ox, oy)
  ctx.scale(z, z)
  ctx.fillStyle = '#ffffff28'
  ctx.fillRect(l, 40, r - l, Y - 40)
  if (grid && !sim)
    for (const vertical of [true, false]) {
      for (let n = vertical ? l : 40; n <= (vertical ? r : Y); n += 10) {
        ctx.fillStyle = n % 50 ? '#20497719' : '#183d6b44'
        if (vertical) ctx.fillRect(n, 40, 1 / z, Y - 40)
        else ctx.fillRect(l, n, r - l, 1 / z)
      }
    }
  ctx.strokeStyle = '#f5fdff'
  ctx.lineWidth = 2 / z
  ctx.strokeRect(l, 40, r - l, Y - 40)
  ctx.fillStyle = map.winter ? '#2473a5' : '#214e45'
  ctx.fillRect(-2000, Y, 7000, 800)
  ctx.fillStyle = map.winter ? '#bffbff' : '#99d944'
  ctx.fillRect(-2000, Y, 7000, 7 / z)
  if (sim) {
    elapsed += dt
    while (elapsed >= STEP) {
      sim.step()
      elapsed -= STEP
    }
    paint(ctx, sim.list())
    return
  }
  const objects = map.items.map(shape)
  if (drag?.i >= 0 && ghost) objects.splice(drag.i, 1)
  paint(ctx, objects.flatMap(pieces))
  const item = ghost || map.items[selected]
  if (ghost) {
    ctx.globalAlpha = 0.72
    paint(ctx, pieces(shape(ghost)))
    ctx.globalAlpha = 1
  }
  if (item) {
    const [a, b, c, e] = bounds(item)
    ctx.strokeStyle = '#ffd544'
    ctx.lineWidth = 3 / z
    ctx.strokeRect(item.x + a - 2, item.y + b - 2, c - a + 4, e - b + 4)
  }
}
