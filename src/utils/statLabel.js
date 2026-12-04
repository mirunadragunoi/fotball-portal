// Translated label for a match statistic from live-score-api.
//
// The service (livescoreApi.fetchMatchStatistics) turns the flat API object
// into rows { type, home, away, _rawKey }, where `type` is an English label
// prettified from the key. Here the raw key picks the i18n label
// `matchStats.<key>`; unknown keys keep the prettified English label.
const KEY_FIX = {
  possesion: 'possession', // backend typo
  fauls: 'fouls',          // backend typo
}

export function statLabel(stat, t, te) {
  const raw = String(stat?._rawKey || '').toLowerCase()
  const key = KEY_FIX[raw] || raw
  if (key && te(`matchStats.${key}`)) return t(`matchStats.${key}`)
  return stat?.label || stat?.type || ''
}
