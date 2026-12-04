/**
 * Arena installer — imported dynamically by main.js ONLY when
 * VITE_ARENA_ENABLED === 'true'. Adds the routes and the Arena strings.
 * With the flag off this module (and everything under src/arena) is not in
 * the build at all.
 */
import { i18n } from '@/i18n'
import en from './i18n/en.json'
import pl from './i18n/pl.json'
import cz from './i18n/cz.json'
import ro from './i18n/ro.json'
import sk from './i18n/sk.json'
import { IS_MOCK } from './config'

// fr is deliberately absent: vue-i18n falls back to en.
const MESSAGES = { en, pl, cz, ro, sk }

export const ARENA_ROUTES = [
  { path: '/arena', name: 'Arena', component: () => import('./views/ArenaHubView.vue'), meta: { public: true } },
  { path: '/arena/quiz', name: 'ArenaQuiz', component: () => import('./views/QuizView.vue'), meta: { public: true } },
  { path: '/arena/spotkick', name: 'ArenaSpotKick', component: () => import('./views/SpotKickView.vue'), meta: { public: true } },
  // Gated by the existing auth guard (no `public`) → /login?redirect=…
  { path: '/arena/profile', name: 'ArenaProfile', component: () => import('./views/ArenaProfileView.vue') },
]

export async function installArena(router) {
  for (const [locale, msgs] of Object.entries(MESSAGES)) {
    i18n.global.mergeLocaleMessage(locale, msgs)
  }
  for (const r of ARENA_ROUTES) router.addRoute(r)

  if (IS_MOCK && import.meta.env.DEV) {
    // Dev-only helpers for testing the mock (refresh on 4602, reconnect + resume).
    const [{ expireAllTokens }, { dropCurrentSocket }] = await Promise.all([
      import('./services/mockState.js'),
      import('./services/mockRealtime.js'),
    ])
    window.__arenaMock = { expireAllTokens, dropSocket: dropCurrentSocket }
  }
}
