/**
 * Mock transport for the Arena REST contract (docs/arena/API_SPEC.md),
 * in memory. Same signature as httpTransport.httpCall.
 */
import { ArenaApiError } from './errors'
import { MOCK_QUESTIONS } from './mockQuestions'
import {
  state, portalFromRef, isoNow, rid, issueToken, playerFromToken, ensurePlayer, deletePlayer,
  publicPlayer, usernameProblem, addPoints, buildBoard, periodStart, TOKEN_TTL_MS,
} from './mockState'

const RULES_VERSION = 1
const QUIZ_MS = 60_000
const WRONG_PENALTY_MS = 3000
const RENAME_DAYS = 30

function fail(status, code, message, extra = {}) {
  throw new ArenaApiError(message, { status, code, data: { error: message, error_code: code, ...extra } })
}

function needPlayer(token) {
  const p = playerFromToken(token)
  if (!p) fail(401, 4602, 'invalid or expired arena token')
  return p
}

function lang(l) {
  const v = String(l || 'en').toLowerCase()
  if (v === 'cz') return 'cs'
  return ['en', 'pl', 'cs', 'ro', 'sk'].includes(v) ? v : 'en'
}

function shuffle(arr) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function makeQuestion(run) {
  const index = run.qIndex
  const src = run.order[index % run.order.length]
  const opts = shuffle(src.options.map((o, i) => ({ o, ok: i === src.a })))
  run.current = {
    id: `q_${index}_${Math.random().toString(16).slice(2, 8)}`,
    correct: opts.findIndex((x) => x.ok),
    shownAt: Date.now(),
  }
  return { id: run.current.id, index, text: src.text, options: opts.map((x) => x.o) }
}

function multiplier(streak) {
  if (streak >= 10) return 2
  if (streak >= 6) return 1.5
  if (streak >= 3) return 1.2
  return 1
}

function board(game, query, token) {
  const p = playerFromToken(token)
  const period = ['day', 'week', 'all'].includes(query.period) ? query.period : 'week'
  const limit = Math.min(50, Math.max(1, Number(query.limit) || 20))
  const portal = p ? p.portal : portalFromRef(query.portal_id, query.portal_name)
  const full = buildBoard(game, period, portal)
  const base = {
    game, period, period_start: periodStart(period).toISOString().slice(0, 10),
  }
  if (!p) {
    return {
      ...base, masked: true, me: null,
      entries: full.slice(0, limit).map((e) => ({
        rank: e.rank, player_id: null, username: null, score: null, is_seed: false, is_me: false,
      })),
    }
  }
  const mine = full.find((e) => e.player_id === p.id)
  return {
    ...base, masked: false,
    entries: full.slice(0, limit).map((e) => ({ ...e, is_me: e.player_id === p.id })),
    me: mine ? { rank: mine.rank, score: mine.score } : null,
  }
}

function rankOf(game, period, p) {
  const e = buildBoard(game, period, p.portal).find((x) => x.player_id === p.id)
  return e ? e.rank : null
}

const routes = [
  ['POST', /^\/football\/arena\/session$/, ({ body }) => {
    const code = String(body?.access_code || '')
    if (!/^\d{6}$/.test(code) || code === '000000') fail(401, 4601, 'invalid access code')
    const p = ensurePlayer(portalFromRef(body?.portal_id, body?.portal_name), code)
    const { token, exp } = issueToken(p.id)
    return {
      token, expires_in: TOKEN_TTL_MS / 1000, expires_at: isoNow(exp), lang: lang(body?.lang),
      needs_username: !p.username, player: publicPlayer(p),
    }
  }],
  ['GET', /^\/football\/arena\/me$/, ({ token }) => {
    const p = needPlayer(token)
    const mine = state.quizResults.filter((r) => r.pid === p.id)
    const best = (period) => {
      const since = periodStart(period).getTime()
      return mine.filter((r) => r.at >= since).reduce((m, r) => Math.max(m, r.score), 0)
    }
    const weekStart = periodStart('week').getTime()
    const pts = (game) => state.ledger.filter((r) => r.pid === p.id && r.game === game && r.at >= weekStart)
      .reduce((s, r) => s + r.pts, 0)
    return {
      player: { ...publicPlayer(p), created_at: p.created_at, rename_available_at: p.rename_available_at },
      stats: {
        quiz: { best_day: best('day'), best_week: best('week'), best_all: best('all'), runs: mine.length, points_week: pts('quiz') },
        spotkick: { elo: p.elo, live_games: p.live_games, wins: p.wins, losses: p.losses, cpu_games: p.cpu_games, points_week: pts('spotkick') },
      },
    }
  }],
  ['GET', /^\/football\/arena\/username\/check$/, ({ query, token }) => {
    const p = playerFromToken(token)
    const reason = usernameProblem(query.username, p?.id)
    return reason ? { available: false, reason } : { available: true }
  }],
  ['POST', /^\/football\/arena\/username$/, ({ body, token }) => {
    const p = needPlayer(token)
    const name = String(body?.username || '')
    if (p.username && p.rename_available_at && Date.parse(p.rename_available_at) > Date.now()) {
      fail(429, 4614, 'rename not allowed yet', { retry_after: p.rename_available_at })
    }
    const reason = usernameProblem(name, p.id)
    const codes = { format: [400, 4610], offensive: [400, 4611], reserved: [400, 4612], taken: [409, 4613] }
    if (reason) fail(codes[reason][0], codes[reason][1], `username ${reason}`)
    p.username = name
    p.rename_available_at = isoNow(Date.now() + RENAME_DAYS * 86400_000)
    return { player: { ...publicPlayer(p), created_at: p.created_at, rename_available_at: p.rename_available_at } }
  }],
  ['POST', /^\/football\/arena\/report$/, ({ body, token }) => {
    const p = needPlayer(token)
    const target = Number(body?.player_id)
    if (!target || target === p.id || !state.players.has(target)) fail(400, 4630, 'report rejected')
    if (state.reports.some((r) => r.from === p.id && r.target === target)) fail(400, 4630, 'duplicate report')
    state.reports.push({ from: p.id, target, reason: body?.reason, context: body?.context })
    return { ok: true }
  }],
  ['DELETE', /^\/football\/arena\/me$/, ({ token }) => {
    const p = needPlayer(token)
    deletePlayer(p.id)
    return { deleted: true }
  }],
  ['POST', /^\/football\/arena\/quiz\/runs$/, ({ token }) => {
    const p = needPlayer(token)
    if (!p.username) fail(409, 4620, 'username required')
    const now = Date.now()
    const run = {
      id: rid('r_'), pid: p.id, startedAt: now, endsAt: now + QUIZ_MS, score: 0, streak: 0,
      correct: 0, answered: 0, qIndex: 0, order: shuffle(MOCK_QUESTIONS), finished: null,
    }
    state.runs.set(run.id, run)
    return {
      run_id: run.id, rules_version: RULES_VERSION, duration_ms: QUIZ_MS, ends_at: isoNow(run.endsAt),
      server_now: isoNow(now), question: makeQuestion(run),
    }
  }],
  ['POST', /^\/football\/arena\/quiz\/runs\/([^/]+)\/answer$/, ({ body, token, m }) => {
    const p = needPlayer(token)
    const run = state.runs.get(m[1])
    if (!run || run.pid !== p.id || run.finished) fail(409, 4621, 'run not open')
    const now = Date.now()
    if (now >= run.endsAt) {
      return { correct: false, correct_index: run.current.correct, gained: 0, score: run.score, streak: run.streak, time_left_ms: 0, next_question: null, finished: true }
    }
    if (body?.question_id !== run.current.id) fail(409, 4622, 'answer rejected')
    const serverElapsed = now - run.current.shownAt
    const clientElapsed = Number(body?.client_elapsed_ms)
    const elapsed = Number.isFinite(clientElapsed)
      ? Math.min(serverElapsed, Math.max(serverElapsed - 1500, clientElapsed))
      : serverElapsed
    const ok = Number(body?.choice) === run.current.correct
    const correctIndex = run.current.correct
    run.answered += 1
    let gained = 0
    if (ok) {
      run.streak += 1
      run.correct += 1
      const bonus = Math.round(50 * Math.max(0, 1 - elapsed / 10_000))
      gained = Math.round((100 + bonus) * multiplier(run.streak))
      run.score += gained
    } else {
      run.streak = 0
      run.endsAt -= WRONG_PENALTY_MS
    }
    const left = Math.max(0, run.endsAt - Date.now())
    const finished = left <= 0
    run.qIndex += 1
    return {
      correct: ok, correct_index: correctIndex, gained, score: run.score, streak: run.streak,
      time_left_ms: left, next_question: finished ? null : makeQuestion(run), finished,
    }
  }],
  ['POST', /^\/football\/arena\/quiz\/runs\/([^/]+)\/finish$/, ({ token, m }) => {
    const p = needPlayer(token)
    const run = state.runs.get(m[1])
    if (!run || run.pid !== p.id) fail(404, 4604, 'run not found')
    if (run.finished) return run.finished
    const prev = state.quizResults.filter((r) => r.pid === p.id)
    const dayStart = periodStart('day').getTime()
    const prevDayBest = prev.filter((r) => r.at >= dayStart).reduce((mx, r) => Math.max(mx, r.score), 0)
    const prevAllBest = prev.reduce((mx, r) => Math.max(mx, r.score), 0)
    state.quizResults.push({ pid: p.id, portal: p.portal, score: run.score, at: Date.now() })
    let pts = 0
    if (run.score > 0) pts = 1 + (run.score > prevDayBest ? 1 : 0)
    const awarded = addPoints(p, 'quiz', pts, 'quiz', 5)
    run.finished = {
      score: run.score, correct: run.correct, answered: run.answered,
      personal_best: run.score > 0 && run.score > prevAllBest, points_awarded: awarded,
      rank: { day: rankOf('quiz', 'day', p), week: rankOf('quiz', 'week', p), all: rankOf('quiz', 'all', p) },
    }
    return run.finished
  }],
  ['GET', /^\/football\/arena\/leaderboards\/(quiz|spotkick)$/, ({ query, token, m }) => board(m[1], query, token)],
  ['GET', /^\/football\/arena\/home$/, ({ query, token }) => {
    const q = { ...query, period: 'week', limit: 5 }
    const quiz = board('quiz', q, token)
    const spotkick = board('spotkick', q, token)
    return {
      masked: quiz.masked,
      games: [{ slug: 'quiz', kind: 'leaderboard' }, { slug: 'spotkick', kind: 'live' }],
      leaderboards: { quiz, spotkick },
    }
  }],
  ['GET', /^\/football\/arena\/games$/, () => [
    { slug: 'quiz', kind: 'leaderboard', rules_version: RULES_VERSION, attribution: 'J. Fjelstul, The Fjelstul World Cup Database, CC BY-SA 4.0' },
    { slug: 'spotkick', kind: 'live', rules_version: RULES_VERSION },
  ]],
]

export async function mockCall(method, path, { query = {}, body, token } = {}) {
  await new Promise((r) => setTimeout(r, 120 + Math.random() * 160))
  for (const [mth, re, handler] of routes) {
    if (mth !== method) continue
    const m = re.exec(path)
    if (!m) continue
    // Return a deep copy so callers can't mutate server state.
    return JSON.parse(JSON.stringify(handler({ query, body, token, m })))
  }
  fail(404, 4604, 'not found')
}
