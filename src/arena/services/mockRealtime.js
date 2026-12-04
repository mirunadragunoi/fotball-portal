/**
 * Mock of the Spot-Kick Showdown WebSocket service (API_SPEC §5).
 * `MockArenaSocket` quacks like a browser WebSocket (readyState, send, close,
 * onopen/onmessage/onclose/onerror), so spotkickClient.js runs unchanged.
 * Matchmaking always ends with the CPU after 5 s (no second human in a mock).
 */
import { state, playerFromToken, isoNow, rid, addPoints } from './mockState'

const SEARCH_MS = 5000
const TURN_MS = 8000
const GRACE_MS = 1500
const NEXT_ROUND_MS = 1700
const RECONNECT_MS = 10_000
const SAVE = { soft: 0.9, normal: 0.7, hard: 0.45 }
const MISS = { soft: 0.02, normal: 0.08, hard: 0.25 }
const DIRS = ['L', 'C', 'R']
const POWERS = ['soft', 'normal', 'hard']
const pick = (a) => a[Math.floor(Math.random() * a.length)]

const matches = new Map()
let lastSocket = null

function other(side) {
  return side === 'a' ? 'b' : 'a'
}

function send(conn, msg) {
  conn?.socket?._emit(msg)
}

function publicHistory(m) {
  return m.history.map((h) => ({ ...h }))
}

function currentFor(m) {
  const c = m.current
  if (!c) return { round: m.history.length, finished: Boolean(m.ended) }
  return {
    round: c.round, shooter: c.shooter, your_role: c.shooter === m.human ? 'shooter' : 'keeper',
    deadline: isoNow(c.deadline), turn_ms: TURN_MS, committed: Boolean(c.commits[m.human]), finished: false,
  }
}

function startRound(m) {
  const round = m.history.length + 1
  const shooter = round % 2 === 1 ? 'a' : 'b'
  const deadline = Date.now() + TURN_MS
  const cpuSide = other(m.human)
  const cpuChoice = m.cpuPlan[(round - 1) % m.cpuPlan.length]
  m.current = {
    round, shooter, deadline, commits: {
      [cpuSide]: shooter === cpuSide ? { dir: cpuChoice.dir, power: cpuChoice.power } : { dive: cpuChoice.dive },
    },
    cpuShown: false,
  }
  send(m.conn, {
    type: 'round_start', match_id: m.id, round, shooter,
    your_role: shooter === m.human ? 'shooter' : 'keeper', deadline: isoNow(deadline), turn_ms: TURN_MS,
  })
  // The bot "thinks" for a moment; its choice was fixed at match creation.
  m.timers.push(setTimeout(() => {
    if (m.current?.round !== round) return
    m.current.cpuShown = true
    send(m.conn, { type: 'opponent_committed', round })
  }, 700 + Math.random() * 2200))
  m.timers.push(setTimeout(() => resolveRound(m, round), TURN_MS + GRACE_MS))
}

function resolveRound(m, round) {
  const c = m.current
  if (!c || c.round !== round || m.ended) return
  m.current = null
  const keeper = other(c.shooter)
  const auto = { a: false, b: false }
  let shot = c.commits[c.shooter]
  let dv = c.commits[keeper]
  if (!shot || !shot.dir) { shot = { dir: pick(DIRS), power: pick(POWERS) }; auto[c.shooter] = true }
  if (!dv || !dv.dive) { dv = { dive: pick(DIRS) }; auto[keeper] = true }
  const power = POWERS.includes(shot.power) ? shot.power : 'normal'
  let outcome
  if (shot.dir === dv.dive) outcome = Math.random() < SAVE[power] ? 'save' : 'goal'
  else outcome = Math.random() < MISS[power] ? 'miss' : 'goal'
  if (outcome === 'goal') m.score[c.shooter] += 1
  const result = {
    type: 'round_result', round, shooter: c.shooter, shot: { dir: shot.dir, power }, dive: dv.dive,
    outcome, score: { ...m.score }, auto,
  }
  m.history.push(result)
  send(m.conn, { ...result, match_id: m.id })
  const winner = decided(m)
  if (winner) {
    m.timers.push(setTimeout(() => endMatch(m, winner, 'normal'), 900))
  } else {
    m.timers.push(setTimeout(() => startRound(m), NEXT_ROUND_MS))
  }
}

function decided(m) {
  const r = m.history.length
  const { a, b } = m.score
  if (r <= 10) {
    const remA = 5 - Math.ceil(r / 2)
    const remB = 5 - Math.floor(r / 2)
    if (a > b + remB) return 'a'
    if (b > a + remA) return 'b'
    if (r === 10 && a !== b) return a > b ? 'a' : 'b'
    return null
  }
  if (r % 2 === 0 && a !== b) return a > b ? 'a' : 'b'
  if (r >= 20) return Math.random() < 0.5 ? 'a' : 'b' // unreachable in practice
  return null
}

function endMatch(m, winner, reason) {
  if (m.ended) return
  m.timers.forEach(clearTimeout)
  m.timers = []
  m.current = null
  const p = state.players.get(m.pid)
  let points = 0
  if (p) {
    p.cpu_games += 1
    const won = winner === m.human
    if (won && reason === 'normal') points = addPoints(p, 'spotkick', 2, 'spotkick_cpu', 6)
  }
  m.ended = {
    type: 'match_end', match_id: m.id, winner, reason, forfeit_side: reason === 'forfeit' ? other(winner) : null,
    score: { ...m.score }, elo: null, points_awarded: points,
  }
  send(m.conn, m.ended)
}

function createMatch(conn) {
  const human = Math.random() < 0.5 ? 'a' : 'b'
  const m = {
    id: rid('m_'), pid: conn.pid, human, conn, score: { a: 0, b: 0 }, history: [], current: null,
    timers: [], ended: null, disconnectTimer: null,
    cpuPlan: Array.from({ length: 20 }, () => ({ dir: pick(DIRS), power: pick(POWERS), dive: pick(DIRS) })),
  }
  matches.set(m.id, m)
  conn.matchId = m.id
  send(conn, {
    type: 'matched', match_id: m.id, you: human,
    opponent: { username: 'Arena CPU', is_cpu: true, elo: null }, mode: 'cpu', rounds: 5, turn_ms: TURN_MS,
  })
  m.timers.push(setTimeout(() => startRound(m), 1800))
}

function onMessage(conn, msg) {
  if (!msg || typeof msg !== 'object') return
  if (msg.type === 'auth') {
    const p = playerFromToken(msg.token)
    if (!p) return conn.socket._serverClose(4401, 'unauthorized')
    if (!p.username) return conn.socket._serverClose(4409, 'username required')
    conn.pid = p.id
    return send(conn, { type: 'hello', player: { id: p.id, username: p.username }, server_now: isoNow() })
  }
  if (!conn.pid) return conn.socket._serverClose(4401, 'unauthorized')
  const p = state.players.get(conn.pid)
  switch (msg.type) {
    case 'ping':
      return send(conn, { type: 'pong', t: msg.t, server_now: isoNow() })
    case 'queue': {
      const busy = [...matches.values()].find((x) => x.pid === conn.pid && !x.ended && x.conn && x.conn !== conn)
      if (busy) return send(conn, { type: 'error', code: 4621, message: 'already in a match' })
      clearTimeout(conn.queueTimer)
      send(conn, { type: 'queued', search_ms: SEARCH_MS, queued_at: isoNow() })
      conn.queueTimer = setTimeout(() => createMatch(conn), SEARCH_MS)
      return
    }
    case 'cancel':
      clearTimeout(conn.queueTimer)
      return
    case 'commit': {
      const m = matches.get(msg.match_id)
      if (!m || m.pid !== conn.pid || !m.current || m.current.round !== msg.round) {
        return send(conn, { type: 'error', code: 4622, message: 'commit rejected' })
      }
      if (m.current.commits[m.human]) return
      const role = m.current.shooter === m.human ? 'shooter' : 'keeper'
      const ch = msg.choice || {}
      if (role === 'shooter' && (!DIRS.includes(ch.dir) || !POWERS.includes(ch.power))) {
        return send(conn, { type: 'error', code: 4600, message: 'bad choice' })
      }
      if (role === 'keeper' && !DIRS.includes(ch.dive)) {
        return send(conn, { type: 'error', code: 4600, message: 'bad choice' })
      }
      m.current.commits[m.human] = role === 'shooter' ? { dir: ch.dir, power: ch.power } : { dive: ch.dive }
      // Both sides have committed once the bot has "shown" its choice.
      const round = m.current.round
      const waitBot = m.current.cpuShown ? 250 : Math.max(250, 600 + Math.random() * 900)
      m.timers.push(setTimeout(() => {
        if (m.current?.round !== round) return
        if (!m.current.cpuShown) {
          m.current.cpuShown = true
          send(m.conn, { type: 'opponent_committed', round })
        }
        setTimeout(() => resolveRound(m, round), 200)
      }, waitBot))
      return
    }
    case 'resume': {
      const m = matches.get(msg.match_id)
      if (!m || m.pid !== conn.pid) return send(conn, { type: 'error', code: 4604, message: 'match not found' })
      if (m.ended) return send(conn, { ...m.ended })
      clearTimeout(m.disconnectTimer)
      m.conn = conn
      conn.matchId = m.id
      return send(conn, {
        type: 'match_state', match_id: m.id, you: m.human, mode: 'cpu',
        opponent: { username: 'Arena CPU', is_cpu: true, elo: null }, rounds: 5, turn_ms: TURN_MS,
        score: { ...m.score }, history: publicHistory(m), ...currentFor(m),
      })
    }
    case 'leave': {
      const m = matches.get(msg.match_id)
      if (m && m.pid === conn.pid) endMatch(m, other(m.human), 'forfeit')
      return
    }
    default:
      return send(conn, { type: 'error', code: 4600, message: 'unknown type' })
  }
}

function onClose(conn) {
  clearTimeout(conn.queueTimer)
  const m = conn.matchId && matches.get(conn.matchId)
  if (!m || m.ended || m.conn !== conn) return
  m.conn = null
  // The leaver has 10 s to come back; after that the leaver loses.
  m.disconnectTimer = setTimeout(() => endMatch(m, other(m.human), 'forfeit'), RECONNECT_MS)
}

export class MockArenaSocket {
  constructor(url) {
    this.url = url
    this.readyState = 0
    this.onopen = this.onmessage = this.onclose = this.onerror = null
    this._conn = { socket: this, pid: null, matchId: null, queueTimer: null }
    lastSocket = this
    setTimeout(() => {
      if (this.readyState !== 0) return
      this.readyState = 1
      this.onopen?.({ type: 'open' })
    }, 60 + Math.random() * 80)
  }

  send(data) {
    if (this.readyState !== 1) throw new Error('socket not open')
    const msg = JSON.parse(data)
    setTimeout(() => this.readyState === 1 && onMessage(this._conn, msg), 20 + Math.random() * 40)
  }

  close(code = 1000, reason = '') {
    if (this.readyState >= 2) return
    this._finish(code, reason, true)
  }

  _emit(obj) {
    if (this.readyState !== 1) return
    setTimeout(() => this.readyState === 1 && this.onmessage?.({ data: JSON.stringify(obj) }), 15)
  }

  _serverClose(code, reason) {
    this._finish(code, reason, true)
  }

  _finish(code, reason, wasClean) {
    this.readyState = 3
    onClose(this._conn)
    setTimeout(() => this.onclose?.({ code, reason, wasClean }), 0)
  }
}

/** Dev helper: simulate a network drop of the current socket (tests reconnect + resume). */
export function dropCurrentSocket() {
  if (lastSocket && lastSocket.readyState === 1) lastSocket._finish(1006, 'mock drop', false)
}
