// Каждой стороне принадлежит свой экземпляр очереди. Новый цикл восстанавливает набор карты.
export function queues(ammo) {
  return [0, 1].map(() => ({ order: [...ammo], until: 0, cycle: 0 }))
}
export function refreshQueue(q, spent, ammo) {
  const cycle = Math.floor(spent / ammo.length)
  if (cycle !== q.cycle) {
    q.order = [...ammo]
    q.cycle = cycle
  }
}
export function shuffle(order, from, random = Math.random) {
  const next = [...order]
  for (let i = order.length - 1; i > from; i--) {
    const j = from + Math.floor(random() * (i - from + 1))
    ;[next[i], next[j]] = [next[j], next[i]]
  }
  if (next[from] === order[from]) {
    const other = next.findIndex((k, i) => i > from && k !== order[from])
    if (other >= 0) [next[from], next[other]] = [next[other], next[from]]
  }
  return next
}
export function legal(order, next, from) {
  if (!Array.isArray(next) || next.length !== order.length || !next.every((k) => typeof k === 'string'))
    return false
  if (next.slice(0, from).some((k, i) => k !== order[i])) return false
  if (next[from] === order[from] && order.slice(from).some((k) => k !== order[from])) return false
  return JSON.stringify([...order].sort()) === JSON.stringify([...next].sort())
}
