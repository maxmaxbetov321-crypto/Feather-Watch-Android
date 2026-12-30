// Оригинальные партии. Восьмые доли, ступени в полутонах, пауза обозначена точкой.
const tunes = {
  menu: [
    121,
    60,
    [0, 5, 9, 7, 0, 2, 5, 7],
    '7 . 12 14 16 . 19 16 17 . 12 9 12 . 14 . 16 19 . 21 19 16 12 . 14 . 11 7 . 9 11 .',
  ],
  hills: [
    94,
    58,
    [0, 7, 9, 5, 2, 5, 0, 7],
    '12 . . 7 9 . 4 . 2 7 . . 11 . . 14 12 . 9 . . 7 4 . 5 . . . 9 7 . .',
  ],
  polar: [
    72,
    62,
    [0, 8, 3, 10, 5, 3, 8, 10],
    '19 . . . 12 . 15 . . 20 . . 15 . . . 10 . 14 . . 17 . . 12 . . . . 7 . .',
  ],
  boss: [
    126,
    55,
    [0, 0, 8, 7, 0, 3, 5, 7],
    '0 7 12 . 10 7 3 7 0 7 . 12 15 14 12 . 8 12 . 8 7 5 3 . 2 7 11 14 19 . 14 11',
  ],
  blizzard: [
    141,
    57,
    [0, 3, 1, 7, 0, 8, 5, 7],
    '12 . 7 12 13 12 . 7 15 10 7 . 3 7 10 . 13 . 8 5 1 5 8 13 14 . 11 7 14 . 19 11',
  ],
  studio: [
    83,
    60,
    [0, 4, 5, 2, 9, 5, 2, 7],
    '4 . 7 . . . 14 . 11 . . . 7 4 . . 9 . 12 . 7 . . . 5 . . 9 12 . . .',
  ],
  duel: [
    134,
    58,
    [0, 10, 5, 7, 0, 3, 8, 7],
    '0 3 7 . 12 10 7 . 5 . 10 12 15 12 . 10 9 5 . 9 12 . 17 12 11 7 2 7 . 14 11 .',
  ],
  cave: [65, 55, [0, 1, 8, 5], '7 . . . . 12 . . 13 . . . 8 . . . 3 . 7 . . . . . 5 . . . . 0 . .'],
}
for (const score of Object.values(tunes)) score[3] = score[3].split(' ')
const voices = {
  red: [306, 488, 242],
  yellow: [429, 770, 560],
  blue: [537, 868, 675],
  black: [149, 246, 111],
  white: [354, 624, 466],
  green: [264, 549, 339],
  orange: [403, 679, 219],
  heavy: [111, 182, 83],
  frostRed: [411, 637, 371],
  frostHeavy: [153, 221, 96],
  frostBlack: [191, 345, 168],
  drill: [336, 540, 437],
}
const notes = (n) => 440 * 2 ** ((n - 69) / 12)
export class SoundEngine {
  constructor() {
    this.sfx = localStorage.getItem('fw-audio') !== 'off'
    this.music = localStorage.getItem('fw-music') !== 'off'
    this.last = new Map()
    for (const [k, value] of [
      ['music', 0.42],
      ['sfx', 0.74],
    ]) {
      const raw = Number(localStorage.getItem('fw-' + k + '-volume') ?? value)
      this[k + 'Volume'] = raw >= 0 && raw <= 1 ? raw : value
    }
  }
  unlock() {
    if (!this.c) {
      if (!globalThis.AudioContext) return
      const c = (this.c = new AudioContext())
      const limiter = c.createDynamicsCompressor()
      limiter.threshold.value = -15
      limiter.ratio.value = 5
      limiter.connect(c.destination)
      this.bus = {}
      for (const k of ['music', 'sfx']) {
        const g = (this.bus[k] = c.createGain())
        const filter = c.createBiquadFilter()
        filter.type = 'lowpass'
        filter.frequency.value = k === 'music' ? 2300 : 3300
        g.connect(filter).connect(limiter)
        g.gain.value = this[k] ? this[k + 'Volume'] : 0
      }
      this.buf = c.createBuffer(1, c.sampleRate * 4, c.sampleRate)
      const data = this.buf.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    }
    if (this.c.state === 'suspended') this.c.resume().catch(() => {})
  }
  set(k, on, level) {
    this[k] = on
    this[k + 'Volume'] = level
    localStorage.setItem(k === 'music' ? 'fw-music' : 'fw-audio', on ? 'on' : 'off')
    localStorage.setItem('fw-' + k + '-volume', String(level))
    this.unlock()
    if (this.bus) this.bus[k].gain.setTargetAtTime(on ? level : 0, this.c.currentTime, 0.025)
  }
  voice(a, b, d, v, type = 'sine', delay = 0, track = null, attack = 0.012, pan = 0) {
    const c = this.c,
      t = c.currentTime + Math.max(0, delay),
      env = c.createGain(),
      p = c.createStereoPanner()
    let src, frequency
    if (type === 'noise') {
      src = c.createBufferSource()
      src.buffer = this.buf
      src.loop = true
      const filter = c.createBiquadFilter()
      filter.type = 'lowpass'
      src.connect(filter).connect(env)
      frequency = filter.frequency
    } else {
      src = c.createOscillator()
      src.type = type
      frequency = src.frequency
      src.connect(env)
    }
    frequency.setValueAtTime(a, t)
    frequency.exponentialRampToValueAtTime(b, t + d * 0.87)
    const rise = Math.min(attack, d * 0.27)
    env.gain.setValueAtTime(0, t)
    env.gain.linearRampToValueAtTime(v, t + rise)
    env.gain.exponentialRampToValueAtTime(v * 0.58, t + d * 0.34)
    env.gain.exponentialRampToValueAtTime(0.00001, t + d)
    p.pan.value = pan
    env.connect(p).connect(track?.gain || this.bus.sfx)
    track?.sources.add(src)
    src.onended = () => {
      track?.sources.delete(src)
      src.disconnect()
      env.disconnect()
      p.disconnect()
    }
    src.start(t)
    src.stop(t + d + 0.005)
  }
  // Только один активный секвенсор. Сначала предыдущая шина затихает,
  // затем запускается следующая. При быстром листании отменяются и будущие ноты.
  update(key) {
    const c = this.c
    if (!c) return
    const now = c.currentTime
    if (!this.music) key = null
    if ((this.track?.key ?? null) !== key) {
      if (this.track) {
        const old = this.track,
          cut = now + 0.14
        old.gain.gain.cancelAndHoldAtTime(now)
        old.gain.gain.linearRampToValueAtTime(0, cut)
        for (const src of old.sources) src.stop(cut)
        this.after = cut
        this.track = null
      }
      if (!key) return
      const gain = c.createGain(),
        start = Math.max(this.after || 0, now + 0.015)
      gain.gain.value = 0
      gain.gain.setValueAtTime(0, start)
      gain.gain.linearRampToValueAtTime(0.81, start + 0.34)
      gain.connect(this.bus.music)
      this.track = { key, gain, sources: new Set(), time: start, i: 0 }
    }
    const tr = this.track
    if (!tr) return
    const [bpm, root, chords, line] = tunes[key],
      beat = 30 / bpm
    if (tr.time < now - 0.05) tr.time = now + 0.01
    while (tr.time < now + 0.19) {
      const i = tr.i++,
        bar = Math.floor(i / 8),
        bass = chords[bar % chords.length],
        lead = line[i % line.length]
      const cold = ['polar', 'blizzard', 'cave'].includes(key),
        combat = ['boss', 'blizzard', 'duel'].includes(key)
      const play = (a, b, d, v, wave, pan = 0, attack = 0.009) =>
        this.voice(a, b, d, v, wave, tr.time - now, tr, attack, pan)
      const note = (n, d, v, wave, pan, attack) =>
        play(notes(root + n), notes(root + n), beat * d, v, wave, pan, attack)
      if (i % 8 === 0) {
        note(bass - 12, combat ? 3 : 7, 0.17, 'triangle', -0.11, 0.05)
        if (!combat || cold) for (const j of [0, 7]) note(bass + j, 9, 0.055, 'sine', j ? 0.4 : -0.4, 0.36)
        if (['polar', 'hills', 'cave'].includes(key))
          play(cold ? 620 : 950, 270, beat * 9, 0.082, 'noise', -0.25, 0.82)
      }
      if (lead !== '.') {
        const pitch = Number(lead) + (bar % 8 >= 4 && i % 8 === 4 ? -12 : 0)
        note(pitch, cold ? 5 : 2.2, 0.117, cold ? 'sine' : 'triangle', 0.21)
        note(pitch + 12, cold ? 2.4 : 0.68, cold ? 0.043 : 0.025, 'sine', -0.27)
      }
      if (combat) {
        if ([0, 3, 4, 6].includes(i % 8)) play(125, 42, 0.28, i % 4 ? 0.15 : 0.29, 'sine')
        if (i % 4 === 2) play(1440, 280, 0.215, 0.118, 'noise', 0.16)
        if (i % 2 === 0) note(bass - 12 + (i % 4 ? 7 : 0), 1.4, 0.14, 'triangle', -0.2)
      } else if (i % 4 === 2) note(bass - 5, 2, 0.091, 'triangle', -0.24)
      if (key === 'menu' && i % 2) play(830, 315, 0.097, 0.092, 'noise', 0.34)
      tr.time += beat
    }
  }
  launch(k) {
    if (!this.c || !this.sfx) return
    const [a, b, z] = voices[k] || voices.red
    this.voice(a, b, 0.155, 0.245, 'triangle')
    this.voice(b, z, 0.262, 0.22, 'triangle', 0.109)
    this.voice(a * 0.51, z * 0.6, 0.33, 0.092)
    this.voice(850, 170, 0.33, 0.125, 'noise')
    if (k === 'black' || k === 'frostBlack') this.voice(2450, 1580, 0.64, 0.077, 'noise')
  }
  play(k, v = 1, hit = false) {
    if (!this.c || !this.sfx || k === 'out') return
    const now = this.c.currentTime
    if (now - (this.last.get(k) ?? -1) < (k === 'draw' ? 0.065 : 0.046)) return
    this.last.set(k, now)
    const t = (a, b, d, g = 0.16, w = 'sine', delay = 0) =>
      this.voice(a, b, d, g * (hit ? 0.63 : 1), w, delay)
    const noise = (a, b, d, g, del) => t(a, b, d, g, 'noise', del)
    const bell = (f, delay = 0, g = 0.135) => {
      t(f, f * 0.995, 0.62, g, 'sine', delay)
      t(f * 1.99, f * 2, 0.215, g * 0.31, 'sine', delay)
    }
    const taps = (count, dt, f) => {
      for (let i = 0; i < count; i++) t(f + i * 8, f * 0.5, 0.068, 0.2, 'triangle', i * dt)
    }
    switch (k) {
      case 'ui':
        t(345, 492, 0.115, 0.115)
        break
      case 'shuffle':
      case 'steps':
        taps(4, 0.083, 245)
        noise(1350, 400, 0.27, 0.24)
        break
      case 'cart':
        for (let j = 0; j < 5; j++) {
          t(185, 88, 0.13, 0.19, 'triangle', 0.21 * j)
          noise(1300, 270, 0.12, 0.27, 0.21 * j + 0.066)
        }
        bell(678, 0.83)
        break
      case 'rope':
        noise(1290, 315, 0.84, 0.28)
        t(260, 116, 0.65, 0.11, 'triangle')
        break
      case 'blizzard':
        noise(940, 315, 1.6, 0.39)
        break
      case 'draw':
        t(136 + v * 110, 176 + v * 155, 0.124, 0.095, 'triangle')
        break
      case 'win':
      case 'loss':
        ;(k === 'win' ? [0, 4, 7, 14, 12] : [3, 2, -5]).forEach((n, i) => bell(notes(60 + n), 0.114 * i))
        break
      case 'freeze':
      case 'frostRed':
      case 'cryo':
      case 'powder':
        if (k === 'powder' || k === 'cryo') {
          t(149, 37, 0.56, 0.46)
          noise(2640, 302, 0.86, 0.57)
        }
        ;[441, 660, 884, 1092].forEach((f, i) => bell(f, i * 0.052))
        break
      case 'egg':
      case 'barrel':
      case 'tnt':
      case 'black':
      case 'thud':
        t(146, 32, 0.78, 0.58)
        noise(1640, 96, 0.91, 0.75)
        t(76, 38, 0.7, 0.32, 'triangle', 0.06)
        break
      case 'drill':
        taps(12, 0.045, 515)
        noise(900, 160, 0.51, 0.2)
        break
      case 'yellow':
        t(361, 959, 0.28)
        noise(1420, 570, 0.3, 0.23)
        break
      case 'blue':
        for (let i = 0; i < 3; i++) t(556 + 81 * i, 869, 0.14, 0.14, 'sine', 0.084 * i)
        break
      case 'green':
        t(525, 218, 0.32)
        t(218, 646, 0.37, 0.16, 'sine', 0.24)
        break
      case 'orange':
        t(94, 486, 0.51, 0.24, 'triangle')
        noise(510, 930, 0.49, 0.18)
        break
      case 'white':
        t(765, 208, 0.28)
        t(380, 710, 0.15, 0.13, 'sine', 0.11)
        break
      case 'slide':
        noise(1850, 610, 1.18, 0.36)
        bell(831, 0, 0.069)
        break
      case 'frostHeavy':
      case 'heavy':
        t(215, 62, 0.39, 0.31, 'triangle')
        noise(910, 220, 0.39, 0.27)
        break
      case 'red':
        this.launch('red')
        break
      case 'grunt':
      case 'pig':
      case 'guard':
      case 'minion':
      case 'builder':
      case 'king':
      case 'brute':
      case 'sapper':
        t(172, 326, 0.143, 0.23, 'triangle')
        t(233, 117, 0.186, 0.24, 'triangle', 0.093)
        if (k !== 'grunt') {
          t(361, 64, 0.16, 0.28, 'sine', 0.19)
          noise(940, 180, 0.19, 0.32, 0.17)
        }
        if (k === 'sapper') t(124, 34, 0.38, 0.33)
        break
      case 'wood':
      case 'reinforced':
      case 'fir':
        taps(hit ? 1 : 3, 0.03, k === 'wood' ? 340 : 252)
        noise(1740, 229, 0.167, 0.34)
        break
      case 'glass':
        bell(895)
        bell(1118, 0.051)
        noise(2980, 1250, 0.19, 0.146)
        break
      case 'icicle':
        taps(2, 0.027, 1050)
        break
      case 'snowball':
      case 'thick':
      case 'ice':
        bell(k === 'thick' ? 409 : 643)
        noise(1722, 367, 0.29, 0.287)
        break
      case 'steel':
        bell(289)
        bell(721, 0.018)
        noise(1900, 410, 0.094, 0.31)
        break
      case 'snow':
      case 'feather':
        noise(517, 112, 0.38, 0.49)
        break
      case 'ramp':
      case 'rubber':
        t(136, 498, 0.23, 0.23, 'triangle')
        break
      default:
        t(128, 46, 0.245, 0.29, 'triangle')
        noise(793, 159, 0.24, 0.29)
    }
  }
  dispose() {
    this.track = null
    this.c?.close()
  }
}
