import { birds, GROUND_Y, birdSize } from './levels.js'
import { RADIUS, air, hp, isPig, dots, SPEED } from './physics.js'
const ink = '#1c120c',
  tau = Math.PI * 2
let c
function fill(color, edge, width = 2) {
  if (color) {
    c.fillStyle = color
    c.fill()
  }
  if (edge) {
    c.strokeStyle = edge
    c.lineWidth = width
    c.stroke()
  }
}
function oval(x, y, a, b, col, e, w) {
  c.beginPath()
  c.ellipse(x, y, a, b, 0, 0, tau)
  fill(col, e, w)
}
function box(x, y, w, h, r, col, e, l) {
  c.beginPath()
  c.roundRect(x, y, w, h, r)
  fill(col, e, l)
}
function poly(p, col, e, w) {
  c.beginPath()
  c.moveTo(p[0], p[1])
  for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1])
  if (col) c.closePath()
  fill(col, e, w)
}
function grad(y, z, ...colors) {
  const g = c.createLinearGradient(0, y, 0, z)
  colors.forEach((a, i) => g.addColorStop(i / (colors.length - 1), a))
  return g
}
const tint = {
  frostRed: ['#7ef3ff', '#207ef3', '#132eac'],
  frostHeavy: ['#edffff', '#7adcf6', '#3871bb'],
  frostBlack: ['#fff', '#e7f7ff', '#76a8cd'],
  drill: ['#ffcc80', '#c47a35', '#6c291c'],
  heavy: ['#f45b57', '#b41c37', '#751538'],
  orange: ['#ffe761', '#ff9022', '#d74a1a'],
  white: ['#ffffff', '#fffbe2', '#a4c5d3'],
  green: ['#d8ff64', '#67c94b', '#288450'],
  red: ['#ff9568', '#f34536', '#a21d36'],
  yellow: ['#ffff87', '#ffbf10', '#e4641c'],
  blue: ['#87faff', '#13baf7', '#3465bf'],
  black: ['#8290ae', '#364260', '#172338'],
}
// Портреты дозорных. Контур задан относительно центра тела в локальных единицах.
const paths = new Map()
function curve(path, color, edge = ink, width = 2.2) {
  if (!paths.has(path)) paths.set(path, new Path2D(path))
  const p = paths.get(path)
  if (color) {
    c.fillStyle = color
    c.fill(p)
  }
  if (edge) {
    c.lineWidth = width
    c.strokeStyle = edge
    c.stroke(p)
  }
  return p
}
const forms = {
  red: [
    'M-32 4C-32-16-20-31-1-31C18-31 32-18 32 2C32 21 19 31-1 31C-20 31-32 21-32 4Z',
    'M-17-24Q-40-40-29-44Q-22-47-11-36Q-21-54-7-50Q2-47 5-25Z',
    'M-26-4Q-53-25-50-12L-44-3Q-59-5-52 5L-30 13Z',
  ],
  yellow: [
    'M-36 17Q-35 8-7-34Q-2-42 4-34L35 16Q41 26 28 28L-23 28Q-40 28-36 17Z',
    'M-5-28L-25-34L-15-37L-27-45Q-10-45-5-38L10-49L7-38L18-43L4-29Z',
    'M-28 14L-54-2L-49 12L-57 15L-32 23Z',
  ],
  blue: [
    'M-32-1C-30-22-18-29 1-29C22-29 33-14 32 4C30 25 17 31 0 30Q-34 29-32-1Z',
    'M-13-25Q-24-41-15-41L-7-34Q-6-49 2-43L0-32Q13-42 12-35L4-25Z',
    'M-27-3Q-55-10-45 0L-38 3Q-50 13-38 13L-26 9Z',
  ],
  black: [
    'M-33 7C-33-6-24-8-23-21C-22-36 17-38 21-21C24-9 34-5 34 10Q34 34 0 32Q-33 34-33 7Z',
    'M-10-27L-10-35L8-35L8-27Z',
    'M-25 1L-44-13L-43 0L-51 0L-45 11L-28 15Z',
  ],
  white: [
    'M-27 9C-27-11-15-40 0-40C18-40 28-8 28 10Q28 37 0 37Q-27 37-27 9Z',
    'M-8-35Q-23-50-12-49L-5-44Q-3-56 1-51L6-37Z',
    'M-21 6C-41-9-45 5-34 8Q-47 20-24 18Z',
  ],
  green: [
    'M-39 1Q-32-29 2-27C23-27 31-13 30 1C29 18 11 27-9 26Q-34 26-39 1Z',
    'M-21-18L-34-32L-15-29L-26-45Q-5-39 0-28L6-39L9-24Z',
    'M-30-8L-63-17L-56-4L-68 1L-41 6L-45 15L-27 10Z',
  ],
  heavy: [
    'M-35 2Q-32-28-12-28L9-28Q30-27 35 1Q41 29 11 29L-13 29Q-40 29-35 2Z',
    'M-21-23Q-35-37-33-42L-14-37L-21-51Q-3-51 3-36L12-43L11-26Z',
    'M-29-4L-45-14L-47-6L-53-9L-52 2L-45 6L-48 14L-30 12Z',
  ],
  orange: [
    'M-30-1C-27-21-14-30 1-30Q30-29 31 0Q32 31 1 31Q-32 31-30-1Z',
    'M-15-22L-24-39L-17-43L-9-33L-8-51L0-50L3-32L12-42L16-37L9-24Z',
    'M-25 0L-41-12L-38 0L-46 6L-26 12Z',
  ],
}
function crystal(x, y, r, color = '#e4ffff', w = 1.5) {
  c.save()
  c.translate(x, y)
  for (let i = 0; i < 6; i++) {
    c.rotate(Math.PI / 3)
    poly([0, 0, r, 0, r * 0.62, 0, r * 0.81, r * 0.24], null, color, w)
    poly([r * 0.62, 0, r * 0.81, -r * 0.24], null, color, w)
  }
  c.restore()
}
function pecker(x, y, r, dir, rot, pose, angry) {
  const t = pose.time || 0,
    beat = pose.drilling ? Math.sin(t * 0.09) : 0
  c.save()
  c.translate(x, y)
  c.rotate(rot)
  c.scale((dir * r) / 32, r / 32)
  c.lineJoin = c.lineCap = 'round'
  curve('M-23 14L-53 9L-47 16L-58 24L-21 22Z', '#213348')
  curve(
    'M-30 5Q-31-20-7-29Q23-42 29-17Q34 2 22 11Q12 37-13 32Q-33 30-30 5Z',
    grad(-30, 34, '#17233e', '#31394b', '#131c30'),
  )
  curve('M-1-13C30-28 36 2 20 12L0 23Q-16 13-1-13Z', '#ffeed2')
  curve('M-31 4Q-13 11 24 6L29 25Q9 39-20 30Q-33 26-31 4Z', grad(4, 35, '#c78244', '#74381e'))
  poly([10, 10, 14, 31], null, '#371e18', 2.5)
  for (const y of [16, 24]) oval(7, y, 2.2, 2.2, '#ffc743', ink, 1)
  curve('M-29 0Q-9 7 24 2L27 11Q2 20-29 10Z', '#e3c296')
  c.save()
  c.translate(-13, 13)
  c.rotate(pose.point ? -2.64 : pose.flight ? 0.55 * Math.sin(t * 0.03) : -0.3)
  curve('M7 0Q5-15-12-12L-31 0L-19 1L-26 6Q-3 14 7 0Z', '#7e452c')
  poly([-13, -6, -24, 1], null, '#efa959', 2)
  c.restore()
  for (const a of [-1, 1]) {
    const xx = 12 + 9 * a
    oval(xx, -6, 8.8, t % 3250 > 3130 ? 1 : 10, 'white', ink, 2.2)
    if (t % 3250 < 3131) {
      oval(xx + 3, -6, 4, 6, ink)
      oval(xx + 4, -8, 1.5, 1.5, 'white')
    }
    poly([xx - 8 * a, -12, xx + 8 * a, angry ? -18 : -15], null, ink, 3)
  }
  c.save()
  c.translate(beat * 6, 0)
  curve('M13 2L21-2L65 4L22 10Z', grad(0, 10, '#ffe991', '#cd7532', '#703416'))
  poly([18, 4, 57, 4], null, ink, 1.5)
  c.restore()
  curve(
    'M-33-9Q-40-35-12-35Q9-45 26-24L23-15L-15-14L-14 1Q-30 12-33-9Z',
    grad(-34, 3, '#cd8a51', '#69371e'),
  )
  curve('M-22-29Q-43-45-30-48L-10-39L-21-57Q4-53 9-32Z', '#e33b26')
  curve('M-15-27Q-7-33 1-29Q18-34 26-26Q34-27 31-17Q14-13-11-16Z', '#ffdfab')
  oval(-24, -8, 11, 14, '#dfb883', ink, 2.2)
  oval(-22, -6, 6, 9, '#83604a')
  crystal(9, -23, 5, '#9f4423', 1.45)
  c.restore()
}
function winterKit(k) {
  if (k === 'black') {
    curve(
      'M-25-16Q-31-25-19-29Q-16-40-6-36Q-1-42 8-36Q23-35 25-19L19-20Q16-11 12-20Q7-15 1-23Q-9-17-15-20L-19-12Z',
      '#fff',
      '#406b91',
      1.7,
    )
    oval(10, -51, 5, 6, '#27dfff', '#2854b1', 1)
    oval(10, -52, 2.5, 4, 'white')
  } else {
    poly(
      [-15, -28, -16, -39, -9, -35, -3, -47, 2, -36, 10, -39, 6, -29],
      grad(-47, -26, '#fff', '#43ceed'),
      '#133b69',
      1.5,
    )
    for (const a of [-1, 1]) poly([10, -12, 10 + 19 * a, -20, 10 + 17 * a, -16], null, '#e5ffff', 2.6)
  }
  crystal(-18, 4, 7, '#edffff', 1.6)
  crystal(-8, 20, 4.4, '#a9eaff', 1.5)
}
function winterHat(k) {
  if (k === 'minion') {
    curve('M-21-13Q-15-37 5-31Q19-29 22-14Z', '#f0594b')
    oval(4, -34, 6, 6, '#fff3e2', ink, 2)
    box(-24, -19, 48, 7, 3, '#ffd46c', ink, 1.5)
    curve('M-20 14Q0 24 19 14L17 21L27 27L17 31L10 23Q-7 28-20 21Z', '#de5049')
  } else if (k === 'pig') {
    curve('M-22 5Q-34 2-27-16Q-28-35 6-30Q29-31 27-12L27 4L20 4L18-14L-19-14Z', '#95532d')
    box(-21, -26, 42, 12, 5, '#e5bf8a', ink, 2)
    crystal(0, -20, 5, ink, 1.3)
  } else if (k === 'guard') {
    for (const d of [-1, 1]) {
      c.save()
      c.scale(d, 1)
      curve('M13-22Q29-18 31-37Q42-15 19-10Z', '#e2fbff')
      c.restore()
    }
    curve('M-23-14Q-21-34-1-33Q23-33 23-14Z', grad(-34, -13, '#cbfaff', '#218cbb'))
    box(-24, -18, 48, 6, 3, '#eafaff', ink, 1.5)
    curve('M-22 6L-9 16L0 17L10 15L22 5L17 23L13 20L6 31L4 26L-3 34L-10 24L-14 27Z', '#b4e9ff')
  } else {
    curve('M-20 9L-33 26L-16 22L0 29L17 22L33 26L21 8Q0 29-20 9Z', '#4c64ac')
    for (let i = -3; i <= 3; i++) oval(i * 7, 23 - i * i, 5, 4, '#fff', '#6690ad', 1.2)
    curve('M-19-15L-23-37L-10-28L0-46L11-27L23-37L18-15Z', grad(-40, -15, 'white', '#69eeff', '#1a7cca'))
    crystal(0, -27, 8, 'white', 2)
  }
}
function polarBlock(a) {
  const { k, w, h, r } = a
  if (k === 'snowball' || (k === 'ice' && r)) {
    oval(0, 0, r, r, grad(-r, r, '#ffffff', '#a1e8ff', '#428fcc'), '#1b496c', 3)
    oval(-r * 0.32, -r * 0.5, r * 0.37, r * 0.16, '#fff')
    crystal(4, 5, r * 0.58, '#ffffff', 2.8)
    return true
  }
  if (k === 'icicle' || a.spike) {
    poly(
      [-w / 2, -h / 3, w / 2, -h / 3, 0, (2 * h) / 3],
      grad(-h / 3, (2 * h) / 3, '#2089de', '#befcff', '#fff'),
      '#234977',
      2,
    )
    poly([-w * 0.3, -h * 0.22, 0, h * 0.38], null, 'white', 3)
    return true
  }
  const colors = {
    fir: ['#b07952', '#603b2d', '#362033'],
    snow: ['#fff', '#edfaff', '#bce1f9'],
    cryo: ['#80f0ff', '#2197cf', '#29528f'],
    reinforced: ['#86c2d5', '#406b80', '#304459'],
    thick: ['#5ac3ff', '#277cc9', '#234893'],
    ramp: ['#bbecf4', '#1488ac', '#365973'],
  }[k]
  if (!colors) return false
  box(
    -w / 2,
    -h / 2,
    w,
    h,
    k === 'snow' ? 8 : 3,
    grad(-h / 2, h / 2, ...colors),
    k === 'snow' ? '#8cbddd' : ink,
    2,
  )
  if (k === 'cryo') {
    for (const d of [-1, 1]) box(-w / 2, d * h * 0.34 - 4, w, 8, 2, '#344259', ink, 1.5)
    crystal(0, 0, 14, '#ffffff', 2.3)
  } else if (k === 'ramp') {
    for (let i = -1; i <= 1; i++)
      poly(
        [i * 16 - 6, 7, i * 16 + 6, -6, i * 16 - 3, -6, i * 16 + 6, -6, i * 16 + 6, 3],
        null,
        '#ffdd52',
        3.8,
      )
  } else {
    c.save()
    if (h > w) c.rotate(-Math.PI / 2)
    const W = Math.max(w, h),
      H = Math.min(w, h)
    if (k === 'snow') {
      for (let j = -W / 2 + 10; j < W / 2; j += 19) oval(j, -H / 2 + 3, 10, 6, '#fff')
      for (let j = -W / 2 + 13; j < W / 2; j += 19) oval(j, H * 0.2 + Math.sin(j) * 4, 2, 1.6, '#a5cde8')
    } else if (k === 'thick') {
      for (let i = -W / 2 + 4; i < W / 2 - 16; i += 29)
        poly([i, H * 0.38, i + 11, -H * 0.38, i + 18, -H * 0.38, i + 6, H * 0.38], '#abffff80')
    } else {
      for (let i = -1; i <= 1; i++)
        poly(
          [-W * 0.46, i * H * 0.26, -W * 0.06, i * H * 0.26 + 2, W * 0.43, i * H * 0.26],
          null,
          '#24182677',
          2,
        )
      if (k === 'reinforced')
        for (const d of [-1, 1]) {
          box(d * (W * 0.5 - 12) - 6, -H / 2, 12, H, 2, '#809799', ink, 1.5)
          oval(d * (W * 0.5 - 12), 0, 3, 3, '#dceafb', ink, 1)
        }
    }
    c.restore()
    box(-w / 2 + 1, -h / 2, w - 2, 4, 2, '#ecffff')
  }
  if (a.hp < hp[k] * 0.6) poly([-w * 0.2, -h * 0.5, w * 0.18, 0, -w * 0.14, h * 0.5], null, '#2d4152', 2)
  return true
}
function spruce(x, y, s) {
  c.save()
  c.translate(x, y)
  c.scale(s, s)
  box(-6, -33, 12, 35, 3, '#392d4d')
  for (let i = 0; i < 3; i++) {
    c.save()
    c.translate(0, -i * 32)
    c.scale(1 - i * 0.2, 1)
    curve(
      'M-48-13Q-22-44 0-90Q22-44 48-13L16-20L10-11L-14-17L-26-12L-29-18Z',
      grad(-86, -13, '#327797', '#16385c'),
      '#173450',
      2,
    )
    curve(
      'M-44-22Q-14-60 0-92Q11-63 43-23L19-32L22-26L4-34L-6-27L-19-33Z',
      grad(-89, -22, 'white', '#95d8ef'),
      null,
    )
    c.restore()
  }
  c.restore()
}
function snowfall(w, h, t, stormy) {
  const speed = stormy ? 0.31 : 0.055
  for (let i = 0; i < (stormy ? 230 : 135); i++) {
    const v = 0.56 + (i % 5) * 0.16
    const x = ((i * 1051 + t * speed * v) % (w + 84)) - 42
    const y = ((i * 257 + t * 0.073 * v) % (h + 12)) - 6
    if (stormy && i % 3 === 0) poly([x, y, x - 26 * v, y - 6], null, '#deffff69', 1.6)
    else oval(x, y, v * 1.8, v * 1.8, i % 3 ? '#f6ffff9c' : '#fff')
  }
}
function glacier(w, h, t, cam, final = false) {
  c.save()
  const s = h / 800,
    W = w / s
  c.scale(s, s)
  c.fillStyle = grad(
    0,
    790,
    ...(final
      ? ['#0c1530', '#224467', '#5397ba', '#d7f1ff']
      : ['#102953', '#215e8e', '#75d2e3', '#def4ff']),
  )
  c.fillRect(0, 0, W, 800)
  for (let j = 0; j < 90; j++)
    oval(
      (j * 373 + W * 4 - cam * 0.015) % W,
      11 + ((j * 47) % 375),
      1 + (j % 3) * 0.4,
      1 + (j % 3) * 0.4,
      '#cefcffaf',
    )
  for (let i = 0; i < 2; i++) {
    c.beginPath()
    for (let x = -10; x < W + 30; x += 12) {
      const y = 160 + Math.sin(x * 0.005 + t * 0.00042 + i) * 81 + Math.cos(x * 0.008 + i) * 46 + i * 82
      c.lineTo(x, y)
    }
    c.lineTo(W + 30, -10)
    c.lineTo(-10, -10)
    c.closePath()
    c.fillStyle = grad(0, 340, '#56ffd100', '#5bfed655', i ? '#a2ffff19' : '#68ffd67a')
    c.fill()
  }
  const moon = W * 0.78 - cam * 0.028
  for (const r of [104, 83, 62]) oval(moon, 173, r, r, r === 62 ? '#f9ffff' : '#a1eff632')
  for (let i = -1; i <= W / 270 + 2; i++)
    peak(i * 270 - ((cam * 0.08) % 270), 264 + 85 * Math.sin(i * 5 + 1), 1.55, false, true)
  for (let i = 0; i < 2; i++) {
    const v = i ? 0.22 : 0.13
    for (let j = -2; j < W / 71 + 4; j++)
      pine(j * 71 - ((cam * v) % 71), 645, 1 + i * 0.35 + 0.38 * Math.cos(3 * j), i ? '#214966' : '#376487')
  }
  if (final) {
    for (let i = -1; i < W / 144 + 1; i++) {
      const x = i * 144 - ((cam * 0.15) % 144),
        y = 326 + 81 * Math.sin(i * 1.44)
      box(x - 41, y, 82, 400, 0, '#17334e')
      poly([x - 55, y, x, y - 119, x + 55, y], '#102941')
      poly([x - 46, y - 6, x, y - 119, x + 8, y - 50, x - 16, y - 28], '#77b3d4')
      for (const a of [-14, 14]) box(x + a - 4, y + 20, 9, 26, 4, '#7fefff')
    }
    if (t % 6170 < 135) {
      poly([W * 0.42, 0, W * 0.35, 139, W * 0.39, 112, W * 0.32, 339], null, 'white', 5)
      c.fillStyle = '#d9ffff30'
      c.fillRect(0, 0, W, 800)
    }
  }
  oval(0.4 * W, 820, 1.4 * W, 260, '#c2e6f5')
  for (let i = -1; i < W / 165 + 2; i++)
    spruce(i * 165 - ((cam * 0.36) % 165), 655, 1.05 + 0.38 * Math.cos(i * 31))
  oval(0.6 * W, 809, W * 1.4, 195, '#e2f6ff')
  c.restore()
  snowfall(w, h, t, final)
}
function lake(w) {
  const y = GROUND_Y
  box(-1800, y, w + 3600, 2400, 0, grad(y, y + 178, '#deffff', '#62bcdc', '#205884', '#103764'))
  for (let x = -900; x < w + 900; x += 96) {
    poly([x, y, x + 84, y, x + 31, y + 17, x + 12, y + 67], '#ceffff72')
    poly([x + 30, y + 40, x + 63, y + 69, x + 33, y + 100, x + 61, y + 114], null, '#85c4e886', 3)
  }
  box(-1800, y, w + 3600, 6, 0, '#f2ffff')
}
function halo(x, y, r, color) {
  const glow = c.createRadialGradient(x, y, 0, x, y, r)
  glow.addColorStop(0, color)
  glow.addColorStop(1, '#b663ff00')
  oval(x, y, r, r, glow)
}
function amethyst(x, y, r, a, t) {
  c.save()
  c.translate(x, y)
  c.rotate(a)
  c.scale(r, r)
  halo(0, -42, 79, '#e690ffbe')
  poly(
    [-19, 0, -24, -67, -4, -105, 19, -82, 26, -15, 12, 0],
    grad(-108, 0, '#fff2ff', '#ba67ff', '#5821b3', '#251248'),
    '#301345',
    2,
  )
  poly([-24, -67, -4, -105, -6, -66, 4, -5, -17, -7], '#eedafe99')
  poly([-6, -66, 19, -82, 26, -15, 5, -4], '#600b9f99')
  poly([-24, -67, -6, -66, 19, -82], null, '#ffd5ff', 2)
  poly([-6, -66, 3, -6], null, '#cf90ff', 2)
  if (Math.sin(x + t * 0.003) > 0.2) crystal(-7, -73, 7, '#fff', 1.6)
  c.restore()
}
// Общая сцена шахты в координатах холста. Рельсы сходятся в центре кадра.
function cave(w, h, t, cart = true) {
  c.save()
  c.fillStyle = grad(0, h, '#100d26', '#34205d', '#100a21')
  c.fillRect(0, 0, w, h)
  c.translate(w / 2, h * 0.46)
  const s = Math.min(w / 360, h / 370)
  c.scale(s, s)
  halo(0, -25, 172, '#b56dfc')
  for (let d of [-1, 1]) {
    c.save()
    c.scale(d, 1)
    for (let j = 4; j >= 1; j--) {
      c.save()
      c.scale(j * 0.57, j * 0.57)
      poly(
        [18, 23, 26, -30, 9, -48, -4, -61, -40, -130, 570, -270, 570, 135, 55, 75],
        ['', '#130f2a', '#231645', '#37255d', '#261642'][j],
      )
      poly([22, -4, 33, -28, 26, -23, 37, -52, 18, -49, 55, -73, 50, -16], '#8050aa44')
      c.restore()
    }
    for (let i = 0; i < 11; i++) {
      const x = i * 37 + 25,
        y = -128 - 68 * Math.sin(i * 13 + d)
      poly([x - 80, -250, x + 90, -250, x + 23, y - 63, x, y, x - 22, y - 70], '#140f29')
    }
    c.restore()
  }
  box(-580, 7, 1160, 290, 0, grad(0, 180, '#18132f', '#553872', '#251638'))
  for (let i = 1; i < 14; i++) {
    const y = 8 + i * i * 1.51,
      w = 13 + y * 0.91
    poly([-w, y, w, y, w + 6, y + y * 0.11, -w - 6, y + y * 0.11], '#82516a', '#201327', 2)
  }
  for (const d of [-1, 1]) {
    poly([d * 10, 6, d * 231, 300], null, '#130f26', 11)
    poly([d * 10, 6, d * 231, 300], null, '#93829a', 6)
    poly([d * 11, 6, d * 232, 300], null, '#e8cfe9', 1.7)
    for (let i = 0; i < 11; i++) {
      const x = d * (64 + i * 36),
        y = 19 + i * 19 + 18 * Math.sin(i * 9 + d)
      amethyst(x, y, 0.25 + 0.115 * i, d * (0.12 + 0.46 * Math.cos(i * 13)), t)
      if (i % 2) amethyst(x, -136 - 20 * i, 0.35 + 0.12 * i, Math.PI + 0.34 * d, t)
    }
    amethyst(d * 154, 145, 1.29, d * -0.32, t)
    amethyst(d * 113, 176, 0.79, d * 0.34, t)
  }
  if (cart) {
    const reveal = cart === 'tease' ? Math.max(0.14, Math.min(1, t / 980)) : 1
    c.save()
    c.translate(0, 12 + 97 * reveal)
    c.scale(reveal, reveal)
    halo(0, -91, 124, '#ffbaef')
    for (const d of [-1, 1]) {
      oval(43 * d, -3, 15, 16, '#1a1625', ink, 3)
      oval(43 * d, -3, 8, 8, '#7b7893', '#43304c', 3)
      oval(43 * d, -3, 3, 3, '#c6b8c8')
    }
    const dark = '#0c0917'
    oval(-2, -78, 47, 45, dark)
    poly([-27, -71, -65, -90, -56, -74, -70, -70, -28, -57], dark)
    poly([30, -94, 70, -77, 33, -66], dark)
    curve('M-47-98Q-44-144 2-142Q38-141 42-99Z', grad(-141, -96, '#705062', '#281827'), dark, 4)
    curve('M-14-137Q-4-130-9-102', null, '#a27673', 5)
    box(-53, -107, 106, 11, 5, '#67414d', dark, 4)
    const lamp = cart !== 'tease' || t > 630
    oval(18, -116, 15, 16, lamp ? '#ffdc68' : '#373245', dark, 4)
    if (lamp) {
      c.save()
      c.translate(18, -116)
      c.rotate(0.15 * Math.sin(t * 0.003))
      const beam = c.createLinearGradient(0, 0, 235, 0)
      beam.addColorStop(0, '#fff9adb9')
      beam.addColorStop(1, '#ffc25500')
      poly([0, -6, 270, -117, 270, 34, 0, 6], beam)
      halo(0, 0, 51, '#ffca40')
      oval(0, 0, 9, 10, '#ffffdc')
      c.restore()
    }
    poly([-67, -58, 67, -58, 52, -9, -52, -9], grad(-60, -4, '#8e7d9a', '#31283e'), dark, 4)
    box(-73, -63, 146, 12, 4, '#ad8ca5', dark, 3)
    for (const d of [-1, 1]) for (const y of [-42, -21]) oval(45 * d, y, 3, 3, '#d6b3b5', dark, 1.4)
    poly([-10, -42, 0, -49, 11, -42, 0, -17], '#d298fc', dark, 2)
    c.restore()
  }
  c.restore()
}
export function grotto(canvas) {
  const prev = c
  c = canvas.getContext('2d')
  cave(canvas.width, canvas.height, 750)
  c = prev
}
function greenScene(n, t) {
  scenery(1200, 500, t, 0, true)
  const u = Math.min(1, t / 1600)
  if (n === 3) {
    for (let i = 0; i < 3; i++) tower(915 + i * 100, 268, 1 - (i % 2) * 0.23)
    pig({ x: 920, y: 213, k: 'builder', r: 27 })
    oval(1008, 225, 18, 25, '#fff5d6', ink, 2)
  }
  oval(632, 657, 968, 435, '#569734')
  oval(536, 681, 967, 433, grad(255, 480, '#cff053', '#79c12f', '#4b891e'))
  for (let i = 0; i < 16; i++) wildflowers(i * 87, 413 + 52 * Math.sin(i * 35), 0.78)
  if (n < 3) {
    bush(1034, 311, 1.6)
    bush(1129, 345, 1.25)
    if (n === 1) pig({ k: 'builder', x: 1034, y: 293 - u * 56, r: 45 })
    const x = 569
    oval(x, 373, 158, 46, '#985021', ink, 5)
    oval(x, 353, 136, 37, '#5f331c', ink, 4)
    if (n === 0) {
      c.save()
      c.translate(x - (n ? u * 342 : 0), 301 - (n ? Math.sin(u * Math.PI) * 87 : 0))
      c.rotate(n ? -u * 2 : 0)
      oval(0, 0, 50, 69, grad(-68, 63, '#fff', '#fff0c5', '#d3a068'), ink, 5)
      for (let j = 0; j < 6; j++) oval(Math.sin(j * 27) * 29, 11 + j * 7, 4, 5, '#c49359')
      c.restore()
    }
    for (let i = -7; i < 8; i++)
      poly(
        [
          x + i * 18 - 22,
          369 - i * i * 0.14,
          x + i * 18 + 23,
          401 - i * i * 0.34,
          x + i * 18 + 41,
          367 - i * i * 0.21,
        ],
        '#e19a36',
        '#703619',
        3,
      )
  }
  const crew = ['heavy', 'white', 'red', 'yellow', 'black']
  const xs = n === 3 ? [142, 352, 515, 667, 828] : n === 2 ? [343, 801, 115, 585, 1040] : [299, 813]
  xs.forEach((x, i) => {
    const k = crew[i],
      r = birdSize(k) * (n === 3 ? 2.85 : 3.47)
    if (n === 3) x += 132 * u
    const y = (i === 3 && n === 2 ? 222 : 397) - r - (n === 3 ? Math.abs(Math.sin(t * 0.01 + i)) * 56 : 0)
    oval(x, 402, r, 13, '#26540b55')
    bird(k, x, y, r, n === 3 || n === 1 || x < 569 ? 1 : -1, n === 3 ? -0.1 : 0, n >= 2, {
      time: t + i * 315,
      waiting: true,
    })
    if (n === 2 && i < 2)
      poly([x - 11, y - r - 24, x - 18, y - r - 74, x + 10, y - r - 74, x + 5, y - r - 24], '#f63', ink, 3)
  })
  if (n === 1) {
    pig({ k: 'minion', x: 491 - 350 * u, y: 358, r: 62 })
    oval(569 - u * 342, 301 - Math.sin(u * Math.PI) * 87, 50, 66, '#fff5cc', ink, 5)
    bush(21, 433, 1.38)
  }
  bush(1182, 513, 1.46)
}
function lastScene(n, t) {
  const u = Math.min(1, t / 2200)
  const crew = ['frostHeavy', 'frostRed', 'frostBlack', 'blue']
  if (n === 0) {
    glacier(1200, 500, t, 0, false)
    for (let j = 0; j < 12; j++) {
      c.save()
      c.translate(40 + 45 * j, 265)
      c.rotate(Math.sin(j * 436) * 0.66)
      box(-26, -50, 52, 93, 4, '#548cb8', '#1a4066', 3)
      box(-27, -55, 54, 11, 5, '#d6faff')
      c.restore()
    }
    poly([744, 437, 933, 78, 1030, 38, 1200, 211, 1200, 500], '#779cc8')
    poly([816, 451, 961, 117, 1054, 244, 1140, 455], '#191732')
    oval(580, 582, 954, 239, '#e5fbff')
    crew.forEach((k, i) =>
      bird(k, 140 + 190 * i, 409 - birdSize(k) * 2.8, 2.8 * birdSize(k), 1, 0, false, {
        time: t + i * 912,
        smile: true,
      }),
    )
    bird('drill', 928, 305, 84, -1, 0, false, { time: t, flight: true })
    snowfall(1200, 500, t, false)
  } else if (n === 1) {
    box(0, 0, 1200, 500, 0, grad(0, 500, '#85cfee', '#18304e', '#120c26', '#5f267d'))
    halo(600, 520, 367, '#ec8dff')
    for (const d of [-1, 1]) {
      c.save()
      c.translate(600, 0)
      c.scale(d, 1)
      poly([600, 0, 205, 0, 177, 111, 294, 182, 231, 238, 292, 398, 189, 500, 600, 500], '#19203c')
      box(244, 0, 64, 500, 5, '#6a3b36', ink, 6)
      for (let i = 0; i < 3; i++) amethyst(292 + i * 110, 495 - i * 99, 0.89, -0.44, t)
      c.restore()
    }
    box(251, 24, 698, 58, 8, '#935234', ink, 5)
    for (let j = 0; j < 4; j++) box(569 + j * 16, 18, 16, 72, 8, '#ffda86', ink, 3)
    poly([602, 71, 602, 524], null, ink, 17)
    poly([602, 71, 602, 524], null, '#ebb15d', 11)
    for (let j = 0; j < 33; j++) poly([596, 89 + j * 14, 608, 94 + j * 14], null, '#854523', 2)
    crew.forEach((k, i) =>
      bird(
        k,
        602 + (i % 2 ? 1 : -1) * 69,
        143 + 95 * i - 70 + u * 99,
        birdSize(k) * 2.06,
        i % 2 ? -1 : 1,
        0.08,
        false,
        { time: t + 436 * i },
      ),
    )
  } else {
    cave(1200, 500, t, n === 3 ? 'tease' : false)
    if (n === 2)
      crew.forEach((k, i) =>
        bird(k, 103 + i * 146, 432 + 27 * Math.sin(i * 3), birdSize(k) * 2.6, 1, -0.19, false, {
          time: t + 236 * i,
        }),
      )
  }
}
export function drawComic(canvas, n, t, kind = 'polar') {
  const prev = c
  c = canvas.getContext('2d')
  c.save()
  try {
    c.scale(canvas.width / 1200, canvas.height / 500)
    c.lineJoin = c.lineCap = 'round'
    if (kind === 'hills') return greenScene(n, t)
    if (kind === 'final') return lastScene(n, t)
    const progress = Math.min(1, t / 1250)
    glacier(1200, 500, t, t * 0.016, n === 1)
    if (n === 3) {
      for (let j = 0; j < 4; j++) {
        const x = 813 + 99 * j,
          y = 158 - 65 * (j % 2)
        box(x - 42, y, 84, 214, 5, grad(y, y + 220, '#79bbdc', '#2f587e'), '#162f52', 4)
        for (let i = -1; i <= 1; i++) box(x + i * 30 - 11, y - 21, 22, 31, 2, '#adf2fa', '#163454', 3)
        box(x - 8, y + 36, 16, 34, 8, '#ffda77', '#263552', 3)
        if (j % 2) pig({ k: 'guard', winter: true, x, y: y - 32, r: 24, hp: 68 })
      }
      oval(1010, 400, 435, 112, '#d0f5ff')
    } else {
      for (let j = 0; j < 10; j++) spruce(j * 138 - 15, 356 + (j % 2) * 30, 1.7 + 0.6 * Math.sin(j))
    }
    oval(574, 600, 1070, 259, '#a1d1e7')
    oval(380, 622, 1190, 245, '#f2fcff')
    spruce(35, 434, 2.95)
    spruce(1187, 450, 2.6)
    const crew =
      n >= 2 ? ['frostRed', 'frostBlack', 'frostHeavy', 'blue'] : ['red', 'black', 'heavy', 'blue']
    for (let i = 0; i < 4; i++) {
      const k = crew[i],
        r = birdSize(k) * (n === 3 ? 2.69 : 3.6)
      const x =
        (n === 3 ? [106, 282, 527, 704][i] : [170, 399, 731, 993][i]) + (n === 0 ? progress * 50 : 0)
      const feet = 423 + (i % 2) * 23
      const y = feet - r
      oval(x, feet, r, 11, '#36619950')
      const shake = n === 1 && i !== 3 ? Math.sin(t * 0.07 + i) * 5 : 0
      bird(
        k,
        x + shake,
        y - Math.abs(Math.sin(t * 0.007 + i)) * (n === 0 ? 19 : 4),
        r,
        1,
        n === 3 ? -0.16 : 0,
        false,
        { time: t + 230 * i, smile: i === 3 },
      )
      if (n === 1 && i !== 3)
        for (let j = 0; j < 5; j++)
          crystal(x - r * 0.82 + j * 15, y - r * 0.7 + (j % 2) * 15, 9, '#c7faff', 3)
    }
    if (n === 1) {
      for (let i = 0; i < 13; i++) {
        const x = ((t * 0.92 + 357 * i) % 1640) - 310
        poly([x, 61 + i * 31, x + 271, 40 + i * 31], null, '#e6ffff85', 4)
      }
    }
    if (n === 2) {
      for (let i = 0; i < 12; i++)
        crystal(i * 100 + 43, 85 + Math.sin(i + t * 0.002) * 40, 18, '#e5ffff', 3)
      c.fillStyle = 'rgba(230,255,255,' + Math.max(0, 1 - t / 850) + ')'
      c.fillRect(0, 0, 1200, 500)
    }
    if (n === 3) {
      spruce(663, 305, 2)
      bird(
        'drill',
        570 + progress * 273,
        95 + progress * 155 - 64 * Math.sin(progress * Math.PI),
        82,
        1,
        -0.22,
        false,
        { point: progress === 1, time: t, flight: progress < 1 },
      )
    }
    snowfall(1200, 500, t, n === 1)
  } finally {
    c.restore()
    c = prev
  }
}

function bird(k, x, y, r, dir = 1, rot = 0, angry = false, pose = {}) {
  const { time = 0, stretch = 0, flight = false, fuse = 0, waiting = false, balloon = false } = pose
  if (k === 'drill') return pecker(x, y, r, dir, rot, pose, angry)
  const style = k
  k = { frostRed: 'red', frostHeavy: 'heavy', frostBlack: 'black' }[style] || k
  const puff = balloon
  const [outline, crest, tail] = forms[k],
    colors = tint[style]
  const flap = flight ? Math.sin(time * 0.031) : Math.sin(time * 0.0035) * 0.08
  const breath = flight || puff ? 0 : 0.025 * Math.sin(time * 0.004)
  c.save()
  c.translate(x, y)
  c.rotate(rot)
  c.scale(((dir * r) / 32) * (1 + stretch * 0.26 - breath), (r / 32) * (1 - stretch * 0.18 + breath))
  c.lineJoin = c.lineCap = 'round'
  const scarf = k === 'blue' || k === 'black' || k === 'green' ? '#ff6430' : '#159e9d'
  const band = k === 'heavy' ? '#4d2936' : '#663726'
  const edge = k === 'heavy' ? 2.25 : 2.85
  if (fuse) {
    c.save()
    c.globalAlpha = 0.3 + fuse * 0.43
    oval(0, 0, 37 + fuse * 8, 37 + fuse * 8, '#fc4d21')
    c.restore()
  }
  c.save()
  c.rotate(flap * 0.13)
  curve(tail, colors[2], ink, edge)
  if (!puff) {
    curve('M-12 12Q-35 9-46 15L-38 19L-43 25Q-31 25-14 18Z', scarf)
    poly([-36, 16, -34, 22], null, '#fff4bb', 2.6)
  }
  c.restore()
  c.save()
  c.rotate(flap * 0.15)
  curve(crest, k === 'black' ? band : colors[1], ink, edge)
  if (k === 'orange')
    for (const [a, b] of [
      [-20, -40],
      [-4, -48],
      [12, -38],
    ])
      oval(a, b, 4, 4, ink)
  if (k === 'black') {
    curve('M-1-34C-1-46 10-38 10-51', null, ink, 6)
    curve('M-1-34C-1-46 10-38 10-51', null, '#d79f58', 3.2)
    for (let j = 0; j < 6; j++) {
      const a = time * 0.004 + (j * tau) / 6,
        s = 7 + Math.cos(time * 0.022 + j) * 2 + fuse * 6
      poly(
        [10 + Math.cos(a) * 4, -51 + Math.sin(a) * 4, 10 + Math.cos(a) * s, -51 + Math.sin(a) * s],
        null,
        '#ffb41d',
        2,
      )
    }
    oval(10, -51, 4 + fuse * 3, 4 + fuse * 3, '#ff7624')
    oval(10, -51, 2.7, 2.7, '#fff7ae')
  }
  c.restore()
  const body = curve(
    puff ? 'M0-32A32 32 0 1 1 0 32A32 32 0 1 1 0-32Z' : outline,
    fuse && Math.sin(19 * fuse + 32 * fuse ** 2) > 0 ? '#ff3f2e' : grad(-30, 31, ...colors),
    ink,
    edge,
  )
  c.save()
  c.clip(body)
  oval(
    9,
    puff ? 30 : k === 'white' ? 22 : 26,
    puff ? 12 : 23,
    puff ? 6 : 15,
    k === 'black' ? '#9299a9' : '#fff2cd',
  )
  curve('M-40-9Q-23 40 40 13L40 50H-43Z', '#55171338', null)
  if (k === 'green') curve('M-15 3Q-7-25 31-16L31 10Q4 23-15 3Z', '#fffbde', null)
  if (k === 'black') curve('M-10-27Q0-35 12-24L8-17L-6-19Z', '#b4bbc5', null)
  if (k === 'heavy') curve('M-13-16L31-12L35 8L12 12L-8 6Z', '#641731', null)
  if (!puff) {
    curve('M-37-13L-8-10L-9-3L-39-6Z', band, ink, 1.6)
    curve('M-35 6Q-8 27 35 14L32 21Q-3 34-34 14Z', scarf, ink, 1.9)
    oval(-9, 19, 4.2, 4.2, '#ffc43f', ink, 1.4)
    oval(-10, 18, 1.6, 1.4, '#fff7c8')
  }
  c.save()
  c.translate(k === 'yellow' ? -7 : -14, k === 'white' ? -24 : -19)
  c.rotate(-0.52)
  oval(0, 0, 6, 2, '#ffffff80')
  c.restore()
  c.restore()
  c.save()
  c.translate(puff ? -24 : -17, puff ? 11 : 7)
  c.rotate(flap * 0.87)
  if (puff) c.scale(0.55, 0.55)
  curve(
    k === 'yellow'
      ? 'M5-6L-19 5L-13 11L-5 10L-1 13Q6 11 5-6Z'
      : 'M3-7Q-6-13-16-3L-20 5L-13 5Q-17 12-6 9Q4 15 6-2Z',
    grad(-8, 9, colors[1], colors[2]),
    ink,
    2,
  )
  poly([-13, 2, -6, -2, -8, 3], null, colors[0], 1.65)
  c.restore()
  // Латунные очки дозорных. Разные посадка, оправа и линия бровей.
  const [cx, cy, spacing, rx, ry] = puff
    ? [10, -8, 10, 9, 11]
    : {
        red: [10, -5, 11, 9.7, 11],
        yellow: [9, 1, 9, 8.5, 7.4],
        blue: [9, -4, 12, 11, 13],
        white: [9, -8, 10, 8.8, 11],
        black: [9, -4, 10, 9, 8],
        green: [7, -6, 10, 9.2, 9],
        heavy: [11, -3, 11, 10, 8.6],
        orange: [9, -4, 10, 9, 11],
      }[k]
  const blink = time % 3680 > 3550 && !puff
  for (const side of [1, -1]) {
    const X = cx + side * spacing,
      Y = cy + (k === 'heavy' ? 1 : 0)
    oval(
      X,
      Y,
      rx + 1.7,
      ry + 1.7,
      k === 'blue' ? '#d5fbff' : k === 'orange' || k === 'heavy' ? ink : '#ffb93d',
      ink,
      k === 'orange' ? 3 : 2,
    )
    c.save()
    c.translate(X, Y)
    c.scale(1, blink ? 0.075 : angry && !puff ? 0.82 : 1)
    oval(0, 0, rx - 0.65, ry - 0.55, '#fffdf2', ink, 1.1)
    const px = 2.6 - side * 0.8,
      py = waiting ? -2 : 0
    oval(px, py, puff ? 2.3 : rx * 0.46, puff ? 3 : ry * 0.63, ink)
    oval(px + 1.1, py - 2.2, 1.5, 1.7, 'white')
    c.restore()
    if (k === 'white') {
      poly([X + side * 5, Y - 8, X + side * 10, Y - 14], null, ink, 2)
      poly([X + side * 7, Y - 6, X + side * 13, Y - 10], null, ink, 1.8)
    }
    const slope = ['yellow', 'heavy', 'red', 'black'].includes(k) ? 7 : angry ? 4 : -1
    if (!puff)
      poly(
        [X - side * rx, Y - ry + 3, X + side * rx, Y - ry + 2 - slope],
        null,
        k === 'white' ? '#87563f' : ink,
        k === 'heavy' ? 6.2 : k === 'red' ? 5 : k === 'blue' ? 2 : 3.3,
      )
  }
  if (k === 'white') {
    oval(-5, 6, 6, 3.6, '#ff9e9c')
    oval(23, 4, 4, 3, '#ff9e9c')
  }
  if (k === 'red' || k === 'heavy')
    for (let j = 0; j < 3; j++) oval(-7 + j * 3, 8 + (j % 2) * 3, 1.2, 1.1, colors[2])
  const bill = {
    red: 'M6 8L15 4L31 10L14 16Z',
    yellow: 'M7 10L17 6L48 12L16 19Z',
    blue: 'M8 10L15 6L47 10L16 14Z',
    white: 'M2 8Q15 0 31 8L35 13Q18 23 6 16Z',
    heavy: 'M3 7L16 2L36 10L17 19L7 16Z',
    black: 'M6 8L15 3L33 10L14 16Z',
    green: 'M5 6C22-3 71-5 63 23L56 31Q53 18 33 19Q12 21 5 6Z',
    orange: puff ? 'M15 11L21 7L32 13L21 18Z' : 'M7 9L14 4Q33 7 27 11L15 16Z',
  }[k]
  curve(bill, grad(4, 17, '#ffed78', '#ffa421', '#ed5a19'), ink, 2.25)
  if (k === 'green') {
    curve('M46 1Q69 3 63 23L56 31Q54 21 43 19Q50 10 46 1Z', '#363139', ink, 1.8)
    curve('M10 10Q37 8 49 14', null, '#883629', 2)
  } else if (!puff)
    poly(
      [
        k === 'white' ? 5 : 9,
        k === 'yellow' ? 11 : 10,
        16,
        k === 'yellow' ? 13 : 11,
        k === 'blue' || k === 'yellow' ? 39 : 26,
        k === 'yellow' ? 12 : 10,
      ],
      null,
      '#7d3218',
      1.4,
    )
  if (k !== style) winterKit(k)
  if (pose.smile) curve('M11 11Q19 18 28 10', null, ink, 2.6)
  c.restore()
}
export function portrait(canvas, k, t = 0) {
  const prev = c
  c = canvas.getContext('2d')
  c.save()
  c.clearRect(0, 0, canvas.width, canvas.height)
  c.scale(canvas.width / 200, canvas.height / 134)
  c.lineCap = c.lineJoin = 'round'
  const r = Math.min(44, birdSize(k) * 1.5)
  oval(100, 118, 1.12 * r, 5, '#733d222b')
  bird(k, 100, 121 - r, r, 1, 0, false, { time: t })
  c.restore()
  c = prev
}
function pig(a) {
  c.save()
  c.translate(a.x, a.y)
  c.rotate(a.angle || 0)
  c.scale(a.r / 24, a.r / 24)
  const skin = grad(-22, 26, '#ebfa78', '#95d847', '#36a065')
  for (const s of [-1, 1]) {
    oval(15 * s, -20, 7, 8, '#96db46', ink, 2)
    oval(15 * s, -20, 3, 4, '#479762')
  }
  oval(0, 1, 24, 23, skin, ink, 2.7)
  if (a.k === 'minion') {
    oval(-15, 8, 4, 2, '#ffc381')
    oval(15, 8, 4, 2, '#ffc381')
  }
  for (const s of [-1, 1]) {
    if (a.blink) {
      poly([7 * s, -4, 16 * s, -4], null, ink, 2.5)
      continue
    }
    oval(11 * s, -4, 7, 8, 'white', ink, 1.6)
    oval(11 * s - 1, -3, 3, 4, ink)
    poly([s * 5, -12, s * 16, a.hp < hp[a.k] * 0.6 ? -9 : -16], null, ink, 2.8)
  }
  oval(0, 7, 12, 8, '#e1f57a', '#326344', 1.8)
  for (const x of [-5, 5]) oval(x, 7, 2.7, 4, '#36734e')
  if (a.k === 'king')
    poly(
      [-17, -16, -22, -36, -9, -29, 0, -42, 9, -29, 22, -36, 17, -16],
      grad(-39, -16, '#fffd7f', '#ff971e'),
      ink,
      2,
    )
  if (!a.winter && a.k === 'guard') {
    curve('M-22-13Q-22-31 1-29Q20-29 22-13Z', grad(-30, -14, '#cbdade', '#626877'), ink, 2.4)
    box(-25, -17, 50, 6, 2, '#546876', ink, 2)
    box(-4, -29, 8, 17, 2, '#ffbb49', ink, 1.3)
  }
  if (a.k === 'king') {
    oval(0, -25, 4, 6, '#ee4834', ink, 1.3)
    curve('M0 15Q-11 10-20 16Q-9 23 0 15Q14 23 21 16Q14 11 0 15Z', '#fff6e5', ink, 1.5)
  }
  if (a.k === 'builder') {
    curve('M-22-15Q-19-34 1-32Q20-32 22-15Z', grad(-33, -13, '#fff27d', '#eba20c'))
    box(-4, -34, 8, 19, 3, '#ffc225', ink, 1.6)
    box(-25, -19, 50, 7, 3, '#ffca14', ink, 2)
    poly([-13, -24, -9, -28], null, '#fff6a1', 3)
  } else if (a.k === 'brute') {
    curve('M0 13C-13 4-13 19-24 9Q-19 26 0 16Q18 27 24 9C13 19 12 4 0 13Z', '#56311e')
    for (const d of [-1, 1]) poly([d * 16, 3, d * 22, 5], null, '#638326', 2)
  } else if (a.k === 'sapper') {
    box(13, -29, 13, 26, 3, '#dc4331', ink, 2)
    box(13, -23, 13, 7, 1, '#ffe4b3')
    curve('M19-29Q19-42 28-34', null, ink, 2)
    oval(28, -34, 3, 3, '#ffbe39', ink, 1)
    box(-24, -10, 48, 8, 2, '#633818', ink, 1.5)
    for (const d of [-1, 1]) {
      oval(d * 10, -5, 10, 9, '#24405a', ink, 2)
      oval(d * 10, -5, 7, 6, '#7bdeff')
      oval(d * 10 - 2, -7, 3, 2, 'white')
    }
  } else if (a.winter) winterHat(a.k)
  c.restore()
}
function block(a) {
  const { w, h, k } = a
  c.save()
  c.translate(a.x, a.y)
  c.rotate(a.angle || 0)
  if (a.slope || a.triangle || (a.r && !['boulder', 'ice', 'snowball'].includes(k))) {
    const col =
      {
        wood: '#dc873d',
        fir: '#804622',
        ice: '#9ceeff',
        thick: '#3686d1',
        snow: '#deefff',
        glass: '#54cfea',
        stone: '#8494a6',
        steel: '#465677',
        reinforced: '#755638',
        rubber: '#ef689f',
      }[k] || '#aaa'
    if (a.r) {
      oval(0, 0, a.r, a.r, grad(-a.r, a.r, '#fbffff', col, col), ink, 2.5)
      oval(0, 0, a.r * 0.62, a.r * 0.62, col, '#1728478c', 2)
      oval(0, 0, 7, 7, '#e6f6fb', ink)
      poly([0, -9, 0, -18], null, ink, 3)
    } else {
      const d = a.slope
      const verts = d
        ? [(-d * w) / 3, h / 3, (2 * d * w) / 3, h / 3, (-d * w) / 3, (-2 * h) / 3]
        : [-w / 2, h / 3, 0, (-2 * h) / 3, w / 2, h / 3]
      poly(verts, grad(-h * 0.67, h / 3, '#f5fdff', col, col), ink, 2.5)
      poly(
        [verts[0] + 4 * (d || 1), h / 3 - 5, verts[2] - 9 * (d || 1), d ? h / 3 - 5 : 0, 0, h / 3 - 14],
        '#21356055',
      )
    }
    c.restore()
    return
  }
  if (polarBlock(a)) {
    c.restore()
    return
  }
  if (a.winter && w && h && k !== 'ice') box(-w / 2, -h / 2 - 5, w, 8, 4, '#f0ffff', '#88bcdb', 1)
  if (k === 'boulder') {
    oval(0, 0, a.r, a.r, grad(-a.r, a.r, '#a7bfd1', '#515b73', '#2f3c56'), ink, 3)
    poly([-24, -8, -15, -21, 6, -24, 12, -14, -7, -8], '#dae8f788')
    poly([15, 0, 7, 11, 19, 20], null, '#303a53', 4)
    c.restore()
    return
  }
  if (h > w && k !== 'barrel') c.rotate(Math.PI / 2)
  const W = k === 'barrel' ? w : Math.max(w, h),
    H = k === 'barrel' ? h : Math.min(w, h)
  c.translate(-W / 2, -H / 2)
  const wood = k === 'wood',
    glass = k === 'glass',
    tnt = k === 'tnt'
  const pal =
    k === 'ice'
      ? ['#f2ffff', '#95efff', '#6da4fa', '#3d74ba']
      : k === 'steel'
        ? ['#a5bed7', '#516079', '#29314d', '#182b44']
        : k === 'rubber'
          ? ['#ffaac9', '#f75d99', '#ab2a73', '#6c184f']
          : k === 'barrel'
            ? ['#ffcc5b', '#d64128', '#ac212b', '#692842']
            : wood
              ? ['#ffd579', '#dd8b3b', '#a85028', '#733b2b']
              : glass
                ? ['#e5ffff', '#73e4ff', '#38acd9', '#1c79ae']
                : tnt
                  ? ['#ff8856', '#f04836', '#bb2638', '#722436']
                  : ['#d6dfea', '#9daec1', '#677792', '#3c4b69']
  box(0, 0, W, H, 3, grad(0, H, ...pal.slice(0, 3)), pal[3], 2.5)
  box(3, 2, W - 6, 3, 1, '#ffffff77')
  if (k === 'barrel') {
    for (const y of [6, H - 14]) box(0, y, W, 8, 3, '#4a5368', ink, 1.5)
    poly([W * 0.52, 16, 9, 32, 18, 32, 15, 45, 31, 26, 22, 26], '#fff99c', ink, 1.4)
  } else if (k === 'rubber') {
    for (let i = 7; i < W - 8; i += 19)
      poly([i, H * 0.68, i + 7, H * 0.31, i + 14, H * 0.68], null, '#ffedb7', 3)
  } else if (k === 'ice') {
    for (let i = 4; i < W - 15; i += 32)
      poly([i, H - 3, i + 12, 4, i + 20, H * 0.52, i + 8, H - 3], '#efffff99')
  } else if (k === 'steel') {
    for (const x of [7, W - 7]) oval(x, H / 2, 3, 3, '#e3ebf9', ink, 1.4)
    for (let i = 15; i < W - 21; i += 11) poly([i, 5, i + 6, H - 5], null, '#bbc5d54d', 4)
  } else if (wood) {
    for (let t = 10; t < H; t += 10)
      poly([4, t, W * 0.4, t + 2, W * 0.58, t - 2, W - 4, t], null, '#91482a99', 1.6)
    oval(W * 0.53, H * 0.55, 7, 2, null, '#9a5229', 1.6)
  } else if (glass) {
    for (let j = 5; j < W - H; j += 56)
      poly([j, 2, j + 10, 2, j + H + 6, H - 2, j + H - 4, H - 2], '#ffffff80')
  } else if (tnt) {
    box(0, 13, W, 22, 1, '#fff6ce')
    c.fillStyle = '#b32331'
    c.font = '1000 18px Arial'
    c.textAlign = 'center'
    c.fillText('TNT', W / 2, 31)
  } else {
    for (const x of [7, W - 7]) oval(x, H / 2, 2.6, 2.6, '#425676')
    poly([W * 0.28, H - 2, W * 0.39, H - 7, W * 0.48, H - 2], '#43587b70')
  }
  for (const cut of [0.6, 0.3])
    if (a.hp < hp[k] * cut) {
      const x = W * cut
      poly([x, 0, x - 6, H * 0.4, x + 4, H * 0.56, x - 3, H], null, pal[3], 2)
    }
  c.restore()
}
function post(x, y, front, dir) {
  c.save()
  c.translate(x, y)
  c.scale(dir, 1)
  const d = front ? -1 : 1
  const p = [0, GROUND_Y - y, 0, 56, d * 19, 32, d * 24, -11]
  if (front) p.splice(0, 2)
  for (const [w, color] of [
    [20, ink],
    [15, '#a64b21'],
    [8, '#ee9b42'],
  ])
    poly(p, null, color, w)
  box(d * 24 - 11, -10, 22, 19, 4, '#ffbc4a', '#704031', 2)
  poly([d * 24 - 8, -4, d * 24 + 8, -4], null, '#fff3a4', 3)
  c.restore()
}
// Весь пейзаж рисуется в системе с высотой 800 и произвольной шириной.
function cloud(x, y, s, night = false) {
  c.save()
  c.translate(x, y)
  c.scale(s, s)
  const path = 'M-140 0Q-144-33-102-31Q-98-62-65-56C-56-120 48-120 48-55Q91-72 102-32Q142-35 151 0Z'
  curve(
    path,
    night ? grad(-120, 0, '#241d33', '#403346', '#623344') : grad(-105, 0, '#fffdef', '#fff9e2', '#f7cd9a'),
    null,
  )
  if (!night)
    curve('M-90-30Q-52-37-39-66Q-4-26 41-47Q48-24 91-21Q58-23 45-12Q-4-27-90-30Z', '#fff8db', null)
  box(-178, -1, 352, 10, 5, night ? '#623344' : '#f7cd9a')
  box(-73, 22, 102, 6, 3, night ? '#9f5964' : '#fff9e2')
  c.restore()
}
function peak(x, y, r, night = false, snow = false) {
  c.save()
  c.translate(x, y)
  c.scale(r, r)
  poly(
    [-220, 285, -70, 86, -56, 83, 0, 0, 69, 100, 80, 98, 223, 285],
    night ? '#492338' : snow ? '#3863a4' : '#8ab5ad',
  )
  poly(
    [0, 0, 69, 100, 80, 98, 223, 285, 109, 251, 60, 160, 77, 208, 15, 115, 26, 108, -9, 74],
    night ? '#261d34' : snow ? '#253f75' : '#669897',
  )
  if (night) poly([-43, 52, 0, 0, 50, 73, 14, 48, 28, 98, -16, 39, -72, 146], '#b13d38')
  else poly([-58, 85, 0, 0, 59, 84, 28, 66, 28, 89, -4, 51, -22, 75, -21, 55], snow ? '#d9f8ff' : '#ffefca')
  c.restore()
}
function pine(x, y, size, col) {
  c.save()
  c.translate(x, y)
  c.scale(size, size)
  poly(
    [
      -6, 0, -5, -24, -42, -19, -20, -53, -32, -50, -14, -83, -22, -82, 0, -128, 22, -82, 14, -83, 32, -50,
      20, -53, 42, -19, 5, -24, 6, 0,
    ],
    col,
  )
  c.restore()
}
function tower(x, y, s, storm = false) {
  c.save()
  c.translate(x, y)
  c.scale(s, s)
  const deep = storm ? '#2e1b30' : '#806143',
    lit = storm ? '#522636' : '#ffdaa0'
  box(-31, -95, 62, 99, 4, lit, deep, 3)
  box(9, -94, 22, 96, 2, storm ? '#381c32' : '#bd7751')
  for (let i = -1; i <= 1; i++) box(i * 16 - 4, -76, 8, 22, 4, storm ? '#ff9041' : deep)
  poly([0, -151, 0, -198], null, deep, 5)
  poly([1, -197, 57, -187, 38, -178, 50, -174, 0, -172], storm ? '#a43c42' : '#fa5c35', deep, 2)
  poly([-44, -93, 0, -170, 44, -93], storm ? '#25192e' : '#b54628', deep, 3)
  poly([-44, -93, 0, -170, 1, -93], storm ? '#402031' : '#f87e39')
  box(-42, -100, 84, 11, 2, lit, deep, 3)
  c.restore()
}
function bush(x, y, s, light = false) {
  c.save()
  c.translate(x, y)
  c.scale(s, s)
  curve(
    'M-100 0Q-102-34-68-37Q-72-69-35-64Q-9-118 31-63Q62-73 63-39Q93-45 104 0Z',
    grad(-83, 0, light ? '#c5e945' : '#a4d643', light ? '#7aba29' : '#54a032', '#29703a'),
    '#356a2c',
    3,
  )
  for (const [x, y] of [
    [-63, -22],
    [-35, -47],
    [12, -53],
    [50, -25],
  ]) {
    oval(x, y, 9, 4, '#e8fa7999')
    oval(x + 9, y - 7, 5, 3, '#e8fa7999')
  }
  c.restore()
}
function scenery(w, h, t, cam = 0, warm = false) {
  c.save()
  c.scale(h / 800, h / 800)
  const W = (w * 800) / h
  c.fillStyle = warm
    ? grad(0, 630, '#f5a456', '#ffe2a3', '#fff1bf')
    : grad(0, 635, '#40bde2', '#9be5ef', '#fff1ae')
  c.fillRect(0, 0, W, 801)
  const sun = W * (warm ? 0.48 : 0.76)
  c.save()
  c.translate(sun, 192)
  c.rotate(t * 0.000015)
  for (let j = 0; j < 16; j++) {
    c.rotate(tau / 16)
    poly([-12, 47, -106, 930, 89, 930, 10, 47], '#ffffdc24')
  }
  oval(0, 0, 108, 108, '#fffacf56')
  oval(0, 0, 87, 87, '#fff7bb')
  oval(-5, -5, 78, 78, '#fffde0')
  c.restore()
  for (let i = 0; i < 9; i++)
    cloud(
      ((((i * 349 + t * 0.009 - cam * 0.036) % (W + 450)) + W + 450) % (W + 450)) - 200,
      149 + (i % 4) * 75,
      0.45 + (i % 3) * 0.32,
    )
  for (let i = -1; i < W / 262 + 3; i++) peak(i * 262 - cam * 0.055, 300 + Math.sin(i * 4) * 72, 1.33)
  for (let j = 0; j < 3; j++) {
    const scroll = cam * (0.07 + 0.06 * j)
    for (let i = -2; i < W / 371 + 4; i++) {
      const x = i * 371 - scroll,
        y = 434 + j * 71 + Math.sin(i * 64 + j) * 41
      oval(
        x,
        y + 237,
        422,
        245,
        grad(
          y,
          y + 164,
          ...[
            ['#76ba92', '#479e78'],
            ['#aed951', '#56af4b'],
            ['#b3de3e', '#6fb32d'],
          ][j],
        ),
      )
      if (j === 1)
        for (let u = -3; u <= 3; u++)
          pine(x + u * 31, y + 8 + u * u * 1.3, 0.48 + Math.sin(i + u) * 0.23, '#40884d')
    }
  }
  c.fillStyle = grad(603, 800, '#8cca38', '#e4df52')
  c.fillRect(0, 603, W, 198)
  c.restore()
}
function storm(w, h, t, cam) {
  c.save()
  c.scale(h / 800, h / 800)
  const W = (w * 800) / h
  c.fillStyle = grad(0, 652, '#20192e', '#71233d', '#d03d39', '#ff9743')
  c.fillRect(0, 0, W, 800)
  oval(W * 0.66, 303, 116, 116, '#ff825570')
  oval(W * 0.66, 303, 95, 95, '#ff9861')
  for (let i = -1; i < W / 225 + 3; i++)
    peak(i * 225 - cam * 0.059, 260 + Math.cos(i * 5) * 104, 1.55, true)
  for (let i = 0; i < 11; i++)
    cloud(((i * 230 + t * 0.016) % (W + 580)) - 240, 67 + (i % 3) * 62, 1.43, true)
  const strike = t % 11700
  if (strike < 175) {
    c.save()
    c.translate(W * 0.31, 150)
    c.globalAlpha = (1 - strike / 175) * 0.68
    poly([0, 0, -23, 87, 0, 77, -60, 230, -31, 99, -48, 110], '#fffdd4')
    c.fillStyle = '#ffecd627'
    c.fillRect(-W, -200, 2 * W, 900)
    c.restore()
  }
  for (let j = -1; j < W / 540 + 3; j++) {
    const x = j * 540 + 275 - cam * 0.14
    box(x - 135, 408, 270, 146, 0, '#33192b')
    for (const d of [-1, 0, 1]) tower(x + 111 * d, 481, d ? 1.03 : 1.55, true)
  }
  c.fillStyle = grad(478, 720, '#451e2c', '#271a27')
  c.fillRect(0, 478, W, 322)
  for (let j = 0; j < 62; j++) {
    const x = (j * 117 + t * 0.018) % W,
      y = 710 - ((j * 87 + t * (0.025 + 0.019 * (j % 3))) % 547)
    oval(x + Math.sin(t * 0.002 + j) * 17, y, 1.4 + (j % 2), 2 + (j % 3), j % 3 ? '#ff995e' : '#ffd770')
  }
  c.restore()
}
function basalt(w) {
  const y = GROUND_Y
  box(-800, y, w + 1600, 2500, 0, grad(y, y + 190, '#7d4340', '#321e2a', '#201920'))
  for (let x = -480; x < w + 480; x += 83) {
    const d = 15 * Math.cos(x)
    poly(
      [x, y, x + 83, y, x + 67, y + 47 + d, x + 24, y + 58 + d, x - 17, y + 47 + d],
      grad(y, y + 60, '#995749', '#563544', '#352131'),
      '#2b1a20',
      3,
    )
    poly([x - 15, y + 48 + d, x + 7, y + 80, x - 20, y + 130], null, '#e14b2680', 3)
  }
  box(-800, y, w + 1600, 5, 0, '#e2734b')
}
function wildflowers(x, y, s) {
  c.save()
  c.translate(x, y)
  c.scale(s, s)
  for (let i = -2; i <= 2; i++)
    poly([0, 0, i * 12, -23 + 3 * Math.sin(i + x), i * 5, 1], i % 2 ? '#49762b' : '#89c22b')
  for (let n = 0; n < 5; n++) {
    const a = (n * tau) / 5
    oval(7 * Math.sin(a), 7 * Math.cos(a) - 22, 5, 5, '#fff6d5')
  }
  oval(0, -22, 4, 4, '#ffad25')
  c.restore()
}
function hero(w, h, t) {
  const s = Math.min(w / 1360, h / 800)
  c.save()
  c.translate(w * 0.745, h * 0.814)
  c.scale(s, s)
  tower(277, -216, 0.72)
  const look = Math.sin(t * 0.0016)
  pig({ x: 258, y: -165 + look * 32, r: 44, k: 'guard', hp: 58, blink: t % 3740 < 140 })
  bush(179, -42, 1.35)
  bush(318, -24, 1.67, true)
  // Дубовый станок с обмоткой, насечками и янтарными заклёпками.
  c.save()
  c.translate(56, 10)
  c.rotate(0.105)
  function fork(front) {
    const d = front ? -1 : 1
    const path = front ? [-4, -148, -85, -224, -102, -320] : [0, 4, -4, -148, 81, -222, 108, -336]
    for (const [width, col] of [
      [61, ink],
      [52, '#704022'],
      [40, '#a95d2c'],
      [25, '#de8d41'],
      [9, '#fac765'],
    ])
      poly(path, null, col, width)
    c.save()
    c.translate(d * (front ? 100 : 106), front ? -310 : -324)
    c.rotate(0.16 * d)
    for (let i = -1; i <= 1; i++) box(-35, i * 15, 70, 17, 7, i ? '#80411e' : '#cd7633', ink, 3)
    oval(0, 7, 10, 10, '#ffca4b', ink, 3)
    oval(-2, 4, 4, 3, '#fffce4')
    c.restore()
  }
  fork(false)
  poly([108, -324, -16, -292], null, ink, 19)
  // Флагман команды.
  bird('red', -14, -310 + Math.sin(t * 0.004) * 3, 103, 1, -0.225, false, { time: t })
  poly([-99, -305, -68, -273, -54, -264], null, '#371e1a', 14)
  fork(true)
  poly([-84, -289, -69, -280], null, '#ecac61', 4)
  c.restore()
  for (const [x, r] of [
    [-181, 71],
    [114, 52],
    [236, 46],
  ])
    oval(x, 0, r * 1.28, 12, '#3f4b1b65')
  bird('yellow', -181, -60, 72, 1, 0.08, false, { time: t + 1300, waiting: true })
  bird('blue', 116, -41, 47, -1, 0.06, false, { time: t + 220, waiting: true })
  bird('orange', 231, -42, 44, -1, 0, false, { time: t + 2310, waiting: true })
  wildflowers(-295, 5, 1)
  wildflowers(-86, 12, 0.7)
  wildflowers(306, 7, 1.3)
  c.restore()
}
export function locationArt(canvas, winter, locked) {
  const old = c
  c = canvas.getContext('2d')
  c.lineJoin = c.lineCap = 'round'
  c.save()
  c.scale(canvas.width / 360, canvas.height / 456)
  c.fillStyle = winter
    ? grad(0, 437, '#16345e', '#358ac9', '#c7f7ff')
    : grad(0, 384, '#34bde0', '#9eeeff', '#ffe295')
  c.fillRect(0, 0, 360, 456)
  if (winter) {
    for (let j = 0; j < 65; j++)
      oval((j * 145) % 359, (j * 77) % 340, 1 + (j % 2), 1 + (j % 2), '#f5fbffb0')
    curve('M277 105A50 50 0 1 0 323 169A44 44 0 0 1 277 105Z', '#fff8cf', null)
    peak(62, 162, 1.14, false, true)
    peak(190, 104, 1.4, false, true)
    peak(312, 227, 1, false, true)
    for (let i = 0; i < 9; i++) pine(i * 48, 377, 0.5 + Math.abs(Math.sin(i * 2)) * 0.84, '#183f5e')
    oval(170, 421, 290, 93, '#b7e4ff')
    oval(290, 451, 240, 81, '#e4f9ff')
    if (!locked) {
      bird('frostHeavy', 88, 322, 57, 1, -0.1)
      bird('drill', 219, 274, 61, 1, -0.15)
      pig({ k: 'guard', x: 294, y: 355, r: 28, winter: true, hp: 68 })
    }
    if (locked) {
      curve('M143 240V203C143 155 217 155 217 203V240', null, ink, 31)
      curve('M143 240V203C143 155 217 155 217 203V240', null, '#b0bac3', 18)
      curve('M140 227V201Q140 178 169 169', null, '#fff', 4)
      box(109, 215, 142, 111, 18, grad(213, 326, '#faf6e6', '#c1c9d0', '#777882'), ink, 7)
      for (const x of [125, 235]) for (const y of [232, 309]) oval(x, y, 5, 5, '#727379', ink, 1.8)
      oval(180, 260, 17, 17, ink)
      poly([173, 261, 187, 261, 193, 299, 167, 299], ink)
    }
  } else {
    oval(263, 131, 54, 54, '#fffacb')
    cloud(62, 138, 0.64)
    peak(78, 167, 0.77)
    oval(220, 360, 269, 146, '#75ab37')
    tower(258, 265, 0.74)
    oval(120, 393, 274, 139, '#bbe341')
    pig({ x: 284, y: 299, k: 'pig', hp: 36, r: 38 })
    bush(320, 364, 0.72)
    bird('red', 125, 229, 67, 1, -0.21, true, { time: 60 })
    bird('yellow', 207, 328, 56, 1, -0.04, false)
    bird('blue', 85, 354, 39, 1, 0.15)
    wildflowers(27, 372, 1)
    wildflowers(260, 390, 0.82)
  }
  c.restore()
  c = old
}
function ground(w) {
  const y = GROUND_Y
  box(-1800, y, w + 3600, 2600, 0, grad(y, y + 180, '#83462c', '#673e37', '#3f3442'))
  for (let x = -800; x < w + 800; x += 54) {
    oval(x, y + 54 + Math.sin(x) * 9, 13, 7, '#432a3490')
    oval(x + 16, y + 105 + Math.sin(x) * 16, 20, 10, '#b067414a')
    oval(x, y + 16, 36, 18, '#603428')
    oval(x, y + 12, 36, 17, '#38853e')
  }
  box(-1800, y, w + 3600, 18, 0, grad(y, y + 18, '#e3fa5a', '#80ce34', '#51b137'))
  for (let x = -800; x < w + 800; x += 32)
    poly([x, y + 2, x - 4, y - 6, x + 6, y - 1, x + 14, y - 9, x + 11, y + 4], '#b6eb42')
}
export class Renderer {
  constructor(canvas) {
    this.canvas = canvas
    c = canvas.getContext('2d', { alpha: false })
    this.resize()
  }
  resize() {
    const d = Math.min(devicePixelRatio, 2)
    this.w = innerWidth
    this.h = innerHeight
    this.canvas.width = this.w * d
    this.canvas.height = this.h * d
    c.setTransform(d, 0, 0, d, 0, 0)
    c.lineJoin = c.lineCap = 'round'
  }
  menu(t, page = 'home') {
    const { w, h } = this
    if (page === 'soon') return cave(w, h, t, false)
    const winter = page === 'polar' || page === 'comic'
    scenery(w, h, t, 0, page === 'locations')
    if (winter) {
      c.fillStyle = grad(0, h, '#14365f', '#57b3d4', '#c1ecff')
      c.fillRect(0, 0, w, h)
      for (let j = -1; j < 6; j++) peak(w * j * 0.25, h * (0.34 + 0.14 * Math.sin(j)), h / 364, false, true)
      for (let j = 0; j < 160; j++)
        oval((j * 79 + t * 0.008) % w, (j * 157 + t * 0.045) % h, 2, 2, '#fffde9')
      oval(w * 0.5, h * 1.27, w, 0.45 * h, '#f5ffff')
      return
    }
    const y = h * 0.814
    if (page === 'home') {
      const cycle = Math.floor(t / 4600),
        u = (t % 4600) / 2150
      if (u <= 1) {
        const k = birds[(cycle + 3) % 8]
        const pos = (q) => [w * (0.5 + 0.64 * q), h * (0.59 - 0.48 * Math.sin(q * Math.PI))]
        for (let n = 1; n <= 14; n++) {
          const q = u - 0.012 * n
          if (q < 0) break
          const [x, y] = pos(q)
          oval(x, y, 4 - n * 0.18, 4 - n * 0.18, '#fff9dc')
          if (n % 4 === 0) {
            c.save()
            c.translate(x, y + n * 2)
            c.rotate(q * 12)
            oval(0, 0, 10, 3, tint[k][0])
            c.restore()
          }
        }
        bird(k, ...pos(u), (birdSize(k) * h) / 555, 1, -Math.cos(u * Math.PI) * 0.93, false, {
          time: t,
          flight: true,
        })
      }
    }
    c.save()
    c.translate(0, y - GROUND_Y)
    ground(w)
    c.restore()
    const s = h / 800
    for (let x = 6; x < w; x += 181 * s) {
      wildflowers(x, y + 4, s * 0.8)
      oval(x + 72 * s, y + 8, 26 * s, 13 * s, '#817260', '#533324', 2.2)
      oval(x + 65 * s, y + 4, 13 * s, 5 * s, '#bcaa83')
    }
    if (page === 'home') hero(w, h, t)
    else {
      bush(20, y, 1.8 * s)
      bush(w - 32, y, 1.5 * s)
    }
  }
  fit(g, instant = false) {
    this.min = Math.min(this.w / g.map.width, this.h / 740)
    this.tx = g.map.width / 2
    this.ty = GROUND_Y
    this.tz = this.min
    if (instant) {
      this.x = this.tx
      this.y = this.ty
      this.z = this.tz
    }
    this.manual = true
  }
  focus(g) {
    this.manual = false
    this.ty = GROUND_Y
    this.tz = Math.min(
      this.h / 685,
      this.w / (g.map.twoSided ? g.map.width - 250 : g.mode === 'campaign' ? 1460 : 1790),
    )
    this.tx = g.map.slings[g.side].x + ((g.map.twoSided ? 0 : g.side ? -1 : 1) * this.w * 0.312) / this.tz
  }
  screen(x, y) {
    return { x: (x - this.x) * this.z + this.w / 2, y: (y - this.y) * this.z + this.h * 0.815 }
  }
  world(x, y) {
    return { x: (x - this.w / 2) / this.z + this.x, y: (y - this.h * 0.815) / this.z + this.y }
  }
  clamp(g) {
    const half = this.w / this.tz / 2
    this.tx =
      half * 2 >= g.map.width
        ? g.map.width / 2
        : Math.max(half - 130, Math.min(g.map.width - half + 130, this.tx))
    this.ty = Math.max(-340, Math.min(GROUND_Y + 48, this.ty))
  }
  draw(g, t, dt) {
    const { w, h } = this,
      dir = g.map.twoSided ? Math.sign(g.aim?.x) || g.lastDir || 1 : g.side ? -1 : 1
    if (!this.manual && g.phase === 'fly') {
      const flying = g.items.filter((a) => a.bird && a.k !== 'fragment')
      const b = flying.find((a) => a.k === 'egg') || flying[Math.floor(flying.length / 2)]
      if (b) {
        this.tx = b.x + ((Math.abs(b.vx) > 1 ? Math.sign(b.vx) : dir) * w * 0.13) / this.tz
        this.ty = Math.min(GROUND_Y, b.y + (h * 0.53) / this.tz)
      }
    }
    this.clamp(g)
    const f = 1 - Math.pow(0.86, dt)
    for (const k of ['x', 'y', 'z']) this[k] += (this['t' + k] - this[k]) * f
    if (g.map.winter) glacier(w, h, t, this.x, g.map.boss)
    else if (g.map.boss) storm(w, h, t, this.x)
    else scenery(w, h, t, this.x)
    c.save()
    c.translate(w / 2, h * 0.815)
    c.scale(this.z, this.z)
    c.translate(-this.x, -this.y)
    if (g.map.winter) {
      lake(g.map.width)
      for (const [l, r] of g.map.gaps || []) {
        const y = GROUND_Y
        box(l, y, r - l, 1800, 0, grad(y, y + 180, '#225a86', '#153154', '#080c2c'))
        for (const d of [-1, 1]) {
          const edge = d === 1 ? l : r
          poly([edge, y, edge + 11 * d, y + 14, edge + 6 * d, y + 80, edge, y + 100], '#89dcf8')
          for (let j = 0; j < 4; j++)
            poly([edge, y + 22 + j * 38, edge + 12 * d, y + 31 + j * 38, edge, y + 53 + j * 38], '#d5fbff')
        }
      }
    } else if (g.map.boss) basalt(g.map.width)
    else ground(g.map.width)
    for (const [i, p] of g.map.slings.entries()) {
      const d = g.map.twoSided ? dir : i ? -1 : 1,
        { x, y } = p
      const loaded = i === g.side && ['intro', 'aim', 'wait'].includes(g.phase)
      const aim = loaded && g.aim
      const bx = x - (aim?.x || 0) / SPEED,
        by = y - (aim?.y || 0) / SPEED
      if (g.mode !== 'campaign') {
        const q = x + d * 54
        poly([q, GROUND_Y, q, GROUND_Y - 74], null, ink, 5)
        poly(
          [q, GROUND_Y - 74, q + d * 48, GROUND_Y - 62, q, GROUND_Y - 48],
          i ? '#ff5966' : '#3ecbff',
          ink,
          2,
        )
      }
      for (let j = 1; j <= 3; j++) {
        const n = g.spent[i] + (loaded ? j : j - 1)
        if (g.mode === 'campaign' && n >= g.map.ammo.length) break
        const q = g.queues[i],
          kind = (Math.floor(n / g.map.ammo.length) === q.cycle ? q.order : g.map.ammo)[
            n % g.map.ammo.length
          ],
          r = birdSize(kind) * 0.68
        const time = t + 1231 * j + i * 700,
          phase = time % 4800
        const hop = phase < 420 ? Math.sin((phase * Math.PI) / 420) * 15 : 0
        bird(
          kind,
          x + (g.mode === 'campaign' ? -1 : 1) * d * (40 + j * 42),
          GROUND_Y - r - hop,
          r,
          g.mode === 'campaign' ? d : -d,
          0,
          false,
          { time, waiting: true },
        )
      }
      post(x, y, false, d)
      if (loaded) {
        poly([x + 24 * d, y, bx, by], null, '#532c39', 8)
        if (aim && g.predict)
          dots(p, g.map.winter ? { x: aim.x * 1.25, y: aim.y } : aim, g.wind, air(g.map)).forEach((a, j) =>
            oval(a.x, a.y, 4.3 - j * 0.105, 4.3 - j * 0.105, '#fffce4', '#13315199', 1.6),
          )
        else if (!aim)
          oval(x, y, 32 + Math.sin(t * 0.007) * 3, 32 + Math.sin(t * 0.007) * 3, null, '#fff9bfcc', 2)
        bird(
          g.kind,
          bx,
          by,
          birdSize(g.kind),
          d,
          aim ? d * Math.atan2(aim.y, Math.abs(aim.x)) * 0.53 : 0,
          !!aim,
          { time: t, stretch: aim ? Math.hypot(aim.x, aim.y) / (RADIUS * SPEED) : 0 },
        )
        poly([x - 24 * d, y, bx - 13 * d, by + 9], null, '#422435', 7)
      } else poly([x - 24 * d, y, x + 24 * d, y], null, '#422435', 6)
      post(x, y, true, d)
    }
    if (!g.trails) g.trails = new Map()
    for (const [id, path] of g.trails) {
      path.dots = path.dots.filter((p) => t - p.t < 900)
      for (const p of path.dots) {
        c.save()
        c.globalAlpha = 0.75 * (1 - (t - p.t) / 900)
        oval(p.x, p.y, 2.8, 2.8, '#fff6d2')
        if (p.f) {
          c.translate(p.x, p.y + (t - p.t) * 0.034)
          c.rotate(p.x + (t - p.t) * 0.004)
          oval(0, 0, 7, 2.7, p.f)
          poly([-8, 0, 6, 0], null, '#fffbd8', 1)
        }
        c.restore()
      }
      if (!path.dots.length && !g.items.some((a) => a.id === id)) g.trails.delete(id)
    }
    for (const a of g.items) {
      if (a.k === 'egg') oval(a.x, a.y, 11, 15, '#fffad9', ink, 2)
      else if (a.k === 'fragment') {
        oval(a.x, a.y, 11, 11, '#ff6f2377')
        oval(a.x, a.y, 6, 6, '#fff672', '#fa762a', 2)
      } else if (a.bird) {
        if (!g.trails.has(a.id)) g.trails.set(a.id, { dots: [], rot: 0, last: 0 })
        const path = g.trails.get(a.id),
          speed = Math.hypot(a.vx, a.vy)
        if (speed > 0.7) {
          const angle = Math.atan2(a.vy, a.vx) - (dir < 0 ? Math.PI : 0)
          path.rot += Math.atan2(Math.sin(angle - path.rot), Math.cos(angle - path.rot)) * (1 - 0.72 ** dt)
          if (t - path.last > 34) {
            path.last = t
            path.dots.push({ x: a.x, y: a.y, t, f: path.dots.length % 4 === 0 ? tint[a.k][0] : null })
          }
        }
        if (a.fuse > 0 && t - (path.smoke || 0) > 80) {
          path.smoke = t
          g.particles.puff(a.x, a.y - 26)
        }
        bird(
          a.k,
          a.x,
          a.y,
          a.r,
          dir,
          a.turning || a.k === 'yellow'
            ? a.k === 'yellow'
              ? Math.atan2(a.vy, a.vx) - (dir < 0 ? Math.PI : 0)
              : a.angle
            : path.rot,
          true,
          {
            drilling: a.drilling,
            time: t,
            flight: speed > 0.8,
            balloon: a.k === 'orange' && a.r > 30,
            fuse: a.fuse,
          },
        )
      } else if (isPig(a.k)) pig(a)
      else block(a)
    }
    g.particles.draw(c, dt)
    c.restore()
  }
}

// Рисуем превью и мастерскую теми же примитивами, что и игровой мир.
export function paint(ctx, items) {
  const prev = c
  c = ctx
  try {
    for (const a of items) {
      if (isPig(a.k)) pig(a)
      else if (!a.bird) block(a)
      else if (birds.includes(a.k))
        bird(a.k, a.x, a.y, a.r, 1, a.angle || 0, false, { balloon: a.k === 'orange' && a.r > 30 })
      else oval(a.x, a.y, a.r, a.r, '#ffab33', ink, 2)
    }
  } finally {
    c = prev
  }
}
export function preview(map) {
  const el = document.createElement('canvas')
  el.width = 640
  el.height = 234
  const ctx = el.getContext('2d'),
    full = map.width !== 2460
  ctx.fillStyle = map.winter ? '#437bb0' : '#89def8'
  ctx.fillRect(0, 0, 640, 234)
  ctx.fillStyle = map.winter ? '#cbf8ff' : '#61b576'
  ctx.fillRect(0, 212, 640, 22)
  ctx.translate(320, 212)
  const both = map.asymmetric
  const scale = both ? 0.52 : full ? 0.54 : 0.8
  const side = both
    ? map.items.map((a) => (a.x > 1230 ? { ...a, x: a.x - 1860 } : a))
    : map.items.filter((a) => full || a.x < 1230)
  const top = Math.min(500, ...side.map((a) => a.y - (a.r || a.h)))
  ctx.scale(Math.min(scale, 200 / (650 - top)), Math.min(scale, 200 / (650 - top)))
  ctx.translate(both ? -570 : full ? -1070 : -280, -650)
  paint(ctx, side)
  el.className = 'thumbnail'
  return el
}
