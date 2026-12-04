/**
 * Phase 2 — enable sections individually in nav.
 */
export const PHASE2_FEATURES = {
  trivia: true,
  history: true,
  live: true,
  worldcup: true,
  news: true,
}

/** Show live scores widget on home hero (only when Live section is ready). */
export const PHASE2_LIVE_HERO_ENABLED = PHASE2_FEATURES.live

export const PHASE2_NAV_ENABLED = Object.values(PHASE2_FEATURES).some(Boolean)

const BASE_NAV_KEYS = ['home', 'games', 'videos', 'competitions']

export function getVisibleNavKeys() {
  const keys = [...BASE_NAV_KEYS]
  if (PHASE2_FEATURES.worldcup) keys.push('worldcup')
  if (PHASE2_FEATURES.news) keys.push('news')
  if (PHASE2_FEATURES.trivia) keys.push('trivia')
  if (PHASE2_FEATURES.history) keys.push('history')
  if (PHASE2_FEATURES.live) keys.push('live')
  // Arena (Phase 1a) — only when VITE_ARENA_ENABLED === 'true'.
  if (import.meta.env.VITE_ARENA_ENABLED === 'true') keys.push('arena')
  return keys
}

/** Adds the Arena item right after Games when the Arena flag is on. */
export function withArenaNav(navItems = []) {
  if (import.meta.env.VITE_ARENA_ENABLED !== 'true') return navItems
  if (navItems.some((item) => item.key === 'arena')) return navItems
  return navItems.flatMap((item) =>
    item.key === 'games' ? [item, { key: 'arena', path: '/arena', public: true }] : [item],
  )
}

export function filterVisibleNav(navItems = []) {
  const allowed = new Set(getVisibleNavKeys())
  return navItems.filter((item) => allowed.has(item.key) && !item.comingSoon)
}
