export const GROUND_Y = 650
export const birds = ['red', 'yellow', 'blue', 'black', 'white', 'green', 'heavy', 'orange']
export const birdSize = (k) =>
  ({
    frostRed: 22,
    frostHeavy: 34,
    frostBlack: 26,
    drill: 21,
    red: 22,
    yellow: 22,
    blue: 16,
    black: 26,
    white: 23,
    green: 21,
    heavy: 34,
    orange: 17,
  })[k] || 22
export const skills = {
  frostRed: ['Морозный Рубин', 'Ледяная волна'],
  frostBlack: ['Морозный Графит', 'Измельчение'],
  frostHeavy: ['Морозный Гранит', 'Нырок и скольжение'],
  drill: ['Дятел', 'Бур-рывок'],
  white: ['Зефир', 'Сброс яйца'],
  green: ['Лист', 'Бумеранг'],
  heavy: ['Гранит', 'Удар вниз'],
  orange: ['Манго', 'Раздувание'],
  red: ['Рубин', 'Звуковая волна'],
  yellow: ['Искра', 'Рывок по курсу'],
  blue: ['Иней', 'Разделение на три'],
  black: ['Графит', 'Подрыв бомбы'],
}
export const winterLevels = [
  ['Трещина в ущелье', 'drhub', 'Сбей еловую перемычку. Сосульки над бочками запустят обвал.'],
  ['Засада в чаще', 'hdrgb', 'Цели с обеих сторон! Тяни ремень в сторону от выбранной башни.'],
  ['Разбег на озере', 'hhdurb', 'Выпусти Гранита низко над озером и поймай отскок от трамплина.'],
  ['Засыпанный склад', 'drdhbb', 'Пробури стену и преврати свод бункера в тонкий лёд.'],
  ['Два караула', 'gdrhub', 'Разверни Листа за щитом. Не забудь про дозор с другой стороны.'],
  ['Пролёт над бездной', 'rdhubb', 'Выбей центральную ферму. Свисающие пики обрушатся на погреб.'],
  [
    'Вышка и погреб',
    'uhrdbb',
    'Сначала сбей площадку на вышке. Заряд в дальнем погребе поможет с Громилой.',
  ],
  ['Клещи', 'hdgrhubb', 'Возьми трамплин слева или пробей частокол справа.'],
  ['Ступени лавины', 'dhrubhb', 'Бей в подпорки под снежными комьями. Обвал расчистит ступени.'],
  ['Дворец белой бури', 'hrdubhdbrbb', 'Король ждёт под тройным сводом. Заморозь трон и подорви опоры.'],
]
export const polarBirds = ['frostRed', 'frostHeavy', 'frostBlack', 'blue', 'drill']
function pass(n) {
  const [name, order, hint] = winterLevels[n],
    twoSided = [1, 4, 7].includes(n)
  const width = [2340, 2460, 2540, 2320, 2620, 2490, 2600, 2760, 2580, 2870][n]
  const a = layout(width, [{ x: twoSided ? width / 2 : 196, y: 526 }])
  const { box, items, pig, floor } = a
  const p = (x, z, k) => pig(x, z, 1, k)
  const cap = (x, z, w = 174) => box('snow', x, z, w, 32)
  const c = (x, z = 0) => box('cryo', x, z, 48, 56)
  const spike = (x, z) => items.push({ k: 'icicle', x, y: GROUND_Y - z + 20, w: 24, h: 60, hanging: true })
  const ball = (x, z) => {
    items.push({ k: 'snowball', x, y: GROUND_Y - z - 38, r: 38 })
    for (const d of [-1, 1]) box('fir', x + d * 48, z, 20, 28)
  }
  const gate = (x, z, m, who, roof = 'fir', h = 94, w = 174) => {
    if (who === 'cryo') c(x, z)
    else if (who) p(x, z, who)
    return floor(x, z, m, roof, w, h, 22)
  }
  const wall = (x, h) => {
    box('snow', x, 0, 44, h)
    box('fir', x + 42, 0, 38, h)
  }
  const jump = (x) => box('ramp', x, 0, 106, 32)
  let z
  switch (n) {
    case 0:
      for (const x of [1120, 1430]) {
        z = gate(x, 0, 'fir', 'cryo', 'fir', 164, 286)
        spike(x, 164)
        p(x - 72, 0, 'minion')
        p(x + 72, 0, x === 1120 ? 'builder' : 'pig')
        cap(x, z, 286)
      }
      box('ice', 1275, 0, 18, 188)
      break
    case 1:
      wall(584, 124)
      cap(460, gate(460, 0, 'fir', 'sapper', 'fir', 116))
      p(460, 170, 'pig')
      z = gate(2010, 0, 'thick', 'builder', 'reinforced')
      cap(2010, gate(2010, z, 'ice', 'minion', 'ice', 74, 130), 130)
      c(1870)
      break
    case 2:
      jump(824)
      z = gate(1350, 0, 'reinforced', 'pig', 'ice', 188, 210)
      spike(1350, 188)
      p(1350, z, 'guard')
      jump(1610)
      for (const x of [1960, 2136]) {
        z = gate(x, 0, 'ice', x === 1960 ? 'cryo' : 'sapper', 'fir', 76)
        cap(x, z)
      }
      p(2136, z + 32, 'brute')
      break
    case 3:
      wall(1200, 204)
      wall(1286, 170)
      z = gate(1530, 0, 'stone', 'brute', 'stone', 110, 360)
      c(1430)
      p(1620, 0, 'builder')
      box('steel', 1530, z, 342, 20)
      cap(1530, z + 20, 360)
      cap(1530, z + 52, 300)
      cap(1530, z + 84, 236)
      cap(1830, gate(1830, 0, 'fir', 'pig', 'thick', 68))
      break
    case 4:
      box('steel', 648, 0, 44, 158)
      z = gate(482, 0, 'fir', 'builder', 'reinforced', 88, 220)
      ball(482, z)
      p(280, 0, 'minion')
      z = gate(2140, 0, 'stone', 'cryo', 'stone', 106, 250)
      cap(2140, gate(2140, z, 'fir', 'guard'))
      p(2068, 0, 'pig')
      p(2212, 0, 'sapper')
      break
    case 5:
      a.gaps = [
        [1256, 1424],
        [1596, 1764],
      ]
      for (const x of [1170, 1510, 1850]) {
        z = gate(x, 0, x === 1510 ? 'ice' : 'reinforced', x === 1510 ? 'cryo' : 'minion', 'fir', 175, 154)
        spike(x, 175)
      }
      for (const x of [1340, 1680]) {
        box('thick', x, z, 338, 26)
        cap(x, gate(x, z + 26, 'fir', x === 1340 ? 'builder' : 'guard', 'ice', 76))
      }
      p(1510, z + 26, 'pig')
      break
    case 6:
      z = gate(1200, 0, 'thick', 'sapper', 'reinforced', 134, 230)
      z = gate(1200, z, 'fir', 'pig', 'fir', 100, 194)
      z = gate(1200, z, 'ice', 'guard', 'ice', 80, 146)
      cap(1200, z, 146)
      wall(1840, 130)
      cap(2050, gate(2050, 0, 'stone', 'brute', 'steel', 80, 292), 292)
      c(1976)
      c(2124)
      break
    case 7:
      jump(927)
      for (const x of [318, 504]) {
        z = gate(x, 0, 'thick', x === 318 ? 'brute' : 'pig', 'fir', 154)
        spike(x, 154)
      }
      box('reinforced', 411, z, 354, 20)
      ball(411, z + 20)
      for (let i = 0; i < 4; i++) box(i % 2 ? 'fir' : 'snow', 2010 + 48 * i, 0, 36, 70 + 36 * i)
      z = gate(2320, 0, 'fir', 'builder', 'stone', 100, 226)
      c(2376)
      cap(2320, gate(2320, z, 'ice', 'sapper'))
      break
    case 8:
      for (let i = 0; i < 4; i++) {
        const x = 1080 + i * 252
        z = gate(
          x,
          0,
          ['fir', 'ice', 'reinforced', 'stone'][i],
          ['minion', 'builder', 'pig', 'guard'][i],
          'fir',
          80 + i * 58,
          194,
        )
        ball(x, z)
        if (i < 3) c(x + 126)
      }
      cap(2120, gate(2120, 0, 'thick', 'sapper', 'ice', 66))
      break
    case 9:
      wall(921, 176)
      for (const x of [1110, 2000]) {
        z = gate(x, 0, 'reinforced', x === 1110 ? 'guard' : 'brute', 'stone', 156, 212)
        spike(x, 156)
        z = gate(x, z, 'fir', 'sapper', 'fir', 84)
        ball(x, z)
      }
      for (const x of [1332, 1778]) {
        z = gate(x, 0, 'thick', 'cryo', 'fir', 116, 180)
        cap(x, z, 180)
        p(x, z + 32, 'builder')
      }
      z = gate(1555, 0, 'stone', 'pig', 'steel', 88, 244)
      c(1490)
      c(1620)
      z = gate(1555, z, 'reinforced', 'king', 'stone', 126, 230)
      z = gate(1555, z, 'thick', 'guard', 'fir', 86, 192)
      cap(1555, z, 192)
      // Последний бастион отделён трещиной от основного дворца.
      a.gaps = [[2115, 2240]]
      z = gate(2380, 0, 'stone', 'guard', 'thick', 108, 222)
      cap(2380, gate(2380, z, 'reinforced', 'builder', 'fir', 86))
      cap(710, gate(710, 0, 'thick', 'pig', 'fir', 92))
      break
  }
  for (const item of items) item.winter = true
  return {
    ...a,
    winter: true,
    twoSided,
    boss: n === 9,
    name,
    hint,
    ammo: [...order].map((c) => (c === 'g' ? 'green' : polarBirds['rhbud'.indexOf(c)])),
  }
}
export const levels = [
  ['Две заставы', 'ry', 'Потяни птицу влево и вниз. Клик в полёте даёт звуковую волну.'],
  ['Хрустальный сад', 'uo', 'Раздели Инея над первыми опорами. Манго раздувай у основания.'],
  ['Мельничный двор', 'ywh', 'Сбей настил под валуном. Зефир бросает яйцо вертикально вниз.'],
  ['Пороховой тракт', 'gub', 'Перелети переднюю стену и верни Листа к ящику с тыла.'],
  ['Глухая стена', 'woh', 'За козырьком есть просвет. Брось туда яйцо сверху.'],
  ['Камнепад', 'ohb', 'Раздуй Манго под тяжёлым настилом. Следи за отскоком от резины.'],
  ['Обратный ветер', 'gwyb', 'Возвращай Листа за дальней башней. Внизу спрятана взрывчатка.'],
  ['Висячая дорога', 'uhow', 'Зацепи стеклянную опору. Пусть мост сам раздавит гарнизон.'],
  ['Чёрные ворота', 'hgbw', 'Пробей внешний ярус и подорви погреб под Капралом.'],
  ['Багровый трон', 'hgowbb', 'Уничтожь гарнизон и короля. Под троном два пороховых заряда.'],
  ...winterLevels,
]
export function layout(width, slings) {
  const items = []
  // Высота z отсчитывается от поверхности до нижней грани блока.
  const box = (k, x, z, w, h) => items.push({ k, x, y: GROUND_Y - z - h / 2, w, h })
  const pig = (x, z, team = 1, k = 'pig') => {
    const r = k === 'brute' ? 28 : k === 'minion' ? 16 : k === 'king' ? 28 : k === 'guard' ? 23 : 20
    items.push({ k, x, y: GROUND_Y - z - r, r, team })
  }
  const tnt = (x, z = 0) => box('tnt', x, z, 48, 48)
  function floor(x, z, k = 'wood', roof = k, span = 146, height = 94, th = 22) {
    for (const d of [-1, 1]) box(k, x + d * (span / 2 - 18), z, 24, height)
    box(roof, x, z + height, span, th)
    return z + height + th
  }
  return { width, slings, items, box, pig, tnt, floor }
}
export function campaign(i) {
  if (i >= 10) return pass(i - 10)
  const boss = i === 9
  const a = layout(boss ? 2310 : 1660, [{ x: 196, y: 526 }])
  const { box, pig, tnt, floor, items } = a
  const [name, order, hint] = levels[i]
  const target = (x, z = 0, k = 'pig') => pig(x, z, 1, k)
  const roof = (x, z, k = 'wood', w = 150, h = 54) =>
    items.push({ x, y: GROUND_Y - z - h / 3, k, w, h, triangle: true })
  // Высоты всех следующих ярусов возвращаются от фактической верхней грани.
  const tier = (x, z, k, cap, who = 'pig', span = 156, h = 80) => {
    if (who) target(x, z, who)
    return floor(x, z, k, cap, span, h, 20)
  }
  const rock = (x, z) => {
    items.push({ k: 'boulder', x, y: GROUND_Y - z - 34, r: 34 })
    for (const s of [-1, 1]) box('wood', x + 44 * s, z, 20, 26)
  }
  const powder = (x, z = 0, k = 'wood', cap = 'stone') => {
    tnt(x - 32, z)
    tnt(x + 32, z)
    return tier(x, z, k, cap, null, 192, 64)
  }
  const wall = (x, h, k = 'steel') => box(k, x, 0, 42, h)
  const barrel = (x, z = 0) => box('barrel', x, z, 40, 60)
  const teeth = (x, z) => {
    for (const d of [-1, 1]) box('stone', x + 54 * d, z, 32, 26)
  }
  let z
  switch (i) {
    case 0:
      z = tier(947, 0, 'wood', 'wood', 'minion')
      target(947, z, 'minion')
      z = tier(1304, 0, 'wood', 'wood', 'pig')
      roof(1304, z, 'glass')
      break
    case 1:
      for (const x of [958, 1314]) {
        z = tier(x, 0, 'glass', 'ice', x === 958 ? 'minion' : 'pig')
        z = tier(x, z, 'glass', 'wood', 'minion', 138, 60)
        roof(x, z, 'glass', 132)
      }
      break
    case 2:
      rock(894, tier(894, 0, 'wood', 'wood'))
      z = tier(1140, 0, 'stone', 'wood', 'guard')
      roof(1140, z, 'wood')
      z = tier(1432, 0, 'wood', 'stone', 'pig')
      target(1432, z, 'minion')
      break
    case 3:
      wall(770, 143)
      for (const x of [936, 1194, 1452]) {
        z = tier(x, 0, x === 936 ? 'stone' : 'wood', 'wood', x === 1194 ? 'guard' : 'pig')
        if (x === 1194) teeth(x, z)
        else target(x, z, 'minion')
      }
      tnt(1065)
      tnt(1323)
      barrel(1554)
      break
    case 4:
      wall(810, 202)
      box('steel', 810, 202, 104, 18)
      target(927, 0, 'guard')
      tnt(990)
      z = tier(1130, 0, 'glass', 'stone', 'pig')
      z = tier(1130, z, 'wood', 'wood', 'minion')
      roof(1130, z, 'ice')
      z = tier(1460, 0, 'stone', 'wood', 'guard')
      teeth(1460, z)
      break
    case 5:
      box('rubber', 706, 0, 136, 28)
      for (const x of [922, 1412]) {
        z = tier(x, 0, 'wood', 'stone', 'guard')
        rock(x, z)
      }
      z = tier(1168, 0, 'glass', 'wood', 'pig')
      z = tier(1168, z, 'wood', 'stone', 'minion')
      roof(1168, z, 'stone')
      break
    case 6:
      for (const x of [790, 1130, 1480]) {
        z = tier(x, 0, x === 1130 ? 'stone' : 'wood', 'stone', 'guard')
        z = tier(x, z, x === 1130 ? 'wood' : 'glass', 'wood', 'pig')
        if (x === 1130) roof(x, z, 'steel')
        else teeth(x, z)
      }
      tnt(1580)
      wall(990, 95)
      break
    case 7:
      for (const x of [880, 1220]) {
        z = tier(x, 0, 'glass', 'wood', 'minion')
        z = tier(x, z, 'wood', 'wood', 'pig')
      }
      box('stone', 1050, z, 478, 24)
      target(1050, 0, 'guard')
      rock(1050, z + 24)
      z = tier(1492, 0, 'stone', 'wood', 'guard')
      roof(1492, z, 'wood')
      box('rubber', 705, 0, 136, 24)
      break
    case 8:
      wall(680, 154, 'stone')
      z = tier(826, 0, 'stone', 'wood', 'guard')
      z = tier(826, z, 'wood', 'stone', 'pig')
      teeth(826, z)
      z = powder(1172, 0, 'stone', 'wood')
      z = tier(1172, z, 'stone', 'wood', 'guard')
      z = tier(1172, z, 'glass', 'wood', 'pig', 156, 70)
      roof(1172, z, 'wood', 158)
      z = tier(1514, 0, 'stone', 'stone', 'guard')
      rock(1514, z)
      break
    case 9:
      wall(660, 130, 'stone')
      z = tier(788, 0, 'wood', 'stone', 'guard')
      z = tier(788, z, 'wood', 'wood', 'pig')
      teeth(788, z)
      barrel(902)
      // Внутренний двор с двумя стальными навесами и открытым центром.
      for (const x of [1042, 1284]) {
        z = tier(x, 0, 'stone', 'steel', 'pig')
        if (x === 1042) target(x, z, 'pig')
        else rock(x, z)
      }
      tnt(1162)
      z = tier(1520, 0, 'stone', 'stone', 'guard')
      z = tier(1520, z, 'wood', 'wood', 'guard')
      z = tier(1520, z, 'glass', 'wood', 'pig', 150, 74)
      teeth(1520, z)
      wall(1704, 166)
      z = powder(1920, 0, 'wood', 'stone')
      z = tier(1920, z, 'stone', 'wood', 'king', 188, 106)
      target(1774, 0, 'guard')
      roof(1920, z, 'stone', 180, 60)
      tnt(2046)
      break
  }
  const worker = items.find((o) => o.k === 'pig')
  if (worker) {
    worker.k = ['builder', 'sapper', 'brute'][i % 3]
    const r = worker.k === 'brute' ? 28 : 20
    worker.y += worker.r - r
    worker.r = r
  }
  return { ...a, name, hint, boss, ammo: [...order].map((c) => birds['ryubwgho'.indexOf(c)]) }
}
