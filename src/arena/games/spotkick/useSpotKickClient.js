/**
 * Spot-Kick Showdown — client side of the WebSocket protocol (API_SPEC §5).
 *
 * Owns the socket: `auth` as the first message (the token is never in the
 * URL), `queue`/`cancel`, `commit`, `leave`, a `ping` every 5 s, and on an
 * unexpected drop during a match: reconnect with backoff, `auth`, then
 * `resume {match_id}`. The server is authoritative for everything; this file
 * only mirrors its messages into reactive state.
 */
import { reactive, onScopeDispose } from 'vue'
import { useArenaSessionStore } from '../../stores/arenaSession'
import { openArenaSocket } from '../../services/realtime'

const PING_MS = 5000
const BACKOFF_MS = [400, 800, 1600, 3000, 3000, 3000]
const RECONNECT_WINDOW_MS = 12_000 // server keeps the seat for 10 s (+ slack)

export function useSpotKickClient() {
  const session = useArenaSessionStore()

  const s = reactive({
    phase: 'idle', // idle | connecting | queued | matched | playing | ended
    connection: 'offline', // offline | online | reconnecting
    searchMs: 5000,
    searchEndsAt: 0,
    matchId: null,
    you: 'a',
    opponent: null, // { username, is_cpu, elo, id? }
    mode: null, // live | cpu
    rounds: 5,
    turnMs: 8000,
    round: null, // { round, shooter, role, deadlineAt, committed, oppCommitted, myChoice }
    history: [], // round_result messages
    score: { a: 0, b: 0 },
    reveal: null, // latest round_result, drives the animation
    oppStatus: 'connected', // connected | disconnected | cpu
    oppReconnectAt: 0,
    cpuTookOver: false,
    end: null, // match_end
    error: null, // i18n key under arena.* (e.g. 'spotkick.matchError')
    lostByDisconnect: false,
    clockOffset: 0, // serverMs - localMs
  })

  let ws = null
  let intent = null // 'queue' | 'resume'
  let pingTimer = null
  let reconnectTimer = null
  let dropAt = 0
  let attempt = 0
  let closingOnPurpose = false
  let disposed = false
  let authRetried = false

  const serverToLocal = (iso) => Date.parse(iso) - s.clockOffset

  function send(msg) {
    if (ws && ws.readyState === 1) ws.send(JSON.stringify(msg))
  }

  function setOffset(serverIso, rtt = 0) {
    const sv = Date.parse(serverIso)
    if (Number.isFinite(sv)) s.clockOffset = sv + rtt / 2 - Date.now()
  }

  function stopTimers() {
    clearInterval(pingTimer)
    pingTimer = null
  }

  async function connect() {
    closingOnPurpose = false
    let token
    try {
      token = await session.ensure()
    } catch {
      fail('errors.session')
      return
    }
    if (disposed) return
    let sock
    try {
      sock = await openArenaSocket()
    } catch {
      onClosed({ code: 1006 })
      return
    }
    if (disposed) { try { sock.close(1000) } catch { /* ignore */ } return }
    ws = sock
    sock.onopen = () => {
      if (ws !== sock) return
      sock.send(JSON.stringify({ type: 'auth', token }))
    }
    sock.onmessage = (ev) => {
      if (ws !== sock) return
      let msg
      try { msg = JSON.parse(ev.data) } catch { return }
      handle(msg)
    }
    sock.onerror = () => {}
    sock.onclose = (ev) => {
      if (ws !== sock) return
      onClosed(ev)
    }
  }

  function onClosed(ev) {
    stopTimers()
    ws = null
    s.connection = 'offline'
    if (closingOnPurpose || disposed) return
    if (ev?.code === 4409) {
      // No username yet: the PlayGate shows the username prompt.
      session.needsUsername = true
      s.phase = 'idle'
      return
    }
    if (ev?.code === 4401) {
      // Token refused: refresh the session, then reconnect ONCE with the same intent.
      session.invalidate()
      if (!authRetried) {
        authRetried = true
        intent = intent || (s.matchId ? 'resume' : 'queue')
        connect()
        return
      }
      fail('errors.session')
      return
    }
    const inMatch = s.matchId && (s.phase === 'matched' || s.phase === 'playing')
    if (!inMatch) {
      if (s.phase === 'queued' || s.phase === 'connecting') {
        s.phase = 'idle'
        s.error = 'errors.network'
      }
      return
    }
    if (!dropAt) { dropAt = Date.now(); attempt = 0 }
    scheduleReconnect()
  }

  function scheduleReconnect() {
    s.connection = 'reconnecting'
    if (Date.now() - dropAt > RECONNECT_WINDOW_MS) {
      s.lostByDisconnect = true
      s.phase = 'ended'
      s.connection = 'offline'
      return
    }
    const wait = BACKOFF_MS[Math.min(attempt, BACKOFF_MS.length - 1)]
    attempt += 1
    clearTimeout(reconnectTimer)
    reconnectTimer = setTimeout(() => {
      intent = 'resume'
      connect().then(() => {
        // If the socket dies before `hello`, onClosed schedules the next try.
      })
    }, wait)
  }

  function fail(key) {
    s.error = key
    s.phase = s.matchId ? 'ended' : 'idle'
  }

  function startRound(r) {
    s.phase = 'playing'
    s.reveal = null
    s.round = {
      round: r.round,
      shooter: r.shooter,
      role: r.your_role,
      deadlineAt: serverToLocal(r.deadline),
      turnMs: r.turn_ms || s.turnMs,
      committed: Boolean(r.you_committed),
      oppCommitted: Boolean(r.opponent_committed),
      myChoice: null,
    }
  }

  function handle(msg) {
    switch (msg.type) {
      case 'hello':
        authRetried = false
        setOffset(msg.server_now)
        s.connection = 'online'
        clearInterval(pingTimer)
        pingTimer = setInterval(() => send({ type: 'ping', t: Date.now() }), PING_MS)
        if (intent === 'queue') send({ type: 'queue', game: 'spotkick' })
        if (intent === 'resume' && s.matchId) send({ type: 'resume', match_id: s.matchId })
        intent = null
        break
      case 'pong':
        if (msg.server_now && Number.isFinite(msg.t)) setOffset(msg.server_now, Date.now() - msg.t)
        break
      case 'queued':
        s.phase = 'queued'
        s.searchMs = msg.search_ms || 5000
        s.searchEndsAt = Date.now() + s.searchMs
        break
      case 'matched':
        s.phase = 'matched'
        s.matchId = msg.match_id
        s.you = msg.you
        s.opponent = { ...msg.opponent }
        s.mode = msg.mode
        s.rounds = msg.rounds || 5
        s.turnMs = msg.turn_ms || 8000
        s.history = []
        s.score = { a: 0, b: 0 }
        s.oppStatus = msg.opponent?.is_cpu ? 'cpu' : 'connected'
        s.cpuTookOver = false
        break
      case 'round_start':
        startRound(msg)
        break
      case 'opponent_committed':
        if (s.round && s.round.round === msg.round) s.round.oppCommitted = true
        break
      case 'round_result':
        if (!s.history.some((h) => h.round === msg.round)) s.history.push(msg)
        s.score = { ...msg.score }
        s.reveal = msg
        if (s.round && s.round.round === msg.round) s.round.committed = true
        break
      case 'opponent_disconnected':
        s.oppStatus = 'disconnected'
        s.oppReconnectAt = msg.reconnect_deadline ? serverToLocal(msg.reconnect_deadline) : Date.now() + 10_000
        break
      case 'opponent_reconnected':
        s.oppStatus = 'connected'
        break
      case 'opponent_replaced_by_cpu':
        s.oppStatus = 'cpu'
        s.cpuTookOver = true
        s.opponent = { ...(s.opponent || {}), is_cpu: true }
        break
      case 'match_state': {
        dropAt = 0
        attempt = 0
        s.connection = 'online'
        s.matchId = msg.match_id || s.matchId
        if (msg.you) s.you = msg.you
        if (msg.opponent) s.opponent = { ...msg.opponent }
        if (msg.mode) s.mode = msg.mode
        if (msg.turn_ms) s.turnMs = msg.turn_ms
        if (msg.score) s.score = { ...msg.score }
        if (Array.isArray(msg.history)) s.history = msg.history.map((h) => ({ ...h }))
        if (msg.opponent_status) s.oppStatus = msg.opponent_status
        if (msg.reconnect_deadline) s.oppReconnectAt = serverToLocal(msg.reconnect_deadline)
        // Spec: flat fields (round, shooter, your_role, deadline, committed, finished).
        // `current` is accepted too (older mock shape).
        const cur = msg.current || (msg.round && !msg.finished && msg.deadline
          ? { round: msg.round, shooter: msg.shooter, your_role: msg.your_role, deadline: msg.deadline,
              turn_ms: msg.turn_ms, you_committed: Boolean(msg.committed) }
          : null)
        const resolved = cur && s.history.some((h) => h.round === cur.round)
        if (cur && !resolved) startRound(cur)
        else s.phase = s.history.length ? 'playing' : 'matched'
        break
      }
      case 'match_end':
        dropAt = 0
        s.end = { ...msg }
        if (msg.score) s.score = { ...msg.score }
        s.round = null
        s.phase = 'ended'
        closeQuietly()
        break
      case 'error':
        handleError(msg)
        break
      default:
        break
    }
  }

  function handleError(msg) {
    if (msg.code === 4621 && (s.phase === 'queued' || s.phase === 'connecting')) {
      // Already in a match (e.g. another tab).
      fail('spotkick.alreadyInMatch')
      closeQuietly()
      return
    }
    if (msg.code === 4620 || msg.code === 4409) {
      session.needsUsername = true
      s.phase = 'idle'
      closeQuietly()
      return
    }
    if (s.connection === 'reconnecting' || (dropAt && s.matchId)) {
      // resume refused: the seat is gone, the leaver lost.
      s.lostByDisconnect = true
      s.phase = 'ended'
      closeQuietly()
      return
    }
    if (s.phase === 'queued' || s.phase === 'connecting') {
      fail('errors.generic')
      closeQuietly()
    }
    // A rejected commit (late, duplicate) is harmless: the server auto-picks.
  }

  function closeQuietly() {
    closingOnPurpose = true
    stopTimers()
    clearTimeout(reconnectTimer)
    try { ws?.close(1000) } catch { /* ignore */ }
    ws = null
    s.connection = 'offline'
  }

  function resetMatch() {
    Object.assign(s, {
      matchId: null, opponent: null, mode: null, round: null, history: [], score: { a: 0, b: 0 },
      reveal: null, oppStatus: 'connected', cpuTookOver: false, end: null, error: null,
      lostByDisconnect: false,
    })
    dropAt = 0
    attempt = 0
  }

  async function findMatch() {
    closeQuietly()
    resetMatch()
    s.phase = 'connecting'
    intent = 'queue'
    await connect()
  }

  function cancel() {
    send({ type: 'cancel' })
    closeQuietly()
    resetMatch()
    s.phase = 'idle'
  }

  function commit(choice) {
    const r = s.round
    if (!r || r.committed || s.phase !== 'playing') return
    r.committed = true
    r.myChoice = choice
    send({ type: 'commit', match_id: s.matchId, round: r.round, choice })
  }

  function leave() {
    if (s.matchId) send({ type: 'leave', match_id: s.matchId })
  }

  function backToLobby() {
    closeQuietly()
    resetMatch()
    s.phase = 'idle'
  }

  function dispose() {
    disposed = true
    closeQuietly()
  }
  onScopeDispose(dispose)

  return { state: s, findMatch, cancel, commit, leave, backToLobby, dispose }
}
