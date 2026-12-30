import { layout, birds, GROUND_Y } from './levels.js'
export const arenas = [
  'Классические башни',
  'Пороховой форт',
  'Каменные крепости',
  'Ледяной замок',
  'Стальные бункеры',
  'Арена рикошетов',
  'Башни-близнецы',
  'Цитадель хаоса',
]
export const descriptions = [
  'Подбей деревянную стойку, чтобы обрушить верхний этаж.',
  'Попади в бочку у входа. Осколки могут зажечь соседние ящики.',
  'Снеси верхние ярусы навесом или пробей стену Гранитом.',
  'Разбей стеклянную крышу и заставь ледяные опоры скользить.',
  'Сбрось яйцо за щит или верни Листа через заднюю бойницу.',
  'Отрази птицу от батута или сбей настил под валуном.',
  'Подруби одну из башен, чтобы перекосить мост со стражем.',
  'За шлемами стражи скрыты ловушки. Доберись до короля.',
]
export function duel(i) {
  const w = 2460,
    a = layout(w, [
      { x: 590, y: 518 },
      { x: w - 590, y: 518 },
    ])
  const { pig, tnt, floor, box, items } = a
  const roof = (k, x, z, w, h) => items.push({ k, x, y: GROUND_Y - z - h / 3, w, h, triangle: true })
  const rock = (x, z) => items.push({ k: 'boulder', x, y: GROUND_Y - z - 34, r: 34 })
  const barrel = (x, z = 0) => box('barrel', x, z, 40, 60)
  const x = 298
  let z = 0
  switch (i) {
    case 0:
      for (let j = 0; j < 2; j++) {
        pig(x, z, 0)
        z = floor(x, z, 'wood', 'wood')
      }
      pig(446, 0, 0)
      floor(446, 0, 'wood', 'glass', 132, 69)
      break
    case 1:
      for (const q of [204, 392]) {
        pig(q, 0, 0)
        floor(q, 0, 'stone', 'wood', 144, 82)
      }
      tnt(298)
      barrel(492)
      tnt(104)
      box('wood', 298, 104, 306, 24)
      pig(298, 128, 0)
      floor(298, 128, 'glass', 'wood')
      barrel(400, 128)
      break
    case 2:
      for (let n = 0; n < 3; n++) {
        pig(x, z, 0)
        z = floor(x, z, n === 1 ? 'wood' : 'stone', 'stone', 164, 92, 24)
      }
      for (const q of [244, 352]) box('stone', q, z, 34, 34)
      box('steel', 444, 0, 50, 142)
      break
    case 3:
      for (const q of [180, 392]) {
        z = floor(q, 0, 'ice', 'ice', 192, 104, 28)
        pig(q, 0, 0)
        z = floor(q, z, 'glass', 'ice', 146, 68, 20)
        pig(q, 132, 0)
        roof('glass', q, z, 148, 76)
      }
      box('ice', 286, 0, 28, 28)
      break
    case 4:
      for (const q of [173, 388]) {
        box('steel', q + 70, 0, 32, 138)
        box('steel', q - 70, 0, 32, 76)
        box('steel', q + 62, 138, 82, 20)
        pig(q, 0, 0, 'guard')
        box('stone', q - 70, 76, 32, 32)
      }
      pig(280, 0, 0)
      break
    case 5:
      for (const q of [157, 344]) {
        z = floor(q, 0, 'glass', 'wood', 158, 146, 20)
        pig(q, 0, 0)
        rock(q, z)
        for (const s of [-1, 1]) box('wood', q + 44 * s, z, 20, 30)
      }
      box('rubber', 478, 0, 94, 34)
      box('rubber', 250, 0, 38, 84)
      break
    case 6:
      for (const q of [144, 416]) {
        z = 0
        for (const k of ['stone', 'wood', 'glass']) {
          if (k !== 'wood') pig(q, z, 0)
          z = floor(q, z, k, 'wood', 144, 78, 22)
        }
      }
      box('wood', 280, z, 400, 22)
      pig(280, z + 22, 0, 'guard')
      break
    case 7:
      for (const q of [170, 396]) {
        z = floor(q, 0, 'stone', 'wood', 176, 96, 24)
        pig(q, 0, 0, 'guard')
        z = floor(q, z, 'ice', 'stone', 158, 86, 22)
        barrel(q, 120)
      }
      tnt(283)
      box('wood', 283, z, 372, 24)
      pig(283, z + 24, 0, 'king')
      for (const q of [140, 426]) box('steel', q, z + 24, 44, 44)
      box('rubber', 508, 0, 38, 80)
      break
    default:
      throw Error('Неизвестная арена')
  }
  // Обе стороны получают одинаковые координаты относительно своей границы.
  items.push(...items.map((b) => ({ ...b, x: w - b.x, ...(b.team === 0 ? { team: 1 } : {}) })))
  const first = [0, 0, 6, 2, 4, 5, 7, 3][i]
  return {
    ...a,
    name: arenas[i],
    hint: descriptions[i],
    ammo: [...birds.slice(first), ...birds.slice(0, first)],
  }
}
