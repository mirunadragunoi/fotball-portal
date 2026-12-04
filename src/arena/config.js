/**
 * Arena (Phase 1a) — runtime configuration.
 *
 * The on/off gate itself is NOT read from here by shared code: every shared
 * file (main.js, navigation.js, HomeView, GamesView, AppHeader) tests
 * `import.meta.env.VITE_ARENA_ENABLED === 'true'` inline, so Vite replaces it
 * with a literal and Rollup drops the Arena imports when the flag is off.
 */
import { getApiBaseUrl } from '@/config/api'
import { getBrandKey } from '@/config/brand'

export const ARENA_ENABLED = import.meta.env.VITE_ARENA_ENABLED === 'true'

/**
 * 'mock' (default) or 'real' (exact, lower case). Same code paths; only the
 * transport differs. Written as a plain comparison so Vite inlines it and the
 * mock chunks are dropped from a real-mode build.
 */
export const IS_MOCK = import.meta.env.VITE_ARENA_API !== 'real'
export const ARENA_API_MODE = IS_MOCK ? 'mock' : 'real'

/**
 * REST base. Defaults to VITE_API_BASE_URL. `same-origin` = relative URLs
 * (useful with the Vite dev proxy on /football → localhost:8000).
 */
export function getArenaApiBase() {
  const raw = import.meta.env.VITE_ARENA_API_BASE
  if (raw != null && String(raw).trim()) {
    const v = String(raw).trim()
    if (v === 'same-origin') return ''
    return v.replace(/\/$/, '')
  }
  return getApiBaseUrl()
}

export function getArenaRealtimeUrl() {
  const raw = import.meta.env.VITE_ARENA_RT_URL
  return raw && String(raw).trim() ? String(raw).trim() : 'ws://127.0.0.1:8765/arena/ws'
}

/**
 * store.portal id of this build (80 Nationfoot = football1, 81 Goalplaza = football2). Arena
 * identifies the portal by id, never by VITE_PORTAL_NAME (whose local value for football2 is
 * "FootballPortal2", not the store name). The one place where brand → portal id lives.
 */
export const ARENA_PORTAL_IDS = { football1: 80, football2: 81 }
export function getArenaPortalId() {
  return ARENA_PORTAL_IDS[getBrandKey()] ?? 80
}

/** Portal locale → API language. Portal uses `cz`, the API `cs`; fr & co → en. */
const API_LANGS = new Set(['en', 'pl', 'cs', 'ro', 'sk'])
export function toApiLang(locale) {
  const l = String(locale || 'en').toLowerCase()
  if (l === 'cz') return 'cs'
  return API_LANGS.has(l) ? l : 'en'
}

/** Polling cadence for the home block (ms). Spec: at most every 60 s. */
export const HOME_POLL_MS = 60_000

/** Quiz content attribution (CC BY-SA 4.0). Kept verbatim, not translated. */
export const QUIZ_ATTRIBUTION = 'J. Fjelstul, The Fjelstul World Cup Database, CC BY-SA 4.0'
export const QUIZ_ATTRIBUTION_URL = 'https://github.com/jfjelstul/worldcup'
export const QUIZ_LICENSE_URL = 'https://creativecommons.org/licenses/by-sa/4.0/'

export const ARENA_GAMES = [
  { slug: 'quiz', kind: 'leaderboard', route: '/arena/quiz' },
  { slug: 'spotkick', kind: 'live', route: '/arena/spotkick' },
]
