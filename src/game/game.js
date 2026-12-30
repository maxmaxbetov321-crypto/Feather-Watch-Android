import { queues, refreshQueue, shuffle, legal } from './queue.js'
import { openEditor, editorAudio, editorKey, drawEditor, importFile } from './editor.js'
import { custom, blank, saved, saveMap } from './maps.js'
import { drawComic, preview, portrait, paint, grotto, locationArt } from './renderer.js'
import { birds, levels, campaign, skills } from './levels.js'
import { arenas, duel } from './duelMaps.js'
import {
  density,
  weight,
  winterPigs,
  pigs,
  hp,
  World,
  isPig,
  STEP,
  vector,
  SPEED,
  RADIUS,
} from './physics.js'
import { Renderer } from './renderer.js'
import { Particles } from './particles.js'
import { Network, Replica } from './network.js'
import { SoundEngine } from './sound.js'
const $ = (id) => document.getElementById(id)
const api = window.steamAPI,
  canvas = $('sky'),
  view = new Renderer(canvas),
  sound = new SoundEngine()
editorAudio(sound)
const show = (id, yes) => ($(id).hidden = !yes)
const label = (id, text) => {
  if ($(id).textContent !== text) $(id).textContent = text
}
let progress = {},
  resumeEditor = null,
  hideGuide = false
function edit(map, id) {
  page = 'edit'
  for (const k of ['panel', 'steam', 'home']) show(k, false)
  openEditor(map, id, workshop, (m, resume) => {
    resumeEditor = resume
    start(m.type === 'single' ? 'campaign' : 'local', m)
  })
}
function mineList(type) {
  dispose()
  menu('mine', 'Мои уровни')

  const entries = saved(type)
  if (!entries.length) label('notice', 'Пока нет сохранённых карт. Создай первую в редакторе.')
  for (const { map, id } of entries) {
    const line = node('div', '', 'mycard')
    const name = node('span', (map.type === 'single' ? 'Один игрок' : 'Дуэль') + ' · ' + map.name)
    const remove = btn('Удалить', () => {
      if (remove.dataset.ask) {
        saveMap(null, id)
        mineList(type)
        return
      }
      remove.dataset.ask = 1
      remove.textContent = 'Точно удалить?'
    })
    line.append(
      preview(custom(map)),
      name,
      btn('Играть', () => start(map.type === 'single' ? 'campaign' : 'local', map), 'gold'),
      btn('Изменить', () => edit(map, id)),
      remove,
    )
    $('options').append(line)
  }
  $('options').append(btn('Открыть редактор', workshop))
}
function workshop() {
  dispose()
  menu(
    'workshop',
    'Редактор уровней',
    'Строй, проверяй физику и делись картами. Дуэльные карты доступны хосту в онлайн-дуэли.',
  )
  $('options').append(
    row(
      btn('Одиночный уровень', () => edit(blank('single')), 'gold'),
      btn('Карта для дуэли', () => edit(blank('duel')), 'gold'),
    ),
    row(
      btn('Мои уровни', () => mineList()),
      btn('Импорт JSON', () =>
        importFile(
          (m) => edit(m),
          (s) => label('notice', s),
        ),
      ),
    ),
  )
}
function getMap(mode, index) {
  return typeof index === 'object' ? custom(index) : mode === 'campaign' ? campaign(index) : duel(index)
}
function gallery(map) {
  const box = node('div', '', 'gallery'),
    info = node('div', map.name)
  info.append(node('em', map.hint))
  box.append(preview(map), info)
  return box
}

try {
  progress = JSON.parse(localStorage.getItem('fw-stars') || '{}') || {}
} catch {}
let g = null,
  world = null,
  drag = null,
  acc = 0,
  prev = performance.now(),
  page = 'home',
  busy = false
const status = await api.status()
const net = new Network(api, refreshLobby, receive, (error) => {
  home()
  online(error)
})
net.localLane = status.lane
function node(tag, text = '', cls = '') {
  const el = document.createElement(tag)
  el.textContent = text
  el.className = cls
  return el
}
function btn(text, action, cls = '') {
  const b = node('button', text, cls)
  b.onclick = action
  return b
}
function row(...items) {
  const el = node('div', '', 'row')
  el.append(...items)
  return el
}
function menu(id, title, hint = '') {
  comicFrame = null
  page = id
  $('panel').dataset.page = id
  $('panel').firstElementChild.scrollTop = 0
  portraits = []
  show('home', false)
  show('steam', false)
  show('panel', true)
  label('title', title)
  label('notice', hint)
  $('options').replaceChildren()
  $('options').className = id === 'levels' ? 'grid' : ''
}
function dispose() {
  world?.dispose()
  world = null
  g = null
  drag = null
  acc = 0
  canvas.style.cursor = 'default'
  show('hud', false)
  show('finish', false)
}
function home() {
  dispose()
  if (net.room || busy) net.close()
  if (resumeEditor) {
    const resume = resumeEditor
    resumeEditor = null
    page = 'edit'
    resume()
    return
  }
  comicFrame = null
  page = 'home'
  show('home', true)
  show('panel', false)
  show('steam', true)
  totals()
  label('steam', status.online ? (api.isMobile ? '●  Онлайн  ·  ' : '●  Steam  ·  ') + status.name : (api.isMobile ? '○  Офлайн' : '○  Steam  ·  Офлайн'))
  $('steam').title = status.online ? 'Сеть готова' : status.error
  $('steam').classList.toggle('good', status.online)
}
let testPass = false,
  comicFrame = null
function totals(start = 0) {
  let points = 0,
    stars = 0,
    cleared = 0
  for (let i = start; i < start + 10; i++) {
    const best = progress[i]
    if (!best?.stars) continue
    points += best.score || 0
    stars += best.stars
    cleared++
  }
  if (!start) localStorage.setItem('fw-winter-open', String(cleared === 10))
  return { points, stars, cleared }
}
function locations() {
  dispose()
  menu('locations', 'Выбор локации')
  const summer = totals(),
    snow = totals(10),
    unlocked = summer.cleared === 10 || testPass
  label('stars', '★ ' + (summer.stars + snow.stars) + ' / 60')
  for (const winter of [false, true]) {
    const { points, stars, cleared } = winter ? snow : summer
    const name = winter ? 'Ледяной перевал' : 'Зелёные холмы'
    const tile = btn(
      '',
      () => {
        if (!winter)
          return localStorage.getItem('fw-hills-comic') === 'yes' ? levelMenu() : comic(0, 'hills')
        if (!unlocked) return label('notice', 'Пройди все 10 уровней Зелёных холмов')
        if (localStorage.getItem('fw-comic-seen') === 'yes') levelMenu(10)
        else comic(0)
      },
      'location',
    )
    const art = node('canvas')
    art.width = 720
    art.height = 912
    locationArt(art, winter, !unlocked)
    const bar = node('div', '', 'progress')
    if (winter && !unlocked) bar.append(node('span', 'Пройдено ' + summer.cleared + ' из 10 уровней'))
    else
      bar.append(
        node('span', points.toLocaleString('ru-RU') + ' очков'),
        node('b', stars + ' / 30 ★'),
        node('span', cleared + ' / 10 ур.'),
      )
    tile.id = winter ? 'winter' : 'hills'
    tile.append(art, node('strong', name), bar)
    $('options').append(tile)
  }
  const tile = btn(
    '',
    () => {
      menu('soon', 'Сияющий Грот')
      $('options').append(node('strong', 'Скоро...'))
    },
    'location',
  )
  tile.id = 'grotto'
  const art = node('canvas')
  art.width = 720
  art.height = 912
  grotto(art)
  tile.append(art, node('strong', 'Сияющий Грот'), node('div', 'Скоро...', 'progress'))
  $('options').append(tile)
}
const hills = [
  [
    'Дежурство у гнезда',
    'Гранит заслонил яйцо от солнца. «Теперь твоя смена, Зефир. Я только на минутку закрою глаза».',
  ],
  [
    'Шорох справа',
    '«В кустах кто-то есть!» Пока дозор смотрел вправо, маленький воришка выкатил яйцо из гнезда.',
  ],
  [
    'Тревога!',
    'Зефир поднял пустую скорлупку от семечки. «Наше яйцо было побольше!» На зов примчались Рубин, Искра и Графит.',
  ],
  ['По следу', 'За холмами блеснула знакомая белая макушка. Пятеро друзей бросились к воротам крепости.'],
]
const finale = [
  [
    'До встречи, Дятел!',
    'Метель стихла. Дятел помахал крылом у расщелины. «Дальше без меня. Если что, постучите три раза!»',
  ],
  [
    'Старая шахта',
    'Гранит затянул узел на балке. Один за другим друзья спустились в темноту. Что там светится внизу?',
  ],
  ['Сияющий Грот', 'Кристаллы тихонько звенели. А потом задрожали рельсы. «Слышите?» — прошептал Иней.'],
  [
    'Кто здесь?',
    'Клац-клац! За поворотом вспыхнул фонарь. На миг показался чей-то клюв под шахтёрской каской…',
  ],
]
const winterStory = [
  [
    'За последней елью',
    'К вечеру Рубин, Графит, Гранит и Иней вышли на заметённую тропу. Следы вели вверх.',
  ],
  [
    'Зуб на зуб',
    '«Да здесь даже фитиль замёрз!» — стучал клювом Графит. Иней улыбнулся. «Наконец-то свежо!»',
  ],
  ['Дар сияния', 'Небо вспыхнуло. Перья заискрились льдинками. Теперь сам мороз был на стороне дозора.'],
  [
    'Следопыт',
    '«За мной!» — крикнул Дятел. «Я пробью сугробы, а вы берите крепость. Вон там, за перевалом!»',
  ],
]
function comic(n, kind = 'polar') {
  const story = kind === 'hills' ? hills : kind === 'final' ? finale : winterStory
  const exit = () => levelMenu(kind === 'hills' ? 0 : 10)
  if (n >= story.length) return exit()
  menu('comic', story[n][0])
  const art = node('canvas', '', 'panelArt')
  art.width = 1440
  art.height = 600
  comicFrame = { kind, art, n, start: performance.now() }
  $('options').append(
    art,
    node('div', story[n][1], 'caption'),
    row(
      btn('Пропустить', exit),
      node('span', n + 1 + ' / 4'),
      btn(n === 3 ? 'К уровням' : 'Далее', () => comic(n + 1, kind), 'gold'),
    ),
  )
  if (kind !== 'final') localStorage.setItem(kind === 'hills' ? 'fw-hills-comic' : 'fw-comic-seen', 'yes')
  sound.play(
    (kind === 'hills'
      ? ['white', 'grunt', 'red', 'steps']
      : kind === 'final'
        ? ['drill', 'rope', 'freeze', 'cart']
        : ['steps', 'blizzard', 'freeze', 'drill'])[n],
  )
}
const guide = {
  frostRed: [
    'Волна',
    3,
    3,
    'Любые блоки',
    'Щёлкни в полёте. Блоки в радиусе 212 единиц станут лёгким хрупким льдом.',
  ],
  frostHeavy: [
    'Ледокол',
    5,
    5,
    'Нижние опоры',
    'На льду разгоняется сам. Клик направит вниз. Трамплин подбросит к верхним этажам.',
  ],
  frostBlack: [
    'Крошитель',
    4,
    5,
    'Камень и лёд',
    'Щёлкни у цели. В радиусе 153 единиц блоки рассыплются в пыль. Фитиль горит 1,5 с.',
  ],
  drill: [
    'Бур-рывок',
    3,
    4,
    'Сугробы и ель',
    'Перед ударом включи бур щелчком. Дятел клюёт по курсу, пока не упрётся в твёрдую стену.',
  ],
  red: ['Универсал', 3, 3, 'Дерево', 'Щёлкни у опоры. Звуковая волна толкнёт ближайшие блоки.'],
  yellow: ['Ускоритель', 3, 4, 'Дерево', 'Щёлкни перед стеной. Искра ускорится по направлению полёта.'],
  blue: ['Тройной залп', 1, 3, 'Стекло и лёд', 'Щёлкни до цели, чтобы выпустить веер из трёх птиц.'],
  black: [
    'Подрывник',
    4,
    5,
    'Камень и сталь',
    'Радиус взрыва — 150 единиц. Щёлкни у цели. Фитиль сработает и сам через 1,5 с после удара.',
  ],
  white: [
    'Бомбардировщик',
    3,
    4,
    'Камень и TNT',
    'Щёлкни над целью. Яйцо упадёт вниз и взорвётся, а Зефир взлетит.',
  ],
  green: [
    'Бумеранг',
    2,
    3,
    'Тыловые опоры',
    'Перелети защиту и щёлкни, чтобы резко развернуться и ударить сзади.',
  ],
  heavy: ['Тяжеловес', 5, 5, 'Камень и дерево', 'Щёлкни над крышей, чтобы обрушиться на неё всей массой.'],
  orange: [
    'Раздувание',
    2,
    4,
    'Тесные пролёты',
    'Раздвинь стены щелчком внутри башни или подожди 1 с после удара.',
  ],
}
const polarBlocks = {
  fir: ['Тёмная ель', 'Плотнее дерева. Бур Дятла пробивает её насквозь.'],
  stone: ['Заснеженный камень', 'Сначала заморозь стену Рубином.'],
  ice: ['Хрупкий лёд', 'Иней разбивает его сразу в нескольких местах.'],
  thick: ['Толстый лёд', 'Тормозит Гранита. Графит рассыплет его в крошку.'],
  snow: ['Сугроб', 'Гасит скорость и силу удара. Дятел проходит насквозь.'],
  icicle: ['Сосулька', 'Задень крепление, чтобы сбросить остриё на цель.'],
  cryo: ['Крио-бочка', 'Роняй сверху любой предмет. Взрыв заморозит уцелевшие опоры.'],
  snowball: ['Ледяной валун', 'Сбей ограничитель и обрушь ком на гарнизон.'],
  reinforced: ['Армированный иней', 'Скользкая балка с гвоздями. Тарань её Гранитом.'],
  ramp: ['Трамплин', 'Подбрасывает птицу к верхним этажам.'],
}
const blocks = {
  wood: ['Дерево', 'Искра на высокой скорости проламывает балки.'],
  glass: ['Стекло', 'Лёгкие стеклянные опоры удобно разбивать Инеем.'],
  stone: ['Камень', 'Сбей основание. Плита раздавит нижний этаж.'],
  ice: ['Лёд', 'Скользит и легко раскалывается. Разбей опору под тяжёлой балкой.'],
  steel: ['Сталь', 'Удар сдвинет плиту. Для разрушения нужен близкий взрыв.'],
  rubber: ['Батут', 'Отражает птиц и обломки. Попробуй забросить птицу за стену.'],
  boulder: ['Валун', 'Выбей подпорку, чтобы тяжёлый шар покатился на гарнизон.'],
  tnt: ['TNT', 'Попади в ящик, чтобы подорвать стены и соседние заряды.'],
  barrel: ['Бочка', 'При взрыве разбрасывает горящие осколки.'],
}
const vulnerabilities = {
  builder: 'Каска смягчает лёгкие удары сверху. Бей сбоку или сбрось с крыши.',
  sapper: 'При гибели взрывается и разбивает хрупкие детали поблизости.',
  brute: 'Тяжёлый и живучий. Подруби опору, чтобы при падении он разломал соседние блоки.',
  minion: 'Опасны даже короткое падение и лёгкая доска.',
  pig: 'Падение с этажа может оказаться смертельным.',
  guard: 'Шлем спасает от щепок. Сбрось с башни или придави камнем.',
  king: 'Переживёт обычное падение. Обрушь тяжёлый свод или взорви погреб.',
}
function scale(title, value) {
  const line = node('div', title, 'rating')
  for (let n = 1; n <= 5; n++) line.append(node('i', '', n <= value ? 'lit' : ''))
  line.setAttribute('aria-label', title + ' ' + value + ' из 5')
  return line
}
let portraits = []
function bestiary(second = false) {
  menu('book', 'Бестиарий')
  const tabs = row(
    btn('Птицы', () => bestiary(), second ? '' : 'gold'),
    btn('Свиньи и блоки', () => bestiary(true), second ? 'gold' : ''),
  )
  tabs.classList.add('wide')
  const shelf = node('div', '', second ? 'shelf materials' : 'shelf flockBook')
  $('options').append(tabs, shelf)
  if (!second) {
    const variants = { red: 'frostRed', black: 'frostBlack', heavy: 'frostHeavy' }
    ;[...birds, 'drill'].forEach((base, i) => {
      const card = node('article'),
        art = node('canvas'),
        data = { art, k: base, offset: i * 633 }
      art.width = 400
      art.height = 268
      portraits.push(data)
      function render(cold) {
        const k = (data.k = cold ? variants[base] : base)
        const [role, mass, damage, material, hint] = guide[k],
          title = node('header')
        card.classList.toggle('frost', cold)
        title.append(art, node('h3', skills[k][0]), node('span', role))
        card.replaceChildren(title)
        if (variants[base]) {
          const toggle = row(
            btn('Обычная', () => render(false), cold ? '' : 'gold'),
            btn('Морозная', () => render(true), cold ? 'gold' : ''),
          )
          toggle.classList.add('switch')
          card.append(toggle)
        }
        card.append(scale('Масса', mass), scale('Урон', damage), node('b', material), node('p', hint))
        portrait(art, k, performance.now())
      }
      render(false)
      shelf.append(card)
    })
    return
  }
  const roster = [
    ...Object.keys(pigs).map((k) => [k, false]),
    ...Object.keys(winterPigs).map((k) => [k, true]),
    ...Object.keys(blocks)
      .filter((k) => k !== 'ice')
      .map((k) => [k, false]),
    ...Object.keys(polarBlocks).map((k) => [k, true]),
  ]
  for (const [k, winter] of roster) {
    const catalog = winter ? polarBlocks : blocks
    const item = pigs[k],
      card = node('article'),
      art = node('canvas')
    art.width = 180
    art.height = 148
    const ctx = art.getContext('2d')
    ctx.scale(2, 2)
    ctx.lineJoin = ctx.lineCap = 'round'
    paint(ctx, [
      {
        k,
        winter,
        x: 45,
        y: item ? 46 : 37,
        r:
          item || ['boulder', 'snowball'].includes(k)
            ? { minion: 16, pig: 20, guard: 23, king: 24, builder: 20, brute: 26, sapper: 20 }[k] || 30
            : undefined,
        w: k === 'icicle' ? 22 : k === 'barrel' ? 40 : 52,
        h: k === 'icicle' ? 52 : k === 'barrel' ? 56 : 42,
        hp: hp[k],
      },
    ])
    card.append(art, node('h3', item ? (winter ? winterPigs[k][0] : item.name) : catalog[k][0]))
    if (item)
      card.append(
        node(
          'b',
          (winter ? winterPigs[k][1] : item.hp) +
            ' HP · урон ×' +
            item.damageMultiplier.toLocaleString('ru-RU'),
        ),
      )
    else
      card.append(node('b', weight(k) + ' · ' + (density[k] * 2000).toFixed(2).replace('.', ',') + ' ед.'))
    card.append(node('p', item ? vulnerabilities[k] : catalog[k][1]))
    shelf.append(card)
  }
  label('notice', 'Масса указана для образца 100 × 20. Чем больше деталь, тем она тяжелее.')
}
function goBack() {
  if (page === 'comic') return levelMenu(comicFrame.kind === 'hills' ? 0 : 10)
  if (page === 'soon') return locations()
  if (page === 'levels') return locations()
  if (page === 'mine') return workshop()
  home()
}
function levelMenu(startAt = 0) {
  if (startAt !== 10) startAt = 0
  dispose()
  menu(
    'levels',
    startAt ? 'Ледяной перевал' : 'Зелёные холмы',
    'Выбирай любой уровень. Лучшие результаты сохраняются на этом устройстве.',
  )
  $('panel').classList.toggle('winterMap', !!startAt)
  {
    const bar = row(
      btn('Комикс', () => comic(0, startAt ? 'polar' : 'hills'), 'gold'),
      node('span', '★ ' + totals(startAt).stars + ' / 30'),
    )
    if (startAt && progress[19]?.stars) bar.append(btn('Финал', () => comic(0, 'final')))
    bar.classList.add('wide')
    $('options').append(bar)
  }
  levels.forEach(([name], i) => {
    if (i < startAt || i >= startAt + 10) return
    const best = progress[i] || { stars: 0, score: 0 }
    const el = btn(
      '',
      () => start('campaign', i),
      i === levels.findIndex((_, j) => j >= startAt && !progress[j]?.stars) ? 'gold' : '',
    )
    el.append(
      node('b', String(i + 1).padStart(2, '0')),
      node('div', name),
      node('span', '★'.repeat(best.stars) + '☆'.repeat(3 - best.stars)),
    )
    el.title = 'Рекорд • ' + best.score
    $('options').append(el)
  })
}
function local() {
  menu(
    'local',
    'Локальная дуэль',
    'Два игрока за одним компьютером. Синие начинают слева, красные отвечают справа. Клавиша H скрывает пунктир на общем экране.',
  )
  const opt = $('options')
  opt.className = 'arenas'
  for (const value of [...arenas.keys(), ...saved('duel').map((e) => e.map)]) {
    const map = getMap('local', value)
    const b = btn('', () => start('local', value), 'map')
    b.append(preview(map), node('div', map.name), node('em', map.hint))
    opt.append(b)
  }
}
function online(error = '') {
  menu(
    'online',
    'Онлайн-дуэль',
    error || status.error || 'Создай комнату и отправь 6-значный код другу (P2P по сети).',
  )
  if (!status.online) return
  const nick = node('input')
  nick.placeholder = 'Твой ник'
  nick.maxLength = 24
  nick.value = status.name
  nick.className = 'nickInput'
  nick.oninput = () => {
    if (api.setName) status.name = api.setName(nick.value)
  }
  const input = node('input')
  input.placeholder = api.isMobile ? 'XXX-XXX' : 'XXXX-XXXX-XX'
  input.maxLength = 32
  input.autocomplete = 'off'
  const join = btn('Войти по коду', () => connect(input.value))
  input.onkeydown = (e) => {
    if (e.key === 'Enter') join.click()
  }
  $('options').append(
    row(nick, btn('Создать комнату', () => connect(null), 'gold')),
    row(input, join),
  )
}
async function connect(code) {
  if (busy) return
  busy = true
  label('notice', api.isMobile ? 'Подключение к сети…' : 'Подключение к Steam…')
  try {
    const r = await (code === null ? api.create() : api.join(code))
    if (page !== 'online') return
    if (r.error) return label('notice', r.error)
    net.open(r, status.name)
  } catch (e) {
    label('notice', String(e.message))
  } finally {
    busy = false
  }
}
function refreshLobby(pingOnly = false) {
  if (g) {
    if (g.phase === 'end' && g.mode === 'online') {
      $('again').disabled = net.again[net.me]
      label(
        'again',
        net.again[net.me] ? 'Ждём соперника…' : net.again[1 - net.me] ? 'Принять реванш' : 'Реванш',
      )
    }
    return
  }
  if (!net.room) return
  const both = net.names.every(Boolean)
  const detail = both
    ? (api.isMobile ? 'Онлайн P2P  ·  ' : 'Steam P2P  ·  ') +
      (net.dual ? '2 канала' : 'общий канал') +
      '  ·  ' +
      (net.rtt === null ? 'Проверка связи…' : net.rtt + ' мс')
    : 'Передай код второму игроку.'
  if (pingOnly && page === 'lobby') return label('notice', detail)
  menu('lobby', 'Комната  ·  ' + net.room.code, detail)
  const copy = btn('Скопировать код', async () => {
    if (await api.copy()) copy.textContent = 'Скопировано ✓'
  })
  const players = net.names.map((s, i) => {
    const p = node('div', s || 'Ждём игрока…', 'player')
    p.append(node('small', (i ? 'Красные' : 'Синие') + '  ·  ' + (net.ready[i] ? 'Готов ✓' : 'Не готов')))
    return p
  })
  const select = node('select')
  arenas.forEach((s, i) => select.append(new Option(s, String(i))))
  const choices = [...arenas.keys()]
  if (net.host) for (const e of saved('duel')) choices.push(e.map)
  else if (typeof net.arena === 'object') choices.push(net.arena)
  choices.forEach((m, i) => {
    if (typeof m === 'object') select.append(new Option('★ ' + m.name, String(i)))
  })
  select.value = String(choices.findIndex((m) => JSON.stringify(m) === JSON.stringify(net.arena)))
  select.disabled = !net.host
  select.onchange = () => net.choose(choices[Number(select.value)])
  const ready = btn(net.ready[net.me] ? 'Отменить готовность' : 'Готов', () => net.toggle(), 'gold')
  ready.disabled = !both
  const startBtn = btn(net.host ? 'Старт матча' : 'Стартует хост', () => net.start())
  startBtn.disabled = !net.host || !net.ready.every(Boolean)
  $('options').append(
    row(copy, select),
    gallery(getMap('online', net.arena)),
    row(...players),
    row(ready, startBtn),
  )
}
function start(mode, index) {
  dispose()
  page = 'play'
  const map = getMap(mode, index)
  g = {
    mode,
    index,
    ownMap: typeof index === 'object',
    map,
    online: mode === 'online',
    authority: mode !== 'online' || net.host,
    side: 0,
    n: 0,
    wind: 0,
    phase: 'intro',
    kind: map.ammo[0],
    spent: [0, 0],
    queues: queues(map.ammo),
    score: 0,
    items: map.items,
    names: mode === 'online' ? net.names : ['Синие', 'Красные'],
    particles: new Particles(),
    replica: new Replica(),
    aim: null,
    used: false,
    frame: 0,
    banner: '',
    until: 0,
    serial: 0,
  }
  if (g.authority) {
    world = new World(map, fx)
    g.items = world.list()
  } else g.replica.set(map.items.map((a, id) => ({ ...a, id: id + 1 })))
  show('home', false)
  show('steam', false)
  show('panel', false)
  show('hud', true)
  show('reset', !g.online)
  show('wind', mode !== 'campaign')
  show('ping', g.online)
  view.fit(g, true)
  if (g.authority) turn(0)
  hud()
}
function send(t, d) {
  if (g.online) net.send(t, d, g.n)
}
function sync(unlock = false) {
  g.revision = world.revision
  if (g.online)
    send('FULL_SYNC', {
      unlock,
      lockedSkill: g.lockedSkill,
      used: g.used,
      items: world.list(),
      frame: g.frame,
      score: world.score,
    })
}
function turn(side) {
  world.gravity()
  const wind = g.mode === 'campaign' ? 0 : side ? g.wind : (Math.random() * 2 - 1) * 0.032
  const d = { side, wind, spent: [...g.spent] }
  if (g.online) net.send('TURN_CHANGE', d, g.n + 1)
  begin(d)
}
function begin({ side, wind, spent }) {
  g.n++
  g.side = side
  g.wind = wind
  g.spent = spent
  g.used = false
  g.lockedSkill = false
  g.aim = null
  g.serial = 0
  g.lastAim = 0
  refreshQueue(g.queues[side], spent[side], g.map.ammo)
  g.kind = g.queues[side].order[spent[side] % g.map.ammo.length]
  g.pendingMix = false
  g.unlocked = g.authority
  g.phase = 'intro'
  g.delay = g.n === 1 ? 90 : 53
  g.banner =
    g.mode === 'campaign'
      ? g.n === 1
        ? (g.ownMap ? '' : String(g.index + 1) + '  ·  ') + g.map.name
        : 'Следующий выстрел'
      : 'Ход  ·  ' + g.names[side]
  g.until = performance.now() + g.delay * STEP + 250
  drag = null
  view.focus(g)
}
function mayShuffle(remote = false) {
  if (!g || g.phase !== 'aim' || g.pendingMix || drag?.pull || g.aim || (!remote && !mine())) return false
  const q = g.queues[g.side]
  return performance.now() >= q.until && q.order.length - (g.spent[g.side] % q.order.length) > 1
}
function applyMix(order) {
  const q = g.queues[g.side],
    from = g.spent[g.side] % q.order.length
  if (!legal(q.order, order, from)) return
  q.order = order
  q.until = performance.now() + 5000
  g.kind = order[from]
  g.aim = null
  sound.play('shuffle')
}
function mix(remote = false) {
  if (!mayShuffle(remote)) {
    if (remote) send('SHUFFLE_QUEUE', { denied: true })
    return
  }
  if (!g.authority) {
    g.pendingMix = true
    send('SHUFFLE_QUEUE', { request: true })
    return
  }
  const q = g.queues[g.side]
  applyMix(shuffle(q.order, g.spent[g.side] % q.order.length))
  send('SHUFFLE_QUEUE', { order: q.order })
}
function mixStatus() {
  const q = g.queues[g.side]
  const left = Math.max(0, q.until - performance.now())
  $('mix').disabled = !mayShuffle()
  label('mixText', left ? Math.ceil(left / 1000) + ' с' : g.pendingMix ? 'Ждём…' : 'Перемешать')
  $('mix').style.setProperty('--wait', left / 50 + '%')
}

function mine() {
  return !g.online || net.me === g.side
}
function fx(e) {
  if (e.k !== 'out') {
    if (!['chips', 'frostRed', 'frostBlack'].includes(e.k)) sound.play(e.k, 1, e.hit)
    g.particles.emit(e)
  }
  if (!g.authority && e.id) g.replica.bodies.delete(e.id)
  if (g.authority && g.online) send('FX_EVENT', e)
}
function valid(v) {
  return (
    v &&
    Number.isFinite(v.x) &&
    Number.isFinite(v.y) &&
    Math.hypot(v.x, v.y) <= RADIUS * SPEED + 0.001 &&
    (g.map.twoSided || (g.side ? -v.x : v.x) >= 0)
  )
}
function fired() {
  g.phase = 'fly'
  g.aim = null
  drag = null
  g.spent[g.side]++
  g.banner = ''
  view.manual = false
  sound.launch(g.kind)
}
function fire(v) {
  if (g.phase !== 'aim' || !valid(v) || Math.hypot(v.x, v.y) < 2) return
  if (!g.authority) {
    send('FIRE', v)
    g.phase = 'wait'
    return
  }
  if (!world.fire(g.side, g.kind, v, g.wind)) return
  g.lastDir = Math.sign(v.x)
  fired()
  if (g.online) send('FIRE', { items: world.list(), frame: g.frame })
}
function skill() {
  if (g.lockedSkill || g.used || !['fly', 'wait'].includes(g.phase)) return
  if (!g.authority) {
    send('ABILITY', true)
    g.used = true
    return
  }
  if (world.ability()) {
    g.used = true
    if (g.online) send('ABILITY', { items: world.list(), frame: g.frame })
  }
}
function receive(t, d, n) {
  if (t === 'MATCH_START') return start('online', d)
  if (!g?.online || g.phase === 'end') return
  if (
    !g.authority &&
    t === 'TURN_CHANGE' &&
    n === g.n + 1 &&
    [0, 1].includes(d?.side) &&
    Number.isFinite(d.wind) &&
    Array.isArray(d.spent)
  )
    return begin(d)
  if (n !== g.n) return
  if (t === 'SHUFFLE_QUEUE') {
    if (g.authority) {
      if (g.side === 1 && d?.request === true) mix(true)
    } else if (g.phase === 'aim') {
      g.pendingMix = false
      if (!d?.denied) applyMix(d?.order)
    }
    return
  }
  if (t === 'AIM_PREVIEW' && !mine() && g.phase === 'aim' && d?.seq > g.lastAim && (!d.v || valid(d.v))) {
    g.lastAim = d.seq
    g.aim = d.v
    return
  }
  if (g.authority) {
    if (g.side !== 1) return
    if (t === 'FIRE' && g.phase === 'aim') fire(d)
    if (t === 'ABILITY') skill()
    return
  }
  if (t === 'WORLD_SNAPSHOT' && d) g.replica.push(d)
  if (t === 'FX_EVENT' && d && Number.isFinite(d.x) && Number.isFinite(d.y)) fx(d)
  if (
    ['FIRE', 'ABILITY', 'FULL_SYNC'].includes(t) &&
    Array.isArray(d?.items) &&
    d.items.length <= 540 &&
    d.items.every((b) => b && Number.isFinite(b.x) && Number.isFinite(b.y))
  ) {
    if (t === 'FIRE') fired()
    if (t === 'ABILITY') g.used = true
    if (t === 'FULL_SYNC') {
      g.score = d.score
      if (d.unlock) g.unlocked = true
      g.lockedSkill = !!d.lockedSkill
      if (d.used) g.used = true
    }
    g.replica.set(d.items, d.frame)
    g.items = g.replica.list()
  }
  if (t === 'GAME_OVER' && [0, 1].includes(d)) finish(d)
}
function count(side) {
  return g.items.filter((a) => isPig(a.k) && a.team === side).length
}
function settle() {
  sync()
  if (g.mode === 'campaign') {
    if (!count(1)) return finish(0)
    if (g.spent[0] >= g.map.ammo.length) return finish(1)
    turn(0)
  } else {
    const winner = !count(1 - g.side) ? g.side : !count(g.side) ? 1 - g.side : null
    if (winner !== null) {
      send('GAME_OVER', winner)
      finish(winner)
    } else turn(1 - g.side)
  }
}
function finish(winner) {
  g.phase = 'end'
  drag = null
  view.fit(g)
  g.aim = null
  g.banner = ''
  const camp = g.mode === 'campaign',
    win = camp ? winner === 0 : !g.online || winner === net.me
  sound.play(win ? 'win' : 'loss')
  show('finish', true)
  show('next', camp && win && !resumeEditor)
  label('quit', resumeEditor ? 'В редактор' : 'В меню')
  $('again').disabled = false
  label('again', camp ? 'Ещё раз' : 'Реванш')
  label('next', g.ownMap ? 'К моим уровням' : g.index % 10 === 9 ? 'К уровням' : 'Следующий уровень →')
  label('resultTag', g.map.name)
  label('result', camp ? (win ? 'Победа!' : 'Птицы закончились') : 'Победа • ' + g.names[winner])
  if (camp) {
    const left = g.map.ammo.length - g.spent[0],
      total = g.score + left * 900
    const base = g.map.items.filter((a) => isPig(a.k)).length * 1000
    const stars = win
      ? 1 +
        Number(total >= base + 400) +
        Number(total >= base + Math.max(1400, (g.map.ammo.length - 2) * 820))
      : 0
    label('points', (win ? '★'.repeat(stars) + '☆'.repeat(3 - stars) + '  ·  ' : '') + total + ' очков')
    if (win && !g.ownMap) {
      const old = progress[g.index] || {}
      progress[g.index] = { score: Math.max(total, old.score || 0), stars: Math.max(stars, old.stars || 0) }
      localStorage.setItem('fw-stars', JSON.stringify(progress))
      totals()
      if (g.index === 19) {
        g.finalAt = performance.now() + 2300
        label('next', 'Финал →')
      }
    }
  } else label('points', 'Гарнизон  ' + count(0) + '  :  ' + count(1))
  if (g.online) refreshLobby()
}
function tick() {
  if (g.phase === 'end') return
  g.frame++
  if (g.authority) {
    const ended = world.step()
    if (world.shot?.used) g.used = true
    if (
      world.shot &&
      world.shot.hit !== null &&
      ['drill', 'green', 'yellow'].includes(g.kind) &&
      !g.used &&
      !g.lockedSkill
    ) {
      g.lockedSkill = true
      sync()
    }
    if (!ended && !world.shot && world.time > 90 && world.revision !== g.revision) {
      g.items = world.list()
      g.score = world.score
      if (!count(1) || (g.mode !== 'campaign' && !count(0))) {
        settle()
        return
      }
    }
    if (ended) {
      g.items = world.list()
      g.score = world.score
      settle()
      return
    }
    // При изменении набора тел надёжный пакет добавляет новые объекты или удаляет обломки.
    if (g.revision !== world.revision) sync()
    if (g.online && !(g.frame % 2)) {
      const rows = world.snapshot()
      for (let j = 0; j < rows.length; j += 10)
        send('WORLD_SNAPSHOT', { rows: rows.slice(j, j + 10), frame: g.frame })
    }
  }
  if (g.phase === 'intro' && --g.delay <= 0) {
    if (g.authority) sync(true)
    if (g.unlocked) g.phase = 'aim'
  }
  if (g.online && g.phase === 'aim' && mine() && !(g.frame % 4) && (g.aim || g.clearAim > 0)) {
    send('AIM_PREVIEW', { v: g.aim, seq: ++g.serial })
    if (!g.aim) g.clearAim--
  }
}
function hud() {
  mixStatus()
  const camp = g.mode === 'campaign',
    own = mine(),
    [name, ability] = skills[g.kind]
  const title = camp
    ? (g.ownMap ? '' : g.index + 1 + '  ·  ') + g.map.name + '    ★ ' + g.score
    : 'Синие  ' + count(0) + '    ·    ' + count(1) + '  Красные'
  label('score', title)
  label(
    'bossHealth',
    g.map.boss
      ? (g.map.winter ? 'Ледяной Король  ' : 'Король  ') +
          Math.ceil(g.items.find((a) => a.k === 'king')?.hp || 0) +
          ' / ' +
          (g.map.winter ? winterPigs.king[1] : hp.king) +
          ' HP'
      : '',
  )
  if (!camp)
    label(
      'wind',
      'Ветер  ' + (g.wind >= 0 ? '→' : '←') + '  ' + (Math.abs(g.wind) * 180).toFixed(1) + ' м/с',
    )
  if (g.online) label('ping', net.rtt === null ? '… мс' : net.rtt + ' мс')
  label('banner', performance.now() < g.until ? g.banner : '')
  const ammo = camp
    ? '  ·  Осталось ' + (g.map.ammo.length - g.spent[0])
    : '  ·  ' + g.names[g.side].slice(0, 16)
  label('ammo', name + ammo)
  const hint = !own
    ? 'Ход соперника'
    : g.phase === 'fly'
      ? g.lockedSkill
        ? 'Первое касание · способность недоступна'
        : g.used
          ? 'Способность использована'
          : 'Клик  ·  ' + ability
      : g.phase === 'wait'
        ? 'Выстрел…'
        : camp && g.n === 1
          ? g.map.hint
          : (g.map.twoSided ? 'Стреляй в обе стороны' : 'Тяни ' + (g.side ? 'вправо' : 'влево')) +
            '  ·  В полёте клик для способности «' +
            ability +
            '»'
  label('hint', hint)
  canvas.style.cursor = drag ? 'grabbing' : g.phase === 'fly' && own ? 'crosshair' : 'grab'
}
function endStory() {
  dispose()
  comic(0, 'final')
}
function theme() {
  if (g)
    return g.mode !== 'campaign'
      ? 'duel'
      : g.map.boss
        ? g.map.winter
          ? 'blizzard'
          : 'boss'
        : g.map.winter
          ? 'polar'
          : 'hills'
  if (page === 'comic')
    return comicFrame.kind === 'final' ? (comicFrame.n ? 'cave' : 'polar') : comicFrame.kind
  if (page === 'soon') return 'cave'
  if (page === 'levels') return $('panel').classList.contains('winterMap') ? 'polar' : 'hills'
  if (['workshop', 'edit', 'mine'].includes(page)) return 'studio'
  if (['local', 'lobby', 'online'].includes(page)) return 'duel'
  return 'menu'
}
function frame(t) {
  if (g?.finalAt && t >= g.finalAt) endStory()
  sound.update(theme())
  const dt = Math.max(0, Math.min(150, t - prev))
  prev = t
  if (page === 'edit') {
    drawEditor(dt)
  } else if (g) {
    g.predict = !!drag?.pull && mine() && g.phase === 'aim' && (g.mode !== 'local' || !hideGuide)
    acc += dt
    while (acc >= STEP) {
      acc -= STEP
      tick()
    }
    g.items = g.authority ? world.list() : g.replica.list(t)
    if (g.authority) g.score = world.score
    hud()
    view.draw(g, t, dt / STEP)
  } else {
    view.menu(
      t,
      page === 'levels' && $('panel').classList.contains('winterMap')
        ? 'polar'
        : page === 'comic' && comicFrame.kind === 'hills'
          ? 'hills'
          : page,
    )
    if (page === 'comic')
      drawComic(comicFrame.art, comicFrame.n, Math.max(0, t - comicFrame.start), comicFrame.kind)
    if (page === 'home' && t % 4600 < dt) sound.launch(birds[(Math.floor(t / 4600) + 3) % 8])
    if (page === 'book') for (const { art, k, offset } of portraits) portrait(art, k, t + offset)
  }
  requestAnimationFrame(frame)
}
const pointers = new Map()
let pinch = null
function zoomBy(factor) {
  if (!g) return
  view.manual = true
  const cx = view.w / 2,
    cy = view.h * 0.62,
    p = view.world(cx, cy)
  view.tz = Math.max(view.min, Math.min(view.min * 4, view.tz * factor))
  view.tx = p.x - (cx - view.w / 2) / view.tz
  view.ty = p.y - (cy - view.h * 0.815) / view.tz
  view.clamp(g)
}
canvas.onpointerdown = (e) => {
  if (!g || g.pendingMix || g.phase === 'end') return
  const primary = e.button === 0 || e.pointerType === 'touch'
  if (!primary) return
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
  try {
    canvas.setPointerCapture(e.pointerId)
  } catch {}
  if (pointers.size === 2) {
    if (drag?.pull) {
      g.aim = null
      g.clearAim = 5
    }
    drag = null
    const [a, b] = [...pointers.values()]
    const cx = (a.x + b.x) / 2,
      cy = (a.y + b.y) / 2,
      w = view.world(cx, cy)
    pinch = { dist: Math.hypot(a.x - b.x, a.y - b.y) || 1, tz: view.tz, wx: w.x, wy: w.y }
    return
  }
  if (drag || pinch || pointers.size > 1) return
  const { clientX: x, clientY: y } = e
  if (mine() && ['fly', 'wait'].includes(g.phase) && !g.used) return skill()
  const p = g.map.slings[g.side],
    a = view.screen(p.x, p.y)
  const reach = e.pointerType === 'touch' ? Math.max(64, 70 * view.z) : Math.max(38, 48 * view.z)
  const pull = mine() && g.phase === 'aim' && Math.hypot(x - a.x, y - a.y) < reach
  drag = { pull, x, y, id: e.pointerId, tx: view.x, ty: view.y, last: 0 }
}
canvas.onpointermove = (e) => {
  if (!g) return
  if (pointers.has(e.pointerId)) pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
  if (pinch && pointers.size >= 2) {
    const [a, b] = [...pointers.values()]
    const dist = Math.hypot(a.x - b.x, a.y - b.y) || 1,
      cx = (a.x + b.x) / 2,
      cy = (a.y + b.y) / 2
    view.manual = true
    view.tz = Math.max(view.min, Math.min(view.min * 4, pinch.tz * (dist / pinch.dist)))
    view.tx = pinch.wx - (cx - view.w / 2) / view.tz
    view.ty = pinch.wy - (cy - view.h * 0.815) / view.tz
    view.clamp(g)
    return
  }
  if (!drag || drag.id !== e.pointerId) return
  const dx = (drag.x - e.clientX) / view.z,
    dy = (drag.y - e.clientY) / view.z
  if (drag.pull) {
    g.aim = vector(dx, dy, g.side, g.map.twoSided)
    const r = Math.hypot(g.aim.x, g.aim.y) / SPEED
    if (Math.abs(r - drag.last) > 10) {
      sound.play('draw', r / RADIUS)
      drag.last = r
    }
  } else {
    view.manual = true
    view.tx = drag.tx + dx
    view.ty = drag.ty + dy
    view.clamp(g)
  }
}
function release(e, cancel = false) {
  if (e) {
    pointers.delete(e.pointerId)
    if (pinch && pointers.size < 2) pinch = null
  } else {
    pointers.clear()
    pinch = null
  }
  if (!drag || !g || (e && drag.id !== e.pointerId)) return
  if (drag.pull) {
    const v = g.aim
    g.aim = null
    g.clearAim = 5
    if (v && !cancel) fire(v)
  }
  drag = null
}
canvas.onpointerup = (e) => release(e)
canvas.onpointercancel = (e) => release(e, true)
canvas.onlostpointercapture = (e) => release(e, true)
window.onblur = () => release(null, true)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    release(null, true)
    sound.c?.suspend?.().catch(() => {})
  } else if (sound.music || sound.sfx) {
    sound.c?.resume?.().catch(() => {})
  }
})
canvas.oncontextmenu = (e) => e.preventDefault()
canvas.onwheel = (e) => {
  if (!g || drag) return
  const p = view.world(e.clientX, e.clientY)
  view.manual = true
  view.tz = Math.max(view.min, Math.min(view.min * 4, view.tz * Math.exp(-e.deltaY * 0.001)))
  view.tx = p.x - (e.clientX - view.w / 2) / view.tz
  view.ty = p.y - (e.clientY - view.h * 0.815) / view.tz
  view.clamp(g)
}
window.onresize = () => {
  view.resize()
  if (g) view.fit(g, true)
}
function audioLabel() {
  $('sound').classList.toggle('muted', !sound.sfx && !sound.music)
  $('sound').setAttribute('aria-pressed', String(!$('mixer').hidden))
}
window.addEventListener('pointerdown', () => sound.unlock(), true)
window.addEventListener(
  'click',
  (e) => {
    if (e.target.closest('button')) sound.play('ui')
  },
  true,
)
$('sound').onclick = () => {
  $('mixer').hidden = !$('mixer').hidden
  audioLabel()
}
for (const k of ['music', 'sfx']) {
  const enabled = $(k + 'On'),
    slider = $(k + 'Volume')
  enabled.checked = sound[k]
  slider.value = Math.round(100 * sound[k + 'Volume'])
  enabled.onchange = slider.oninput = () => {
    sound.set(k, enabled.checked, Number(slider.value) / 100)
    if (k === 'sfx') sound.play('ui')
    audioLabel()
  }
}
window.addEventListener(
  'pointerdown',
  (e) => {
    if (!e.target.closest('#mixer,#sound')) {
      $('mixer').hidden = true
      audioLabel()
    }
  },
  true,
)
$('workshop').onclick = workshop
$('campaign').onclick = locations
$('book').onclick = () => bestiary()
$('local').onclick = local
$('online').onclick = () => online()
$('back').onclick = goBack
$('quit').onclick = $('exit').onclick = home
$('mix').onclick = () => mix()
$('fit').onclick = () => view.fit(g)
$('zoomIn').onclick = () => zoomBy(1.28)
$('zoomOut').onclick = () => zoomBy(1 / 1.28)
api.bindBack?.(() => page === 'home')
$('reset').onclick = () => {
  if (g && !g.online) start(g.mode, g.index)
}
$('again').onclick = () => (g.online ? net.rematch() : start(g.mode, g.index))
$('next').onclick = () =>
  g.ownMap
    ? mineList('single')
    : g.index === 19
      ? endStory()
      : g.index % 10 === 9
        ? levelMenu(g.index - 9)
        : start('campaign', g.index + 1)
window.onkeydown = (e) => {
  if (e.ctrlKey && e.shiftKey && e.code === 'KeyU' && !e.repeat && ['home', 'locations'].includes(page)) {
    testPass = !testPass
    locations()
    label('notice', testPass ? 'Тестовый доступ до закрытия игры' : 'Тестовый доступ выключен')
    return
  }
  if (page === 'comic' && !e.repeat && ['ArrowRight', 'Space'].includes(e.code)) {
    e.preventDefault()
    return comic(comicFrame.n + 1, comicFrame.kind)
  }
  if (page === 'edit' && e.code !== 'KeyM') return editorKey(e)
  if (g?.mode === 'local' && e.code === 'KeyH' && !e.repeat) {
    hideGuide = !hideGuide
    g.banner = hideGuide ? 'Прицел скрыт' : 'Прицел включён'
    g.until = performance.now() + 1100
  }
  if (e.code === 'Escape') {
    if (!$('mixer').hidden) {
      $('mixer').hidden = true
      audioLabel()
      return
    }
    if (drag) release(null, true)
    else goBack()
  }
  if (e.target.tagName === 'INPUT' || e.repeat) return
  if (e.code === 'KeyM') {
    const on = !(sound.music || sound.sfx)
    for (const k of ['music', 'sfx']) {
      $(k + 'On').checked = on
      sound.set(k, on, sound[k + 'Volume'])
    }
    audioLabel()
  }
  if (g && e.code === 'KeyR' && !g.online) $('reset').click()
  if (g && e.code === 'KeyF') view.fit(g)
}
window.addEventListener('beforeunload', () => {
  if (net.room) net.close()
  net.off()
  sound.dispose()
  dispose()
})
audioLabel()
sound.unlock()
home()
requestAnimationFrame(frame)
