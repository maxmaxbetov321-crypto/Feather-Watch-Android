import { skills, birds, GROUND_Y } from './levels.js'
export const LIMIT = 250
export const materials = {
  fir: 'Тёмная ель',
  snowStone: 'Снежный камень',
  thick: 'Толстый лёд',
  snow: 'Сугроб',
  reinforced: 'Арм. иней',
  wood: 'Дерево',
  glass: 'Стекло',
  stone: 'Камень',
  ice: 'Хрупкий лёд',
  steel: 'Сталь',
  rubber: 'Резина',
}
export const specials = {
  builder: 'Строитель',
  brute: 'Громила',
  sapper: 'Подрывник',
  winterMinion: 'Зимний миньон',
  winterPig: 'Дровосек',
  winterGuard: 'Страж',
  winterKing: 'Ледяной король',
  cryo: 'Крио-TNT',
  snowball: 'Ледяной валун',
  ramp: 'Трамплин',
  icicle: 'Сосулька',
  minion: 'Миньон',
  pig: 'Средняя',
  guard: 'Капрал',
  king: 'Король',
  tnt: 'TNT',
  barrel: 'Бочка',
  boulder: 'Валун',
}
export const forms = {
  short: [80, 20],
  shortV: [20, 80],
  midV: [20, 140],
  longV: [20, 240],
  small: [30, 30],
  wall: [60, 180],
  slopeL: [120, 60],
  slopeR: [120, 60],
  wheel: [60, 60],
  plate: [160, 10],
  arch: [140, 120],
  bar: [140, 20],
  post: [20, 100],
  cube: [60, 60],
  roof: [140, 60],
  long: [240, 20],
}
const parts = {
  builder: { r: 20 },
  brute: { r: 28 },
  sapper: { r: 20 },
  cryo: { w: 48, h: 56 },
  snowball: { r: 38 },
  ramp: { w: 106, h: 32 },
  icicle: { w: 24, h: 60, hanging: true },
  minion: { r: 16 },
  pig: { r: 20 },
  guard: { r: 23 },
  king: { r: 28 },
  boulder: { r: 34 },
  tnt: { w: 48, h: 48 },
  barrel: { w: 40, h: 60 },
}
const winterKeys = {
  winterPig: 'pig',
  winterGuard: 'guard',
  winterMinion: 'minion',
  winterKing: 'king',
  snowStone: 'stone',
}
export const materialOf = (k) => (Object.hasOwn(winterKeys, k) ? winterKeys[k] : k)
export function countParts(items) {
  return items.reduce((n, i) => n + (i.f === 'arch' ? 3 : 1), 0)
}
// Арка остаётся одной деталью при редактировании и распадается на три независимых тела в мире.
export function pieces(a) {
  if (!a.arch) return [a]
  const { k, x, y, angle, winter } = a,
    c = Math.cos(angle),
    s = Math.sin(angle)
  return [
    [0, -50, 140, 20],
    [-50, 10, 20, 100],
    [50, 10, 20, 100],
  ].map(([u, v, w, h]) => ({ k, x: x + c * u - s * v, y: y + s * u + c * v, w, h, angle, winter }))
}
export const zones = { single: [510, 1630], left: [30, 520], right: [1940, 2430] }
export function blank(type = 'single') {
  return {
    v: 2,
    type,
    winter: false,
    name: type === 'single' ? 'Новая крепость' : 'Новая арена',
    mirror: type === 'duel',
    ammo: [...birds],
    items: [],
  }
}
export function shape({ k, f, x, y, a = 0 }) {
  const angle = (a * Math.PI) / 180
  const winter = k !== materialOf(k)
  k = materialOf(k)
  if (Object.hasOwn(parts, k))
    return {
      k,
      x,
      y,
      angle,
      ...parts[k],
      winter,
      ...(['minion', 'pig', 'guard', 'king', 'builder', 'brute', 'sapper'].includes(k)
        ? { team: x < 530 ? 0 : 1 }
        : {}),
    }
  if (!Object.hasOwn(materials, k) || !Object.hasOwn(forms, f)) throw Error('Неизвестная деталь')
  const [w, h] = forms[f]
  if (f === 'wheel') return { k, x, y, r: w / 2, angle, winter }
  return {
    k,
    x,
    y,
    w,
    h,
    angle,
    winter,
    ...(f === 'arch' ? { arch: true } : {}),
    ...(f === 'slopeL' || f === 'slopeR' ? { slope: f === 'slopeL' ? 1 : -1 } : {}),
    ...(f === 'roof' ? { triangle: true } : {}),
  }
}
export function bounds(item) {
  const { w, h, r, triangle, angle, slope, k } = shape(item)
  if (r) return [-r, -r, r, r]
  const points =
    k === 'icicle'
      ? [
          [-w / 2, -h / 3],
          [w / 2, -h / 3],
          [0, (2 * h) / 3],
        ]
      : slope
        ? [
            [(-slope * w) / 3, h / 3],
            [(2 * slope * w) / 3, h / 3],
            [(-slope * w) / 3, (-2 * h) / 3],
          ]
        : triangle
          ? [
              [-w / 2, h / 3],
              [0, (-h * 2) / 3],
              [w / 2, h / 3],
            ]
          : [
              [-w / 2, -h / 2],
              [w / 2, -h / 2],
              [w / 2, h / 2],
              [-w / 2, h / 2],
            ]
  const c = Math.cos(angle),
    s = Math.sin(angle),
    xx = points.map(([x, y]) => x * c - y * s),
    yy = points.map(([x, y]) => x * s + y * c)
  return [Math.min(...xx), Math.min(...yy), Math.max(...xx), Math.max(...yy)]
}
export function mirrorItem(i) {
  return {
    ...i,
    f: i.f === 'slopeL' ? 'slopeR' : i.f === 'slopeR' ? 'slopeL' : i.f,
    x: 2460 - i.x,
    a: (360 - i.a) % 360,
  }
}
export function expanded(m) {
  return m.mirror ? [...m.items, ...m.items.map(mirrorItem)] : m.items
}
export function custom(m) {
  const duel = m.type === 'duel'
  const items = expanded(m).flatMap((i) => {
    const a = shape(i)
    if (!duel && a.team !== undefined) a.team = 1
    return pieces(a)
  })
  return {
    winter: !!m.winter,
    asymmetric: duel && !m.mirror,
    width: duel ? 2460 : 1660,
    slings: duel
      ? [
          { x: 590, y: 518 },
          { x: 1870, y: 518 },
        ]
      : [{ x: 196, y: 526 }],
    items,
    name: m.name,
    ammo: m.ammo,
    hint: duel
      ? (m.mirror ? 'Зеркальные базы' : 'Две разные базы') +
        ' · ' +
        items.length +
        ' объектов · ' +
        m.ammo.length +
        ' птиц'
      : 'Пользовательская карта · Потяни птицу влево и отпусти.',
  }
}
// В сеть и в симулятор попадают только известные поля, размеры и массы задаёт игра.
export function validate(raw, play = true) {
  const fail = (msg) => {
    throw Error(msg)
  }
  if (
    !raw ||
    raw.v !== 2 ||
    !['single', 'duel'].includes(raw.type) ||
    typeof raw.mirror !== 'boolean' ||
    (raw.type === 'single' && raw.mirror)
  )
    fail('Нужна карта «Пернатого дозора» в формате JSON v2.')
  if (typeof raw.name !== 'string' || !raw.name.trim() || raw.name.length > 36)
    fail('Название должно содержать от 1 до 36 символов.')
  if (
    !Array.isArray(raw.ammo) ||
    raw.ammo.length > 32 ||
    (!raw.ammo.length && play) ||
    raw.ammo.some((k) => typeof k !== 'string' || !Object.hasOwn(skills, k))
  )
    fail('В очередь нужно добавить от 1 до 32 птиц.')
  if (
    !Array.isArray(raw.items) ||
    raw.items.length > (raw.type === 'single' || raw.mirror ? LIMIT : 2 * LIMIT)
  )
    fail('На каждой базе помещается до 250 объектов.')
  const m = {
    v: 2,
    type: raw.type,
    winter: raw.winter === true,
    name: raw.name.trim(),
    mirror: raw.mirror,
    ammo: raw.ammo.slice(),
    items: [],
  }
  for (const i of raw.items) {
    if (
      !i ||
      typeof i.k !== 'string' ||
      typeof i.f !== 'string' ||
      ![i.x, i.y, i.a].every(Number.isFinite) ||
      i.a < 0 ||
      i.a >= 360 ||
      i.a % 15
    )
      fail('Проверь координаты и поворот.')
    const j = { k: i.k, f: Object.hasOwn(parts, materialOf(i.k)) ? 'unit' : i.f, x: i.x, y: i.y, a: i.a }
    const [l, t, r, b] = bounds(j),
      [lo, hi] = zones[m.type === 'single' ? 'single' : !m.mirror && j.x > 1230 ? 'right' : 'left']
    if (j.x + l < lo - 0.01 || j.x + r > hi + 0.01 || j.y + t < 40 - 0.01 || j.y + b > GROUND_Y + 0.01)
      fail('Объект за пределами зоны строительства.')
    m.items.push(j)
  }
  const bases =
    m.type === 'single'
      ? [m.items]
      : [m.items.filter((i) => i.x < 1230), m.items.filter((i) => i.x >= 1230)]
  if (bases.some((xs) => countParts(xs) > LIMIT)) fail('Лимит базы — 250 объектов.')
  if (play) {
    const a = custom(m)
    for (const side of m.type === 'single' ? [1] : [0, 1])
      if (!a.items.some((j) => j.team === side)) fail('Добавь свинью на каждую базу.')
  }
  return m
}
const key = 'fw-blueprints-2'
export function saved(type) {
  const out = []
  let list
  try {
    list = JSON.parse(localStorage.getItem(key) || '[]')
  } catch {
    return out
  }
  if (Array.isArray(list))
    for (const entry of list)
      try {
        const map = validate(entry.map)
        if (typeof entry.id === 'string' && (!type || type === map.type)) out.push({ id: entry.id, map })
      } catch {}
  return out
}
export function saveMap(map, id = crypto.randomUUID()) {
  const list = saved().filter((e) => e.id !== id)
  if (map) list.unshift({ id, map: validate(map) })
  localStorage.setItem(key, JSON.stringify(list))
  return id
}
