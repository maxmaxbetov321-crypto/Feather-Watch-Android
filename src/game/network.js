import { arenas } from './duelMaps.js'
import { validate } from './maps.js'
function readArena(d) {
  if (Number.isInteger(d) && d >= 0 && d < arenas.length) return d
  if (d?.type === 'duel')
    try {
      return validate(d)
    } catch {}
  return null
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
const clean = (s) =>
  String(s || 'Пилот')
    .replace(/[\x00-\x1f\u202a-\u202e]/g, '')
    .slice(0, 32)

export class Network {
  constructor(api, update, receive, depart) {
    this.api = api
    this.update = update
    this.receive = receive
    this.depart = depart
    this.off = api.listen((key, p) => {
      if (!this.room) return
      if (key === 'depart') return this.close(p)
      if (key === 'member') {
        this.connected = true
        this.hello()
        return
      }
      this.accept(p)
    })
  }
  open(room, name) {
    this.room = room
    this.host = room.host
    this.me = room.host ? 0 : 1
    this.names = ['', '']
    this.names[this.me] = clean(name)
    this.ready = [false, false]
    this.again = [false, false]
    this.arena = 0
    this.round = ''
    this.connected = false
    this.rtt = null
    this.dual = false
    this.update()
    this.timer = setInterval(() => {
      if (!this.connected) return
      if (!this.names[1 - this.me]) this.hello()
      this.send('PING', performance.now())
    }, 2000)
  }
  close(reason) {
    clearInterval(this.timer)
    this.partial = null
    this.api.leave()
    this.room = null
    if (reason) this.depart(reason)
  }
  hello() {
    this.send('HELLO', { arena: this.arena, ready: this.ready[this.me] })
  }
  send(t, d, n = 0) {
    if (!this.room || !this.connected) return
    // Оставляем оба канала Steam без изменений. Большие надёжные сообщения
    // собираются в порядке доставки внутри одной комнаты до разбора данных.
    if (['FULL_SYNC', 'FIRE', 'ABILITY', 'ARENA', 'HELLO', 'READY', 'MATCH_START'].includes(t)) {
      const data = JSON.stringify(d)
      if (data?.length > 12000) {
        const total = Math.ceil(data.length / 12000)
        for (let i = 0; i < total; i++)
          this.api.send({ t, n, r: this.round, part: i, total, d: data.slice(i * 12000, (i + 1) * 12000) })
        return
      }
    }
    this.api.send({ t, d, n, r: this.round })
  }
  choose(i) {
    i = readArena(i)
    if (!this.host || i === null) return
    this.arena = i
    this.ready = [false, false]
    this.send('ARENA', i)
    this.update()
  }
  toggle() {
    this.ready[this.me] = !this.ready[this.me]
    this.send('READY', { arena: this.arena, ready: this.ready[this.me] })
    this.update()
  }
  start(replay = false) {
    if (!this.host || !(replay ? this.again : this.ready).every(Boolean)) return
    this.round = crypto.randomUUID()
    this.again = [false, false]
    this.send('MATCH_START', this.arena)
    this.receive('MATCH_START', this.arena)
  }
  rematch() {
    this.again[this.me] = true
    this.send('REMATCH', true)
    this.update()
    if (this.host) this.start(true)
  }
  accept(m) {
    if (!m || typeof m.t !== 'string') return
    if (m.part !== undefined) {
      if (
        !['FULL_SYNC', 'FIRE', 'ABILITY', 'ARENA', 'HELLO', 'READY', 'MATCH_START'].includes(m.t) ||
        !Number.isInteger(m.total) ||
        m.total < 2 ||
        m.total > 20 ||
        typeof m.d !== 'string' ||
        m.d.length > 12000
      )
        return
      if (m.part === 0) this.partial = { t: m.t, r: m.r, n: m.n, total: m.total, data: [] }
      const p = this.partial
      if (
        !p ||
        p.t !== m.t ||
        p.r !== m.r ||
        p.n !== m.n ||
        p.total !== m.total ||
        p.data.length !== m.part
      )
        return
      p.data.push(m.d)
      if (p.data.length < p.total) return
      this.partial = null
      try {
        m = { ...m, d: JSON.parse(p.data.join('')) }
      } catch {
        return
      }
    }
    const { t, d, n, r } = m,
      other = 1 - this.me
    if (t === 'PING') return this.send('PONG', d)
    if (t === 'PONG') {
      if (Number.isFinite(d)) this.rtt = Math.max(0, Math.round(performance.now() - d))
      return this.update(true)
    }
    if (t === 'HELLO' && !this.round) {
      const first = !this.names[other]
      this.names[other] = clean(m.name)
      this.dual = !!m.lane && !!this.localLane
      if (!this.host) this.arena = readArena(d?.arena) ?? this.arena
      if (same(d?.arena, this.arena)) this.ready[other] = d.ready === true
      if (first) this.hello()
      return this.update()
    }
    if (!this.names[other]) return
    if (!this.round) {
      if (t === 'ARENA' && !this.host && readArena(d) !== null) {
        this.arena = readArena(d)
        this.ready = [false, false]
      }
      if (t === 'READY' && same(d?.arena, this.arena)) this.ready[other] = d.ready === true
      if (t === 'READY' || t === 'ARENA') return this.update()
    }
    if (
      t === 'MATCH_START' &&
      !this.host &&
      readArena(d) !== null &&
      same(readArena(d), this.arena) &&
      typeof r === 'string' &&
      r.length === 36 &&
      r !== this.round &&
      (this.round ? this.again[this.me] : this.ready[this.me])
    ) {
      this.round = r
      this.again = [false, false]
      return this.receive(t, readArena(d), n)
    }
    if (t === 'MATCH_START' || !this.round || r !== this.round) return
    if (t === 'REMATCH') {
      this.again[other] = true
      this.update()
      if (this.host) this.start(true)
      return
    }
    if (this.host && !['AIM_PREVIEW', 'FIRE', 'ABILITY', 'SHUFFLE_QUEUE'].includes(t)) return
    this.receive(t, d, n)
  }
}
// Клиент рисует мир с задержкой на два снимка, расчётов Matter на клиенте нет.
export class Replica {
  bodies = new Map()
  set(items, frame = 0) {
    this.bodies.clear()
    for (const a of items) this.bodies.set(a.id, { ...a, q: [], frame })
  }
  push({ frame, rows }, now = performance.now()) {
    if (!Number.isInteger(frame) || !Array.isArray(rows)) return
    for (const row of rows) {
      if (!Array.isArray(row) || ![5, 9].includes(row.length) || !row.every(Number.isFinite)) continue
      const [id, x, y, angle, hp, vx, vy, r, fuse] = row,
        b = this.bodies.get(id)
      if (!b || b.frame >= frame) continue
      if (!b.q.length)
        b.q.push({
          at: now - 34,
          x: b.x,
          y: b.y,
          angle: b.angle,
          hp: b.hp,
          vx: b.vx,
          vy: b.vy,
          r: b.r,
          fuse: b.fuse,
        })
      b.frame = frame
      b.q.push({ at: now, x, y, angle, hp, vx, vy, r, fuse })
      if (b.q.length > 8) b.q.shift()
    }
  }
  list(now = performance.now()) {
    const t = now - 67
    for (const b of this.bodies.values()) {
      const q = b.q
      while (q.length > 1 && q[1].at <= t) q.shift()
      if (!q.length) continue
      const a = q[0],
        z = q[1] || a,
        f = Math.max(0, Math.min(1, (t - a.at) / (z.at - a.at || 1)))
      for (const key of ['x', 'y', 'angle']) b[key] = a[key] + (z[key] - a[key]) * f
      if (b.bird && Number.isFinite(z.vx)) {
        for (const key of ['vx', 'vy', 'fuse']) b[key] = (a[key] ?? 0) + ((z[key] ?? 0) - (a[key] ?? 0)) * f
        b.r = a.r || z.r
      }
      b.hp = a.hp
    }
    return [...this.bodies.values()]
  }
}
