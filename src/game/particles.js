const colors = {
  fir: ['#986337', '#ffce9c'],
  drill: ['#ffc267', '#fff3b7'],
  ...Object.fromEntries(
    [
      'frostRed',
      'frostBlack',
      'frostHeavy',
      'snow',
      'snowball',
      'chips',
      'thick',
      'powder',
      'cryo',
      'freeze',
      'icicle',
      'ramp',
      'reinforced',
    ].map((k) => [k, ['#f3ffff', '#7beaff']]),
  ),
  ice: ['#e4ffff', '#64d5ff'],
  steel: ['#d9e7fc', '#425471'],
  rubber: ['#ff81bc', '#ffed9e'],
  white: ['#fffcff', '#ffe68d'],
  green: ['#b6ff64', '#29b064'],
  orange: ['#ffb530', '#ff744a'],
  heavy: ['#ff574a', '#912541'],
  wood: ['#ffdc7b', '#b35728'],
  glass: ['#bcfcff', '#35dbff'],
  stone: ['#74839c', '#d5e6eb'],
  red: ['#ff822b', '#ffefb3'],
  blue: ['#eaffff', '#46d8ff'],
  yellow: ['#fff092', '#fff'],
}
export class Particles {
  list = []
  puff(x, y) {
    this.list.push({
      x,
      y,
      t: 0,
      life: 31,
      smoke: true,
      color: '#503954',
      size: 4,
      vx: Math.random() - 0.5,
      vy: -0.8,
    })
  }
  emit({ x, y, k, hit, points, color, r }) {
    const burst = ['powder', 'cryo', 'black', 'egg', 'tnt', 'barrel', 'fragment'].includes(k),
      palette = colors[color || k] || (burst ? ['#ff6421', '#ffde45'] : ['#b9ed57', '#5bb970'])
    const add = (p) => this.list.push({ x, y, t: 0, ...p })
    for (let i = 0; i < (k === 'chips' ? 4 : hit ? 5 : k === 'powder' ? 132 : burst ? 52 : 17); i++) {
      const a = Math.random() * Math.PI * 2,
        v = (1 + Math.random() * 6) * (burst ? 2 : 1),
        smoke = burst && i % 3 === 0
      add({
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - 2,
        size: smoke ? 12 : 3 + Math.random() * 8,
        life: 25 + Math.random() * 30,
        color: smoke ? (k === 'powder' ? '#d8faff' : '#645276') : palette[i % 2],
        smoke,
        feather: k === 'feather' || k === 'blue',
        ice: ['ice', 'powder', 'chips', 'freeze'].includes(k),
        flash: k === 'yellow',
      })
    }
    if (!hit && k !== 'chips')
      add({
        ring: true,
        cold: !!r && k !== 'black',
        life: 23,
        size: r || (burst ? 215 : k === 'red' ? 152 : 52),
      })
    if (points) add({ text: '+' + points, life: 63 })
    if (this.list.length > 800) this.list.splice(0, this.list.length - 800)
  }
  draw(c, dt) {
    c.save()
    for (const p of this.list) {
      p.t += dt
      const t = Math.min(1, p.t / p.life)
      c.save()
      c.globalAlpha = 1 - t
      if (p.text) {
        c.font = '1000 26px Arial'
        c.lineWidth = 5
        c.strokeStyle = '#362743'
        c.fillStyle = '#ffed70'
        c.strokeText(p.text, p.x - 22, p.y - t * 96)
        c.fillText(p.text, p.x - 22, p.y - t * 96)
      } else if (p.ring) {
        c.lineWidth = 8 * (1 - t)
        c.strokeStyle = p.cold ? '#b5ffff' : '#fffac9'
        c.beginPath()
        c.arc(p.x, p.y, p.size * (1 - (1 - t) ** 2), 0, 7)
        c.stroke()
        if (p.cold) {
          c.fillStyle = '#41e8ff55'
          c.fill()
          c.setLineDash([8, 7])
          c.beginPath()
          c.arc(p.x, p.y, p.size, 0, 7)
          c.lineWidth = 3
          c.stroke()
        }
      } else {
        p.x += p.vx * dt
        p.y += p.vy * dt
        p.vy += (p.smoke ? -0.06 : 0.24) * dt
        c.translate(p.x, p.y)
        c.rotate(p.t * 0.17)
        c.fillStyle = p.color
        if (p.smoke) {
          c.globalAlpha *= 0.52
          c.beginPath()
          c.arc(0, 0, p.size + t * 32, 0, 7)
          c.fill()
        } else if (p.feather) {
          c.beginPath()
          c.ellipse(0, 0, p.size * 1.45, p.size * 0.42, 0, 0, Math.PI * 2)
          c.fill()
          c.fillStyle = '#fff2d6'
          c.fillRect(-p.size, 0, p.size * 2, 1)
        } else if (p.ice || p.flash) {
          c.beginPath()
          c.moveTo(-p.size, 0)
          c.lineTo(0, p.size * 0.85)
          c.lineTo(p.size * (p.flash ? 5 : 1.3), 0)
          c.fill()
        } else c.fillRect(0, 0, p.size, p.size * 0.48)
      }
      c.restore()
    }
    c.restore()
    this.list = this.list.filter((p) => p.t < p.life)
  }
}
