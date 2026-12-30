// Мобильный P2P-транспорт на PeerJS, совместимый с контрактом window.steamAPI
;(function () {
  const PREFIX = 'fw-duel-v5-'
  const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const TAG = 'featherwatch-mobile-5'
  const DEFAULT_ICE = [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
    { urls: 'stun:stun.cloudflare.com:3478' },
    { urls: 'stun:global.stun.twilio.com:3478' },
  ]

  function getIceServers() {
    try {
      const custom = JSON.parse(localStorage.getItem('fw-ice') || 'null')
      if (Array.isArray(custom) && custom.length) return [...DEFAULT_ICE, ...custom]
    } catch {}
    return DEFAULT_ICE
  }

  // Фолбэк для старых Android WebView без crypto.randomUUID
  if (globalThis.crypto && !globalThis.crypto.randomUUID) {
    globalThis.crypto.randomUUID = () =>
      '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, (c) =>
        (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16),
      )
  }

  function defaultNick() {
    let nick = localStorage.getItem('fw-nick')
    if (!nick) {
      nick = 'Пилот-' + Math.floor(1000 + Math.random() * 9000)
      localStorage.setItem('fw-nick', nick)
    }
    return nick
  }

  function makeCode() {
    let s = ''
    for (let i = 0; i < 6; i++) s += ALPHABET[Math.floor(Math.random() * ALPHABET.length)]
    return s
  }

  function formatCode(raw) {
    return raw.slice(0, 3) + '-' + raw.slice(3, 6)
  }

  function parseCode(input) {
    const s = String(input || '')
      .replace(/[\s-]/g, '')
      .toUpperCase()
    if (!/^[A-Z2-9]{6}$/.test(s)) {
      throw Error('Нужен 6-значный код (например, K7M-9P2).')
    }
    return s
  }

  const listeners = new Set()
  let peer = null
  let conn = null
  let roomCode = null
  let epoch = 0
  let idleTimer = null
  let lastSeen = 0
  let readyForPackets = false
  let pendingPackets = []
  let nickname = defaultNick()
  let isHomeCheck = null

  function emit(key, data) {
    for (const fn of listeners) fn(key, data)
  }

  function cleanup(reason) {
    epoch++
    clearInterval(idleTimer)
    idleTimer = null
    readyForPackets = false
    pendingPackets = []
    try {
      conn?.close()
    } catch {}
    try {
      peer?.destroy()
    } catch {}
    conn = null
    peer = null
    roomCode = null
    if (reason) emit('depart', reason)
  }

  function flushPending(gen) {
    if (gen !== epoch) return
    readyForPackets = true
    emit('member', true)
    const list = pendingPackets.splice(0)
    for (const m of list) {
      if (gen === epoch) emit('packet', m)
    }
  }

  function bindConnection(c, gen) {
    conn = c
    lastSeen = Date.now()
    idleTimer = setInterval(() => {
      if (gen !== epoch) return
      if (Date.now() - lastSeen > 25000) cleanup('Нет ответа от соперника. Соединение закрыто.')
    }, 2000)

    c.on('data', (packet) => {
      if (gen !== epoch || !packet || packet.v !== TAG || !packet.m) return
      lastSeen = Date.now()
      if (!readyForPackets) {
        pendingPackets.push(packet.m)
        return
      }
      emit('packet', packet.m)
    })
    c.on('close', () => {
      if (gen === epoch) cleanup('Соперник покинул комнату.')
    })
    c.on('error', () => {
      if (gen === epoch) cleanup('Соединение разорвано.')
    })
  }

  // Аппаратная кнопка «Назад» на Android через Capacitor App plugin
  const capApp = globalThis.Capacitor?.Plugins?.App
  if (capApp?.addListener) {
    capApp.addListener('backButton', () => {
      if (isHomeCheck && isHomeCheck()) {
        capApp.exitApp?.()
      } else {
        window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true }))
      }
    })
  }

  window.steamAPI = {
    isMobile: true,
    bindBack(fn) {
      isHomeCheck = fn
    },
    async status() {
      const ok = typeof window.Peer === 'function'
      return {
        online: ok,
        name: nickname,
        lane: false,
        error: ok ? '' : 'Сетевой модуль PeerJS не загружен.',
      }
    },
    setName(name) {
      const clean = String(name || '')
        .replace(/[\x00-\x1f]/g, '')
        .trim()
        .slice(0, 24)
      nickname = clean || defaultNick()
      localStorage.setItem('fw-nick', nickname)
      return nickname
    },
    async copy() {
      if (!roomCode) return false
      try {
        await navigator.clipboard.writeText(roomCode)
        return true
      } catch {
        try {
          const ta = document.createElement('textarea')
          ta.value = roomCode
          ta.style.position = 'fixed'
          ta.style.opacity = '0'
          document.body.appendChild(ta)
          ta.focus()
          ta.select()
          const ok = document.execCommand('copy')
          ta.remove()
          return ok
        } catch {
          return false
        }
      }
    },
    create() {
      cleanup()
      const gen = ++epoch
      const raw = makeCode()
      const formatted = formatCode(raw)
      return new Promise((resolve) => {
        let settled = false
        const done = (res) => {
          if (settled) return
          settled = true
          clearTimeout(timer)
          resolve(res)
        }
        const timer = setTimeout(() => {
          cleanup()
          done({ error: 'Сервер комнат не ответил. Проверь подключение к интернету.' })
        }, 15000)

        let p
        try {
          p = new window.Peer(PREFIX + raw, {
            debug: 0,
            config: { iceServers: getIceServers() },
          })
        } catch (err) {
          cleanup()
          return done({ error: 'Ошибка запуска сети: ' + String(err?.message || err) })
        }
        peer = p

        p.on('open', () => {
          if (gen !== epoch) return
          roomCode = formatted
          done({ host: true, code: formatted })
        })
        p.on('connection', (incoming) => {
          if (gen !== epoch || conn) {
            try {
              incoming.close()
            } catch {}
            return
          }
          bindConnection(incoming, gen)
          incoming.on('open', () => {
            setTimeout(() => flushPending(gen), 60)
          })
        })
        p.on('error', (err) => {
          if (!settled) {
            cleanup()
            done({ error: 'Не удалось создать комнату: ' + (err?.type || err?.message || 'ошибка сети') })
          } else if (gen === epoch && !conn) {
            cleanup('Потеряна связь с сервером комнат.')
          }
        })
      })
    },
    join(input) {
      cleanup()
      let raw
      try {
        raw = parseCode(input)
      } catch (e) {
        return Promise.resolve({ error: e.message })
      }
      const gen = ++epoch
      const formatted = formatCode(raw)

      return new Promise((resolve) => {
        let settled = false
        const done = (res) => {
          if (settled) return
          settled = true
          clearTimeout(timer)
          resolve(res)
        }
        const timer = setTimeout(() => {
          cleanup()
          done({
            error:
              'Не удалось соединиться (таймаут или строгий NAT провайдера). Попробуйте пересоздать комнату или переключить Wi-Fi / мобильную сеть.',
          })
        }, 16000)

        let p
        try {
          p = new window.Peer(undefined, {
            debug: 0,
            config: { iceServers: getIceServers() },
          })
        } catch (err) {
          cleanup()
          return done({ error: 'Ошибка запуска сети: ' + String(err?.message || err) })
        }
        peer = p

        p.on('open', () => {
          if (gen !== epoch) return
          const c = p.connect(PREFIX + raw, { reliable: true, serialization: 'json' })
          bindConnection(c, gen)
          c.on('open', () => {
            if (gen !== epoch) return
            roomCode = formatted
            done({ host: false, code: formatted })
            setTimeout(() => flushPending(gen), 80)
          })
        })
        p.on('error', (err) => {
          if (!settled) {
            cleanup()
            const msg =
              err?.type === 'peer-unavailable'
                ? 'Комната не найдена. Проверь код.'
                : 'Ошибка подключения: ' + (err?.type || err?.message || 'сеть недоступна')
            done({ error: msg })
          }
        })
      })
    },
    leave() {
      cleanup()
    },
    send(message) {
      if (!conn || !conn.open) return
      const m = message.t === 'HELLO' ? { ...message, name: nickname, lane: false } : message
      try {
        conn.send({ v: TAG, room: roomCode, m })
      } catch {
        cleanup('Ошибка отправки пакета.')
      }
    },
    listen(cb) {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
  }
})()
