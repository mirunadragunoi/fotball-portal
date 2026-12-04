/**
 * In-memory "server" state shared by the mock REST API (mockArenaApi.js) and
 * the mock real-time service (mockRealtime.js). Lost on page reload — that's
 * fine for a mock. Mirrors the rules of docs/arena/API_SPEC.md.
 */
import { getCountryKey } from '@/config/brand'

export const state = {
  nextPlayerId: 100,
  players: new Map(), // id -> player
  byAccessCode: new Map(), // `${portal}:${code}` -> id
  tokens: new Map(), // token -> { pid, exp }
  runs: new Map(), // run_id -> run
  quizResults: [], // { pid, portal, score, at }
  ledger: [], // { pid, portal, game, pts, at, source }
  reports: [], // { from, target }
}

const PORTALS = { nationfoot: 80, goalplaza: 81, footballportal2: 81 }
export function portalFromName(name) {
  return PORTALS[String(name || '').toLowerCase()] || 81
}

/** Same rule as the server: portal_id 80/81 wins, then the name (FootballPortal2 → Goalplaza). */
export function portalFromRef(id, name) {
  const n = Number(id)
  if (n === 80 || n === 81) return n
  return portalFromName(name)
}

export function isoNow(ms = Date.now()) {
  return new Date(ms).toISOString().replace(/\.\d{3}Z$/, 'Z')
}

export function rid(prefix) {
  return `${prefix}${Math.random().toString(16).slice(2, 10)}${Date.now().toString(16).slice(-4)}`
}

// ── tokens ────────────────────────────────────────────────────────────────
export const TOKEN_TTL_MS = 30 * 60 * 1000

export function issueToken(pid) {
  const token = rid('mock.')
  const exp = Date.now() + TOKEN_TTL_MS
  state.tokens.set(token, { pid, exp })
  return { token, exp }
}

export function playerFromToken(token) {
  if (!token) return null
  const t = state.tokens.get(token)
  if (!t || t.exp < Date.now()) return null
  return state.players.get(t.pid) || null
}

/** Dev helper: invalidate every token so the client must refresh silently. */
export function expireAllTokens() {
  state.tokens.clear()
}

export function ensurePlayer(portal, accessCode) {
  const key = `${portal}:${accessCode}`
  let id = state.byAccessCode.get(key)
  if (id && state.players.has(id)) return state.players.get(id)
  id = state.nextPlayerId++
  const p = {
    id,
    username: null,
    portal,
    country: getCountryKey() || 'GB',
    created_at: isoNow(),
    rename_available_at: null,
    elo: 1200,
    live_games: 0,
    wins: 0,
    losses: 0,
    cpu_games: 0,
  }
  state.players.set(id, p)
  state.byAccessCode.set(key, id)
  return p
}

export function deletePlayer(pid) {
  state.players.delete(pid)
  for (const [k, v] of state.byAccessCode) if (v === pid) state.byAccessCode.delete(k)
  for (const [k, v] of state.tokens) if (v.pid === pid) state.tokens.delete(k)
  state.quizResults = state.quizResults.filter((r) => r.pid !== pid)
  state.ledger = state.ledger.filter((r) => r.pid !== pid)
}

export function publicPlayer(p) {
  return { id: p.id, username: p.username, portal: p.portal, country: p.country }
}

// ── periods (UTC) ─────────────────────────────────────────────────────────
export function periodStart(period, now = new Date()) {
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()))
  if (period === 'day') return d
  if (period === 'week') {
    const dow = (d.getUTCDay() + 6) % 7 // Monday = 0
    d.setUTCDate(d.getUTCDate() - dow)
    return d
  }
  return new Date(0)
}

// ── usernames ─────────────────────────────────────────────────────────────
const RESERVED = ['admin', 'administrator', 'moderator', 'mod', 'support', 'system', 'arena', 'cpu', 'bot',
  'nationfoot', 'goalplaza', 'official', 'staff', 'player']
// Tiny blocklist — the real filter lives on the server (en/pl/cs/ro/sk).
const OFFENSIVE = ['idiot', 'stupid', 'kurwa', 'debil', 'prost', 'pula', 'hovno', 'kokot', 'pica', 'jebat']

function normalizeName(name) {
  return String(name)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/0/g, 'o').replace(/1/g, 'i').replace(/3/g, 'e').replace(/4/g, 'a')
    .replace(/5/g, 's').replace(/7/g, 't').replace(/_/g, '')
}

export function usernameProblem(name, selfId) {
  if (!/^[A-Za-z][A-Za-z0-9_]{2,15}$/.test(String(name || ''))) return 'format'
  const n = normalizeName(name)
  if (OFFENSIVE.some((w) => n.includes(w))) return 'offensive'
  if (RESERVED.includes(n) || /^(cpu|bot)/.test(n) || /(cpu|bot)$/.test(n)) return 'reserved'
  for (const p of state.players.values()) {
    if (p.id !== selfId && p.username && normalizeName(p.username) === n) return 'taken'
  }
  for (const s of SEED_NAMES) if (normalizeName(s) === n) return 'taken'
  return null
}

// ── points ────────────────────────────────────────────────────────────────
export function pointsToday(pid, source) {
  const start = periodStart('day').getTime()
  return state.ledger
    .filter((r) => r.pid === pid && r.source === source && r.at >= start)
    .reduce((s, r) => s + r.pts, 0)
}

/** Adds points respecting the daily cap of the source; returns what was awarded. */
export function addPoints(p, game, pts, source, cap = Infinity) {
  const room = Math.max(0, cap - pointsToday(p.id, source))
  const awarded = Math.max(0, Math.min(pts, room))
  if (awarded > 0) state.ledger.push({ pid: p.id, portal: p.portal, game, pts: awarded, at: Date.now(), source })
  return awarded
}

// ── seed rows (CPU, modest scores) ────────────────────────────────────────
export const SEED_NAMES = ['Rapid Falcon', 'Night Striker', 'Iron Libero', 'Swift Winger', 'Calm Keeper',
  'Box Hunter', 'Long Ball', 'Quick Volley', 'Deep Sweeper', 'Late Run']

const SEED_SCORES = {
  quiz: { day: [820, 760, 700, 640, 590, 530, 480, 420, 360, 300], week: [980, 900, 840, 770, 700, 650, 590, 520, 460, 400], all: [1150, 1060, 980, 910, 850, 780, 720, 650, 590, 520] },
  spotkick: { day: [6, 5, 5, 4, 3, 3, 2, 2, 1, 1], week: [18, 15, 13, 11, 9, 8, 6, 5, 4, 3], all: [40, 34, 29, 25, 21, 18, 15, 12, 9, 7] },
}

export function buildBoard(game, period, portal) {
  const since = periodStart(period).getTime()
  const totals = new Map()
  if (game === 'quiz') {
    for (const r of state.quizResults) {
      if (r.portal !== portal || r.at < since) continue
      totals.set(r.pid, Math.max(totals.get(r.pid) || 0, r.score))
    }
  } else {
    for (const r of state.ledger) {
      if (r.portal !== portal || r.game !== 'spotkick' || r.at < since) continue
      totals.set(r.pid, (totals.get(r.pid) || 0) + r.pts)
    }
  }
  const real = [...totals.entries()]
    .filter(([pid]) => state.players.get(pid)?.username)
    .map(([pid, score]) => ({ player_id: pid, username: state.players.get(pid).username, score, is_seed: false }))
  const seedCount = Math.max(0, 10 - real.length)
  const seeds = SEED_NAMES.slice(0, seedCount).map((name, i) => ({
    player_id: null, username: name, score: SEED_SCORES[game][period][i], is_seed: true,
  }))
  return [...real, ...seeds]
    .sort((a, b) => b.score - a.score || (a.is_seed ? 1 : 0) - (b.is_seed ? 1 : 0))
    .map((e, i) => ({ rank: i + 1, ...e }))
}

// ── mock rivals (other real players) ──────────────────────────────────────
// Two non-CPU players per portal so the mock shows what a real board has: a
// reportable row (flag) and a long name (one-line rows, ellipsis + tooltip).
// Names follow the username rule (3–16 chars); none is a real person or club.
const MOCK_RIVALS = [
  { username: 'Midfield_Maestro', quiz: 870, spotkick: 12 },
  { username: 'Late_Header_99', quiz: 610, spotkick: 7 },
]
;(function seedMockRivals() {
  for (const portal of Object.values(PORTALS)) {
    for (const r of MOCK_RIVALS) {
      const id = state.nextPlayerId++
      state.players.set(id, {
        id, username: r.username, portal, country: 'GB', created_at: isoNow(), rename_available_at: null,
        elo: 1200, live_games: 0, wins: 0, losses: 0, cpu_games: r.spotkick, mock_rival: true,
      })
      state.quizResults.push({ pid: id, portal, score: r.quiz, at: Date.now() })
      state.ledger.push({ pid: id, portal, game: 'spotkick', pts: r.spotkick, at: Date.now(), source: 'mock' })
    }
  }
})()
