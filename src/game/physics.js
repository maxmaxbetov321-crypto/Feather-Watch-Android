import { GROUND_Y, birdSize } from './levels.js'
const { Bodies, Body, Engine, Events, Composite } = globalThis.Matter
export const STEP = 1000 / 60,
  RADIUS = 108,
  SPEED = 0.205,
  G = 0.325,
  DRAG = 0.999
// Подъёмная сила действует только до первого контакта с целью.
export const air = (map) => (map.slings.length > 1 ? 0.19 : 0.232)
export const pigs = {
  minion: { name: 'Миньон', hp: 16, damageMultiplier: 1.5 },
  pig: { name: 'Средняя', hp: 36, damageMultiplier: 1 },
  guard: { name: 'Капрал', hp: 58, damageMultiplier: 0.65 },
  king: { name: 'Король', hp: 96, damageMultiplier: 0.45 },
  builder: { name: 'Строитель', hp: 45, damageMultiplier: 1.08 },
  brute: { name: 'Громила', hp: 85, damageMultiplier: 0.72 },
  sapper: { name: 'Подрывник', hp: 34, damageMultiplier: 1.12 },
}
export const isPig = (k) => Object.hasOwn(pigs, k)
export const winterPigs = {
  minion: ['Зимний миньон', 18],
  pig: ['Дровосек', 42],
  guard: ['Морозный страж', 68],
  king: ['Ледяной Король', 144],
}
export const FRAGILE_ICE_DENSITY = 0.00085
export const density = {
  snow: 0.00072,
  ice: FRAGILE_ICE_DENSITY,
  glass: 0.00095,
  icicle: 0.00099,
  wood: 0.00185,
  fir: 0.00214,
  rubber: 0.0017,
  tnt: 0.00188,
  barrel: 0.00198,
  cryo: 0.00222,
  thick: 0.00238,
  ramp: 0.00231,
  reinforced: 0.0024,
  stone: 0.00392,
  snowball: 0.00416,
  boulder: 0.00448,
  steel: 0.006,
  minion: 0.0014,
  pig: 0.0016,
  guard: 0.0017,
  king: 0.002,
  builder: 0.0018,
  brute: 0.0038,
  sapper: 0.00165,
}
export function weight(k) {
  const d = density[k]
  return !d ? '' : d < 0.0015 ? 'Лёгкий' : d < 0.003 ? 'Средний' : d < 0.005 ? 'Тяжёлый' : 'Сверхтяжёлый'
}
export const hp = {
  snow: 112,
  fir: 83,
  thick: 139,
  reinforced: 152,
  ramp: 330,
  snowball: 370,
  cryo: 27,
  icicle: 84,
  ice: 21,
  steel: 240,
  rubber: 110,
  boulder: 460,
  barrel: 24,
  wood: 70,
  glass: 28,
  stone: 154,
  tnt: 20,
  ...Object.fromEntries(Object.entries(pigs).map(([k, v]) => [k, v.hp])),
}
// Скорости приведены к одному шагу 60 Гц даже на дробных шагах.
export function impact(target, src, dv, normalY) {
  const k = src.data?.k
  if (k === 'fragment') return 65
  if (k === 'icicle' && !src.isStatic) return 400
  const above = src.position.y < target.position.y
  const down = above
    ? 0
    : Math.min(dv, Math.max(0, Body.getVelocity(target).y - Body.getVelocity(src).y) * Math.abs(normalY))
  const fall = 1.95 * Math.max(0, down - 1.35) ** 2
  const moving = !src.isStatic && (Body.getSpeed(src) > 0.36 || Math.abs(src.angularVelocity) > 0.006)
  const factor = src.data?.bird ? 2.6 : above && Math.abs(normalY) > 0.32 ? 4.3 : 1.8
  const impulse = moving ? src.mass * dv * factor * (src.density <= 0.001 ? 0.48 : 1) : 0
  const helmet =
    target.data?.k === 'builder' && above && !src.data?.bird && src.mass < 5 && Math.abs(normalY) > 0.5
  return Math.max(
    fall,
    impulse * (helmet ? 0.28 : 1),
    src.isStatic || src.data?.bird ? 1.05 * Math.max(0, dv - 2) ** 2 : 0,
  )
}
export function vector(dx, dy, side, both = false) {
  const f = Math.min(1, RADIUS / (Math.hypot(dx, dy) || 1)) * SPEED
  return { x: both ? dx * f : (side ? -1 : 1) * Math.max(0, dx * (side ? -1 : 1)) * f, y: dy * f }
}
export function dots(pos, v, wind, gravity = 0.19) {
  let { x, y } = pos,
    vx = v.x,
    vy = v.y
  const points = []
  for (let i = 1; i <= 98; i++) {
    vx = vx * DRAG + wind
    vy = vy * DRAG + gravity
    x += vx
    y += vy
    if (y > GROUND_Y) break
    if (!(i % 4)) points.push({ x, y })
  }
  return points
}
export class World {
  constructor(map, fx = () => {}) {
    this.map = map
    this.fx = fx
    this.time = 0
    this.quiet = 0
    this.next = 0
    this.bodies = new Map()
    this.engine = Engine.create({ enableSleeping: false, positionIterations: 10, velocityIterations: 8 })
    this.gravity()
    this.revision = 0
    this.pending = []
    this.score = 0
    this.blasts = []
    const edges = [-800, ...(map.gaps || []).flat(), map.width + 800]
    this.floors = new Set()
    for (let i = 0; i < edges.length; i += 2) {
      const l = edges[i],
        r = edges[i + 1]
      const floor = Bodies.rectangle((l + r) / 2, GROUND_Y + 80, r - l, 160, {
        isStatic: true,
        friction: 1,
      })
      this.ground ??= floor
      this.floors.add(floor)
      Composite.add(this.engine.world, floor)
    }
    for (const item of map.items) this.add(item)
    for (const b of this.bodies.values())
      if (b.data.hanging) {
        const support = [...this.bodies.values()].find(
          (a) =>
            a !== b &&
            a.data.w &&
            Math.abs(a.position.x - b.position.x) < a.data.w / 2 &&
            Math.abs(a.bounds.max.y - b.bounds.min.y) < 1,
        )
        b.anchor = support?.data.id
      }
    Events.on(this.engine, 'collisionActive', (e) => this.active(e.pairs))
    Events.on(this.engine, 'collisionStart', (event) => this.collide(event.pairs))
  }
  gravity() {
    Object.assign(this.engine.gravity, { x: 0, y: 1, scale: G / STEP ** 2 })
  }
  dispose() {
    this.pending.length = 0
    Events.off(this.engine)
    Composite.clear(this.engine.world, false, true)
    Engine.clear(this.engine)
    this.bodies.clear()
    this.floors.clear()
    this.blasts.length = 0
    this.shot = null
  }
  add(item) {
    const { x, y, w, h, r, k, bird, mini } = item
    const opts = {
      isStatic: false,
      slop: 0.018,
      angle: item.angle || 0,
      density:
        k === 'heavy' || k === 'frostHeavy'
          ? 0.012
          : k === 'egg'
            ? 0.004
            : k === 'fragment'
              ? 0.005
              : bird
                ? mini
                  ? 0.004
                  : k === 'black' || k === 'frostBlack'
                    ? 0.005
                    : 0.0034
                : density[k],
      friction:
        k === 'frostHeavy'
          ? 0.008
          : ['ice', 'reinforced'].includes(k)
            ? 0.033
            : k === 'boulder'
              ? 0.33
              : bird
                ? 0.52
                : 0.84,
      frictionStatic: k === 'ice' ? 1.65 : 2,
      frictionAir: bird ? 1 - DRAG : 0.009,

      restitution: k === 'rubber' ? 0.93 : bird ? 0.19 : 0.025,
      collisionFilter: { group: bird ? -1 : 0 },
    }
    const b = item.slope
      ? Bodies.fromVertices(
          x,
          y,
          [
            [
              { x: (-item.slope * w) / 3, y: h / 3 },
              { x: (2 * item.slope * w) / 3, y: h / 3 },
              { x: (-item.slope * w) / 3, y: (-2 * h) / 3 },
            ],
          ],
          opts,
        )
      : k === 'icicle'
        ? Bodies.fromVertices(
            x,
            y,
            [
              [
                { x: -w / 2, y: -h / 3 },
                { x: w / 2, y: -h / 3 },
                { x: 0, y: (2 * h) / 3 },
              ],
            ],
            opts,
          )
        : item.triangle
          ? Bodies.fromVertices(
              x,
              y,
              [
                [
                  { x: -w / 2, y: h / 3 },
                  { x: 0, y: (-2 * h) / 3 },
                  { x: w / 2, y: h / 3 },
                ],
              ],
              opts,
            )
          : r
            ? Bodies.circle(x, y, r, opts, 32)
            : Bodies.rectangle(x, y, w, h, opts)
    if (item.hanging) {
      Body.setStatic(b, true)
      b.isSensor = true
    }
    b.data = {
      ...item,
      ...(isPig(k) ? { damageMultiplier: pigs[k].damageMultiplier } : {}),
      id: ++this.next,
      hp: item.winter && winterPigs[k] ? winterPigs[k][1] : hp[k] || 1,
    }
    this.bodies.set(b.data.id, b)
    Composite.add(this.engine.world, b)
    this.revision++
    return b
  }
  list() {
    return [...this.bodies.values()].map((b) => ({
      ...b.data,
      ...b.position,
      angle: b.angle,
      ...(b.data.bird ? { vx: b.velocity.x, vy: b.velocity.y, fuse: this.fuse(b) } : {}),
    }))
  }
  fuse(b) {
    const s = this.shot
    if (!s || s.b !== b || s.used || s.hit === null) return 0
    return ['black', 'frostBlack'].includes(s.k) ? Math.min(1, (s.age - s.hit + 1) / 90) : 0
  }
  snapshot() {
    const list = []
    for (const b of this.bodies.values()) {
      // Ещё несколько кадров после остановки доставляют конечную позу даже при потере пакета.
      if (
        b.speed > 0.015 ||
        b.angularSpeed > 0.002 ||
        b.data.bird ||
        !b.lastPose ||
        Math.hypot(b.position.x - b.lastPose.x, b.position.y - b.lastPose.y) > 0.2 ||
        b.lastPose.hp !== b.data.hp
      ) {
        b.lastPose = { ...b.position, hp: b.data.hp }
        b.recent = this.time
      }
      if (this.time - b.recent > 10) continue
      const { id, hp } = b.data
      list.push([
        id,
        +b.position.x.toFixed(1),
        +b.position.y.toFixed(1),
        +b.angle.toFixed(3),
        Math.ceil(hp),
        ...(b.data.bird
          ? [+b.velocity.x.toFixed(2), +b.velocity.y.toFixed(2), b.data.r, +this.fuse(b).toFixed(3)]
          : []),
      ])
    }
    return list
  }
  fire(side, k, v, wind) {
    if (this.shot || this.time < 90) return false
    this.gravity()
    const pos = this.map.slings[side]
    const b = this.add({ ...pos, bird: true, k, r: birdSize(k), team: side })
    b.data.dir = Math.sign(v.x) || (side ? -1 : 1)
    Body.setVelocity(b, this.map.winter ? { x: v.x * 1.25, y: v.y } : v)
    this.shot = { b, k, wind, age: 0, hit: null, used: false, calm: 0 }
    return true
  }
  ability() {
    const s = this.shot
    if (!s || s.used || !this.bodies.has(s.b.data.id)) return false
    if (['green', 'yellow', 'drill'].includes(s.k) && s.hit !== null) return false
    if (![s.b.position.x, s.b.position.y, s.b.velocity.x, s.b.velocity.y].every(Number.isFinite))
      return false
    s.used = true
    const b = s.b,
      { x, y } = b.position,
      { x: vx, y: vy } = b.velocity
    this.fx({
      k: s.k,
      x,
      y,
      r: s.k === 'black' ? 150 : undefined,
      id: s.k === 'black' ? b.data.id : undefined,
    })
    if (s.k === 'frostRed') this.freeze(x, y, 212)
    else if (s.k === 'frostBlack') {
      s.hit ??= s.age
      this.remove(b)
      this.pulverize(x, y, 153)
    } else if (s.k === 'drill') {
      const v = 30 / Math.max(0.01, b.speed)
      s.course = { x: vx * v, y: vy * v }
      s.drillUntil = s.age + 20
      b.data.drilling = true
      Body.setVelocity(b, s.course)
    } else if (s.k === 'black') {
      if (s.hit === null) s.hit = s.age
      this.remove(b)
      this.blasts.push({ x, y, power: 228, r: 150, penetrate: true })
    } else if (s.k === 'red') {
      this.blasts.push({ x, y, power: 48, r: 158 })
    } else if (s.k === 'yellow') {
      const f = Math.min(1.75, 34 / Math.max(0.01, b.speed))
      Body.setVelocity(b, { x: vx * f, y: vy * f })
    } else if (s.k === 'white') {
      const egg = this.add({ k: 'egg', bird: true, x, y: y + 24, r: 13, team: b.data.team })
      Body.setVelocity(egg, { x: vx * 0.12, y: 13 })
      Body.setVelocity(b, { x: vx * 0.72, y: -12 })
    } else if (s.k === 'green') {
      s.turning = { start: s.age, x: vx }
      b.data.turning = true
      Body.setAngularVelocity(b, -b.data.dir * 0.4488)
    } else if (s.k === 'frostHeavy' || s.k === 'heavy') {
      Body.setVelocity(b, { x: vx * 0.68, y: Math.max(19, vy + 9) })
    } else if (s.k === 'orange') {
      this.inflate(b, 44.2)
      s.inflated = s.age
      this.blasts.push({ x, y, r: 155, power: 119, limit: 12 })
    } else {
      this.remove(b)
      for (const d of [-1, 0, 1]) {
        const a = Math.atan2(vy, vx) + d * 0.165,
          speed = Math.max(6, Math.hypot(vx, vy))
        const part = this.add({
          x,
          y: y + d * 19,
          k: 'blue',
          team: b.data.team,
          r: 13,
          bird: true,
          mini: true,
        })
        Body.setVelocity(part, { x: speed * Math.cos(a), y: speed * Math.sin(a) })
        if (!d) s.b = part
      }
    }
    return true
  }
  // Меняем только геометрию одного тела. ID, фильтр, масса и импульс сохраняются.
  inflate(b, r) {
    if (r === b.data.r) return
    const { x, y } = b.position
    if (![x, y, r, b.mass].every(Number.isFinite) || r <= 0) return
    const ref = Bodies.circle(0, 0, r, {}, 32),
      mass = b.mass
    Body.setVertices(
      b,
      ref.vertices.map(({ x, y }) => ({ x, y })),
    )
    b.circleRadius = b.data.r = r
    Body.setMass(b, mass)
    Body.setInertia(b, (ref.inertia * mass) / ref.mass)
    if (y > GROUND_Y - r) Body.setPosition(b, { x, y: GROUND_Y - r })
    this.revision++
  }
  releaseSpike(b) {
    if (!b?.data.hanging) return
    Body.setStatic(b, false)
    b.isSensor = false
    b.data.hanging = false
    Body.setVelocity(b, { x: 0, y: 3 })
    this.revision++
  }
  freeze(x, y, r) {
    this.fx({ k: 'freeze', x, y, r })
    for (const b of this.bodies.values()) {
      const d = b.data
      if (d.bird || d.hp <= 0 || isPig(d.k) || Math.hypot(b.position.x - x, b.position.y - y) > r) continue
      this.releaseSpike(b)
      d.spike = d.k === 'icicle' || d.spike
      d.k = 'ice'
      d.hp = Math.min(d.hp, 14)
      Body.setDensity(b, FRAGILE_ICE_DENSITY)
      b.friction = 0.033
      b.restitution = 0.025
      b.frictionStatic = 1.65
      this.revision++
    }
  }
  pulverize(x, y, r) {
    this.fx({ k: 'powder', x, y, r })
    for (const b of this.bodies.values()) {
      const dist = Math.hypot(b.position.x - x, b.position.y - y)
      if (dist > r || b.data.bird) continue
      this.damage(b, isPig(b.data.k) ? 280 * (1 - (0.84 * dist) / r) : 1e5, true, true)
    }
  }
  active(pairs) {
    if (this.time <= 90) return
    for (const {
      bodyA: a,
      bodyB: b,
      collision: { normal },
    } of pairs) {
      if (a.isSensor || b.isSensor || Math.abs(normal.y) < 0.48) continue
      const [load, pig] = a.position.y < b.position.y ? [a, b] : [b, a]
      if (pig.data?.k === 'cryo' && load.data && !load.isStatic && load.position.y < pig.position.y - 2) {
        if (pig.contact !== this.time) {
          pig.ticks = pig.contact === this.time - 1 ? pig.ticks + 1 : 1
          pig.contact = this.time
          if (pig.ticks >= 4) this.damage(pig, 1000, true)
        }
      }
      if (!isPig(pig.data?.k) || !load.data || load.isStatic || load.data.bird || load.mass < 2.4) continue
      if (
        load.bounds.max.y < pig.position.y - pig.data.r - 2 ||
        Math.abs(Body.getVelocity(load).y - Body.getVelocity(pig).y) > 1.2
      )
        continue
      // Накапливаем давление один раз за кадр, независимо от числа подшагов.
      if (pig.pressTick !== this.time) {
        pig.pressTick = this.time
        pig.load = 0
      }
      const force = load.mass * Math.abs(normal.y)
      if (force > pig.load) pig.load = force
    }
  }
  flight(s) {
    const b = s.b
    if (s.turning) {
      const f = Math.min(1, (s.age - s.turning.start) / 42),
        smooth = f * f * (3 - 2 * f)
      const dir = -b.data.dir
      Body.setVelocity(b, {
        x: s.turning.x * (1 - smooth) + dir * 20 * smooth,
        y: -3.8 * Math.sin(Math.PI * f) - 1.2,
      })
      Body.setAngularVelocity(b, dir * 0.4488)
      if (f >= 1) this.stopTurn(s)
    }
    if (s.drillUntil) {
      if (s.age >= s.drillUntil) {
        s.drillUntil = 0
        b.data.drilling = false
      } else {
        Body.setVelocity(b, s.course)
        if (s.age % 3 === 0) this.fx({ k: 'chips', ...b.position })
      }
    }
  }
  stopTurn(s) {
    s.turning = null
    s.b.data.turning = false
    Body.setAngularVelocity(s.b, 0)
    this.revision++
  }
  iceFloor() {
    for (const pair of this.engine.pairs.list) {
      if (!pair.isActive) continue
      const b = this.floors.has(pair.bodyA) ? pair.bodyB : this.floors.has(pair.bodyB) ? pair.bodyA : null
      if (!b?.data || b.isStatic) continue
      if (b.data.k === 'frostHeavy' && !b.braked) {
        if (!b.glide) this.fx({ k: 'slide', ...b.position, hit: true })
        b.glide ??= 14
        b.glide -= 0.054
        if (b.glide < 3) {
          b.braked = true
          continue
        }
        Body.setVelocity(b, { x: b.glide * (b.data.dir || 1), y: 0 })
        Body.setAngularVelocity(b, 0.028 * (b.data.dir || 1))
        if (!(this.time % 5))
          this.fx({ k: 'chips', x: b.position.x - 22 * (b.data.dir || 1), y: GROUND_Y - 3 })
      } else if (b.speed > 0.12) {
        Body.setVelocity(b, { x: b.velocity.x * 0.61, y: b.velocity.y })
        Body.setAngularVelocity(b, b.angularVelocity * 0.62)
      }
    }
  }
  spikes() {
    for (const b of this.bodies.values()) {
      if (!b.data.hanging) continue
      const support = this.bodies.get(b.anchor)
      if (
        !support ||
        support.data.hp <= 0 ||
        support.speed > 0.42 ||
        Math.abs(support.angle - (support.data.angle || 0)) > 0.05
      )
        this.releaseSpike(b)
    }
  }
  remove(b) {
    this.revision++
    this.bodies.delete(b.data.id)
    Composite.remove(this.engine.world, b)
  }
  damage(b, amount, blast = false, dust = false) {
    const a = b.data
    if (!a || a.bird || a.hp <= 0 || amount < 2) return
    if (a.k === 'steel' && !blast && amount < 1e6) return
    a.hp -= amount * (a.damageMultiplier ?? 1)
    if (a.hp > 0) {
      if (isPig(a.k) && amount > 6 && (b.grunt ?? -30) < this.time - 22) {
        b.grunt = this.time
        this.fx({ k: 'grunt', hit: true, ...b.position })
      }
      return
    }
    const { x, y } = b.position
    const points = isPig(a.k) ? 1000 : ['tnt', 'barrel'].includes(a.k) ? 350 : 150
    this.score += points
    this.fx({ k: dust && !isPig(a.k) ? 'ice' : a.k, x, y, id: a.id, points })
    if (dust && !isPig(a.k)) return
    if (a.k === 'sapper') this.blasts.push({ x, y, r: 104, power: 94 })
    if (a.k === 'cryo') this.blasts.push({ x, y, r: 210, power: 231, cryo: true })
    if (a.k === 'tnt') this.blasts.push({ x, y, r: 235, power: 270, penetrate: true })
    if (a.k === 'barrel') {
      this.blasts.push({ x, y, r: 137, power: 175 })
      this.pending.push({ x, y })
    }
  }
  collide(pairs) {
    const s = this.shot
    if (this.time <= 90) return
    for (const {
      bodyA: a,
      bodyB: b,
      collision: { normal: n },
    } of pairs) {
      if (a.data?.hanging || b.data?.hanging) {
        if (a.data?.hanging) this.releaseSpike(a)
        if (b.data?.hanging) this.releaseSpike(b)
        continue
      }
      for (const projectile of [a, b]) {
        const d = projectile.data
        if (!d?.bird || d.hp <= 0) continue
        if (s && s.hit === null && d.k !== 'fragment') {
          s.hit = s.age
          if (s.turning) this.stopTurn(s)
        }
        if (d.k === 'egg') {
          this.blasts.push({ ...projectile.position, power: 250, r: 186 })
          d.hp = 0
          this.fx({ ...projectile.position, k: 'egg', id: d.id })
        } else if (d.k === 'fragment') {
          d.hp = 0
          this.fx({ ...projectile.position, k: 'fragment', id: d.id, hit: true })
        } else if (!projectile.feathered) {
          projectile.feathered = true
          this.fx({ ...projectile.position, k: 'feather', color: d.k, hit: true })
        }
      }
      const u = Body.getVelocity(a),
        v = Body.getVelocity(b)
      const dv = Math.abs((u.x - v.x) * n.x + (u.y - v.y) * n.y)
      for (const [t, o] of [
        [a, b],
        [b, a],
      ]) {
        if (!t.data) continue
        if (t.data.k === 'cryo' && o.data && !o.isStatic && o.position.y < t.position.y && dv > 0.22)
          this.damage(t, 1000, true)
        if (
          t.data.k === 'brute' &&
          Body.getVelocity(t).y > 5 &&
          dv > 4 &&
          o.position.y > t.position.y &&
          (t.slam ?? -30) < this.time - 24
        ) {
          t.slam = this.time
          this.blasts.push({ ...t.position, power: 98, r: 132, exclude: t })
          this.fx({ k: 'thud', ...t.position })
        }
        if (!o.data) {
          if (isPig(t.data.k) && dv > 0.68) this.damage(t, impact(t, o, dv, n.y))
          continue
        }
        const f = o.data.k
        if (t.data.k === 'ramp' && o.data.bird && Math.abs(v.x - u.x) > 2) {
          o.carry = { x: Math.sign(Body.getVelocity(o).x || 1) * 15, y: -12 }
          continue
        }
        if (isPig(t.data.k) && dv > 0.68) this.damage(t, impact(t, o, dv, n.y))
        if (f === 'icicle' && ['ice', 'thick'].includes(t.data.k)) this.damage(t, 220)
        if (t.data.k === 'snow' && !o.data.drilling && dv > 1 && !o.isStatic) {
          const vel = Body.getVelocity(o)
          o.carry = { x: vel.x * 0.24, y: vel.y * 0.24 }
        }
      }
      if (dv < 2.3) continue
      // Энергия нормальной компоненты, ограничиваем вклад очень тяжёлых плит.
      const mass = Math.min(6, 1 / (a.inverseMass + b.inverseMass))
      const energy = (dv - 1.9) ** 1.55 * Math.sqrt(mass) * 2.05
      for (const [target, src] of [
        [a, b],
        [b, a],
      ]) {
        if (!target.data || target.data.bird) continue
        const k = target.data.k,
          f = src.data?.k
        if (isPig(k)) continue
        if (k === 'ramp' && src.data?.bird) continue
        if (src.data?.drilling) {
          if (['snow', 'fir', 'ice', 'wood', 'glass'].includes(k)) {
            this.damage(target, 300)
            src.carry = s.course
            continue
          }
          s.drillUntil = 0
          src.data.drilling = false
        }
        if (k === 'snow') {
          this.damage(target, energy * 0.16)
          continue
        }
        if (f === 'frostHeavy' && src.glide && k !== 'ice') src.glide -= 1.35
        if (f === 'frostHeavy' && ['stone', 'steel', 'thick', 'snowball'].includes(k)) {
          src.braked = true
        }
        const bonus =
          (f === 'yellow' && k === 'wood') ||
          (f === 'blue' && k === 'glass') ||
          (f === 'black' && k === 'stone')
        this.damage(
          target,
          f === 'fragment'
            ? 68
            : f === 'heavy' || f === 'frostHeavy'
              ? energy * 4.5
              : f === 'boulder' || f === 'snowball'
                ? energy * 2.2
                : energy * (bonus ? 2.8 : k === 'stone' ? 0.55 : 1),
        )
        if (
          ['heavy', 'frostHeavy', 'yellow'].includes(f) &&
          target.data.hp <= 0 &&
          Body.getSpeed(src) > 5
        ) {
          src.carry = { x: Body.getVelocity(src).x * 0.88, y: Body.getVelocity(src).y * 0.88 }
        }
        if (target.data.hp > 0 && energy > 12 && (target.lastSound ?? -10) < this.time - 8) {
          this.fx({ k, ...target.position, hit: true })
          target.lastSound = this.time
        }
      }
    }
  }
  blast({ x, y, power, r, penetrate, cryo, exclude, limit = 23 }) {
    for (const b of this.bodies.values()) {
      if (b === exclude || b.data.hp <= 0 || b.data.bird) continue
      const dx = b.position.x - x,
        dy = b.position.y - y,
        dist = Math.hypot(dx, dy) || 1
      const weight = 1 - dist / r
      if (weight <= 0) continue
      this.releaseSpike(b)
      const push = Math.min(limit * 0.8, (power * 0.11 * weight) / Math.sqrt(Math.max(0.4, b.mass / 3)))
      Body.setVelocity(b, {
        x: b.velocity.x + (dx / dist) * push,
        y: b.velocity.y + (dy / dist - 0.42) * push,
      })
      this.damage(b, power * weight, penetrate && dist < 116)
    }
    if (cryo) this.freeze(x, y, r)
  }
  step() {
    this.time++
    const s = this.shot
    if (s) {
      s.age++
      this.flight(s)
    }
    // Численная погрешность контактов в высокой кладке накапливает поперечный дрейф.
    // Усиливаем трение покоя только для микросмещений в действующем контакте.
    // Не изменяем Y, скорость падения или флаг сна. Утрата опоры действует на первом шаге.
    this.quiet = s ? 0 : this.quiet + 1
    const resting = this.quiet > 90
    if (resting)
      for (const b of this.bodies.values()) {
        b.beforeX = b.position.x
        b.beforeY = b.position.y
        b.beforeAngle = b.angle
      }
    // Длина свободного подшага ускорителя не больше 9 единиц.
    const sub =
      s && ['yellow', 'drill'].includes(s.k) ? Math.min(6, Math.max(1, Math.ceil(s.b.speed / 9))) : 1
    for (let j = 0; j < sub; j++) {
      if (s)
        for (const b of this.bodies.values())
          if (b.data.bird && (s.hit === null || b.position.y < GROUND_Y - 27))
            Body.applyForce(b, b.position, {
              x: (b.mass * s.wind) / STEP ** 2,
              y:
                b === s.b && s.hit === null && !s.drillUntil
                  ? (b.mass * (air(this.map) - G)) / STEP ** 2
                  : 0,
            })
      Engine.update(this.engine, STEP / sub)
      if (sub > 1)
        for (const b of this.bodies.values())
          if (b.carry) {
            Body.setVelocity(b, b.carry)
            delete b.carry
          }
    }
    if (this.map.winter && this.time > 90) this.iceFloor()
    if (this.time > 90) this.spikes()
    for (const b of this.bodies.values()) {
      if (b.pressTick === this.time) {
        b.pressure = (b.pressure || 0) + b.load * 0.13
        if (b.pressure >= 3) {
          this.damage(b, b.pressure)
          b.pressure = 0
        }
      } else b.pressure = 0
    }
    if (resting) {
      for (const pair of this.engine.pairs.list)
        if (pair.isActive) {
          pair.bodyA.touchTick = this.time
          pair.bodyB.touchTick = this.time
        }
      for (const b of this.bodies.values()) {
        if (
          b.touchTick !== this.time ||
          b.data.bird ||
          b.speed > 0.12 ||
          Math.abs(b.position.y - b.beforeY) > 0.12
        )
          continue
        if (Math.abs(b.position.x - b.beforeX) < 0.07 && Math.abs(b.angle - b.beforeAngle) < 0.0015) {
          Body.setPosition(b, { x: b.beforeX, y: b.position.y })
          Body.setAngle(b, b.beforeAngle)
        }
      }
    }
    if (s) {
      if (['black', 'frostBlack'].includes(s.k) && !s.used && s.hit !== null && s.age - s.hit >= 90)
        this.ability()
      if (s.k === 'orange' && !s.used && s.hit !== null && s.age - s.hit >= 60) this.ability()
      if (s.inflated !== undefined && s.age - s.inflated >= 150) {
        this.inflate(s.b, 17)
        delete s.inflated
      }
    }
    for (const b of this.bodies.values())
      if (b.position.y > GROUND_Y + 65 || b.position.x < -90 || b.position.x > this.map.width + 90) {
        if (b.data.bird) {
          if (s && s.hit === null) s.hit = s.age
          this.fx({ k: 'out', id: b.data.id, ...b.position })
          this.remove(b)
        } else this.damage(b, 1e6)
      }
    while (this.blasts.length) this.blast(this.blasts.shift())
    // Осколки создаются после расчёта контактов, не внутри collisionStart.
    let count = [...this.bodies.values()].filter((b) => b.data.k === 'fragment').length
    for (const { x, y } of this.pending.splice(0)) {
      for (let i = 0; i < 7 && count < 32; i++, count++) {
        const a = -0.18 - (i * (Math.PI - 0.36)) / 6
        const f = this.add({ k: 'fragment', bird: true, r: 7, x, y })
        f.expire = this.time + 75
        Body.setVelocity(f, { x: Math.cos(a) * 13, y: Math.sin(a) * 13 })
      }
    }
    let moving = false
    for (const b of this.bodies.values()) {
      if (b.carry) {
        Body.setVelocity(b, b.carry)
        delete b.carry
      }
      if (b.data.hp <= 0 || b.expire <= this.time) this.remove(b)
      else if (!b.isSleeping && (b.speed > 0.27 || b.angularSpeed > 0.025)) moving = true
    }
    if (!s) return false
    s.calm = moving ? 0 : s.calm + 1
    if (s.hit === null && s.age > 360) s.hit = s.age
    if (
      s.hit === null ||
      (s.age - s.hit < 300 &&
        (s.calm < 32 ||
          s.inflated !== undefined ||
          (['black', 'frostBlack', 'orange'].includes(s.k) && !s.used && this.bodies.has(s.b.data.id))))
    )
      return false
    for (const b of this.bodies.values()) {
      if (b.data.bird) this.remove(b)
    }
    this.shot = null
    return true
  }
}
