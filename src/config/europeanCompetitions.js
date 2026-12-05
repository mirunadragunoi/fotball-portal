// src/config/europeanCompetitions.js
//
// Master reference for the European competitions the portal surfaces.
// IDs are confirmed against live-score-api.com (competitions/list.json).
// The live/history/standings service + stores are all parameterised by
// competition_id, so this file is the single source of truth for WHICH
// competitions we curate. It is static config — no API call needed.
//
// `seasonId` is the current season on live-score-api at the time of writing
// (domestic leagues → 2026/2027 = 57; UEFA club cups → 2025/2026 = 56).
// The World Cup keeps its own id (WC_2026_COMPETITION_ID = 362) in
// src/config/livescore.js and is intentionally NOT part of this map.

import { currentSeasonStartYear } from '@/utils/season'
import { getCountryKey } from '@/config/brand'

// Per-country scope (on top of `brand`), both optional:
//   countries:        allow-list of country codes — a local league only shows
//                     in its own market (Liga I → RO, 1st League → CZ, …);
//   excludeCountries: deny-list — e.g. secondary European leagues hidden on
//                     iq.goalplaza.com, where nobody follows them.
// Omitted → every country of the brand.

// `apiFootballLeagueId` bridges each live-score-api competition to its
// API-Football league id (a different id namespace) so the competition/team/
// match surfaces can pull API-Football's richer data. The domestic + UEFA-cup
// ids below are the stable, well-known API-Football league ids. The two bonus
// one-offs are left null (enrichment gates off gracefully) — set them once
// verified via `/football/apifootball/leagues?search=`.
export const EUROPEAN_COMPETITIONS = {
  // ─── UEFA CLUB CUPS ───
  championsLeague:   { id: 244, name: 'Champions League', names: { ar: 'دوري أبطال أوروبا' },   country: null,          countryId: null, isCup: true,  isLeague: false, hasGroups: true,  tier: 'european-cup', seasonId: 56, apiFootballLeagueId: 2 },
  europaLeague:      { id: 245, name: 'Europa League', names: { ar: 'الدوري الأوروبي' },      country: null,          countryId: null, isCup: true,  isLeague: false, hasGroups: true,  tier: 'european-cup', seasonId: 56, apiFootballLeagueId: 3 },
  conferenceLeague:  { id: 446, name: 'Conference League',  country: null,          countryId: null, isCup: true,  isLeague: false, hasGroups: true,  tier: 'european-cup', seasonId: 56, excludeCountries: ['IQ'], apiFootballLeagueId: 848 },

  // ─── TOP 5 DOMESTIC LEAGUES ───
  premierLeague:     { id: 2,   name: 'Premier League', names: { ar: 'الدوري الإنجليزي الممتاز' }, countryNames: { ar: 'إنجلترا' },     country: 'England',     countryId: 19,  isCup: false, isLeague: true,  hasGroups: true,  tier: 'top5',         seasonId: 57, apiFootballLeagueId: 39 },
  laLiga:            { id: 3,   name: 'La Liga', names: { ar: 'الدوري الإسباني' }, countryNames: { ar: 'إسبانيا' },            country: 'Spain',       countryId: 43,  isCup: false, isLeague: true,  hasGroups: true,  tier: 'top5',         seasonId: 57, apiFootballLeagueId: 140 },
  serieA:            { id: 4,   name: 'Serie A', names: { ar: 'الدوري الإيطالي' }, countryNames: { ar: 'إيطاليا' },            country: 'Italy',       countryId: 47,  isCup: false, isLeague: true,  hasGroups: true,  tier: 'top5',         seasonId: 57, apiFootballLeagueId: 135 },
  bundesliga:        { id: 1,   name: 'Bundesliga', names: { ar: 'الدوري الألماني' }, countryNames: { ar: 'ألمانيا' },         country: 'Germany',     countryId: 1,   isCup: false, isLeague: true,  hasGroups: true,  tier: 'top5',         seasonId: 57, apiFootballLeagueId: 78 },
  ligue1:            { id: 5,   name: 'Ligue 1', names: { ar: 'الدوري الفرنسي' }, countryNames: { ar: 'فرنسا' },            country: 'France',      countryId: 21,  isCup: false, isLeague: true,  hasGroups: true,  tier: 'top5',         seasonId: 57, apiFootballLeagueId: 61 },

  // ─── SECONDARY EUROPEAN LEAGUES ───
  eredivisie:        { id: 196, name: 'Eredivisie',         country: 'Netherlands', countryId: 42,  isCup: false, isLeague: true,  hasGroups: true,  tier: 'secondary',    seasonId: 57, excludeCountries: ['IQ'], apiFootballLeagueId: 88 },
  primeiraLiga:      { id: 8,   name: 'Primeira Liga',      country: 'Portugal',    countryId: 32,  isCup: false, isLeague: true,  hasGroups: true,  tier: 'secondary',    seasonId: 57, excludeCountries: ['IQ'], apiFootballLeagueId: 94 },
  superLig:          { id: 6,   name: 'Süper Lig',          country: 'Turkey',      countryId: 48,  isCup: false, isLeague: true,  hasGroups: true,  tier: 'secondary',    seasonId: 57, excludeCountries: ['IQ'], apiFootballLeagueId: 203 },

  // ─── LOCAL LEAGUES: NATIONFOOT (football1: GB, PL, SK, CZ) ───
  ekstraklasa:       { id: 60,  name: 'Ekstraklasa',        country: 'Poland',      countryId: 14,  isCup: false, isLeague: true,  hasGroups: true,  tier: 'local',        seasonId: 57, brand: 'football1', countries: ['PL'], apiFootballLeagueId: 106 },
  slovakSuperLeague: { id: 63,  name: 'Super League',       country: 'Slovakia',    countryId: 53,  isCup: false, isLeague: true,  hasGroups: true,  tier: 'local',        seasonId: 57, brand: 'football1', countries: ['SK'], apiFootballLeagueId: 332 },

  // ─── LOCAL LEAGUES: GOALPLAZA (football2: GB, RO, CZ, FR) ───
  // (the Czech 1st League is sold on both portals, hence the brand array)
  ligaI:             { id: 61,  name: 'Liga I',             country: 'Romania',     countryId: 36,  isCup: false, isLeague: true,  hasGroups: true,  tier: 'local',        seasonId: 57, brand: 'football2', countries: ['RO'], apiFootballLeagueId: 283 },
  czechFirstLeague:  { id: 72,  name: '1st League',         country: 'Czech Rep',   countryId: 11,  isCup: false, isLeague: true,  hasGroups: true,  tier: 'local',        seasonId: 57, brand: ['football1', 'football2'], countries: ['CZ'], apiFootballLeagueId: 345 },

  // ─── BONUS ───
  // Standard API-Football league ids (Super Cup = 531, FIFA Club World Cup = 15).
  // Set from the well-known ids, not yet live-confirmed via
  // `/football/apifootball/leagues?search=` (that endpoint needs an access_code).
  // NB the Club World Cup is not a current-season competition, so getApiFootballSeason()
  // (today's year) will not line up with its edition — its enrichment stays empty
  // until a season override is wired for it.
  uefaSuperCup:      { id: 349, name: 'UEFA Super Cup', names: { ar: 'كأس السوبر الأوروبي' },     country: null,          countryId: null, isCup: true,  isLeague: false, hasGroups: false, tier: 'bonus',        seasonId: 56, apiFootballLeagueId: 531 },
  clubWorldCup:      { id: 372, name: 'FIFA Club World Cup', country: null,         countryId: null, isCup: true,  isLeague: false, hasGroups: true,  tier: 'bonus',        seasonId: null, apiFootballLeagueId: 15 },

  // ── Arab leagues & cups + Asian club cups — iq.goalplaza.com only ──
  // Ids checked by the backend on 2026-12-05 against our live-score-api plan
  // (fixtures or history OK). live-score-api names several of these just
  // "Premier League"; `name` here is a clear English label, `names.ar` the
  // Arabic one. AFC cups are labelled "Asian …" (AFC is off-limits in our copy;
  // 243 = Champions League Elite, 242 = Champions League Two). `top: true`
  // puts an entry in the home Top Competitions section. Not available in the
  // plan: Iraq FA Cup, Kuwait Emir Cup, Jordan Cup; UAE/Morocco/Oman cups and
  // the Arab Club Champions Cup / Gulf Cup / Arab Cup have no current matches.
  iraqStarsLeague: { id: 281, name: 'Iraq Stars League', names: { ar: 'دوري نجوم العراق' }, country: 'Iraq', countryNames: { ar: 'العراق' }, countryId: 128, isCup: false, isLeague: true, hasGroups: true, tier: 'arab', seasonId: 57, countries: ['IQ'], top: true, apiFootballLeagueId: 542 },
  saudiProLeague: { id: 313, name: 'Saudi Pro League', names: { ar: 'الدوري السعودي للمحترفين' }, country: 'Saudi Arabia', countryNames: { ar: 'السعودية' }, countryId: 75, isCup: false, isLeague: true, hasGroups: true, tier: 'arab', seasonId: 57, countries: ['IQ'], top: true, apiFootballLeagueId: 307 },
  qatarStarsLeague: { id: 305, name: 'Qatar Stars League', names: { ar: 'دوري نجوم قطر' }, country: 'Qatar', countryNames: { ar: 'قطر' }, countryId: 112, isCup: false, isLeague: true, hasGroups: true, tier: 'arab', seasonId: 57, countries: ['IQ'], top: true, apiFootballLeagueId: 305 },
  uaeProLeague: { id: 354, name: 'UAE Pro League', names: { ar: 'دوري المحترفين الإماراتي' }, country: 'UAE', countryNames: { ar: 'الإمارات' }, countryId: 76, isCup: false, isLeague: true, hasGroups: true, tier: 'arab', seasonId: 57, countries: ['IQ'], apiFootballLeagueId: 301 },
  egyptianPremierLeague: { id: 36, name: 'Egyptian Premier League', names: { ar: 'الدوري المصري الممتاز' }, country: 'Egypt', countryNames: { ar: 'مصر' }, countryId: 74, isCup: false, isLeague: true, hasGroups: true, tier: 'arab', seasonId: 57, countries: ['IQ'], top: true, apiFootballLeagueId: 233 },
  botolaPro: { id: 38, name: 'Botola Pro', names: { ar: 'الدوري المغربي الاحترافي' }, country: 'Morocco', countryNames: { ar: 'المغرب' }, countryId: 81, isCup: false, isLeague: true, hasGroups: true, tier: 'arab', seasonId: 57, countries: ['IQ'], apiFootballLeagueId: 200 },
  jordanProLeague: { id: 287, name: 'Jordanian Pro League', names: { ar: 'دوري المحترفين الأردني' }, country: 'Jordan', countryNames: { ar: 'الأردن' }, countryId: 89, isCup: false, isLeague: true, hasGroups: true, tier: 'arab', seasonId: 56, countries: ['IQ'], apiFootballLeagueId: 387 },
  kuwaitPremierLeague: { id: 33, name: 'Kuwait Premier League', names: { ar: 'الدوري الكويتي الممتاز' }, country: 'Kuwait', countryNames: { ar: 'الكويت' }, countryId: 100, isCup: false, isLeague: true, hasGroups: true, tier: 'arab', seasonId: 57, countries: ['IQ'], apiFootballLeagueId: 330 },
  omanProLeague: { id: 301, name: 'Oman Professional League', names: { ar: 'دوري المحترفين العماني' }, country: 'Oman', countryNames: { ar: 'عُمان' }, countryId: 122, isCup: false, isLeague: true, hasGroups: true, tier: 'arab', seasonId: 57, countries: ['IQ'], apiFootballLeagueId: 406 },
  saudiKingsCup: { id: 315, name: "King's Cup", names: { ar: 'كأس الملك' }, country: 'Saudi Arabia', countryNames: { ar: 'السعودية' }, countryId: 75, isCup: true, isLeague: false, hasGroups: false, tier: 'arab', seasonId: null, countries: ['IQ'], apiFootballLeagueId: 504 },
  qatarStarsCup: { id: 307, name: 'QSL Cup', names: { ar: 'كأس نجوم قطر' }, country: 'Qatar', countryNames: { ar: 'قطر' }, countryId: 112, isCup: true, isLeague: false, hasGroups: false, tier: 'arab', seasonId: null, countries: ['IQ'], apiFootballLeagueId: 677 },
  egyptCup: { id: 272, name: 'Egypt Cup', names: { ar: 'كأس مصر' }, country: 'Egypt', countryNames: { ar: 'مصر' }, countryId: 74, isCup: true, isLeague: false, hasGroups: false, tier: 'arab', seasonId: null, countries: ['IQ'], apiFootballLeagueId: 714 },
  asianChampionsLeague: { id: 243, name: 'Asian Champions League Elite', names: { ar: 'دوري أبطال آسيا للنخبة' }, country: 'Asia', countryNames: { ar: 'آسيا' }, countryId: null, isCup: true, isLeague: false, hasGroups: true, tier: 'asia', seasonId: 57, countries: ['IQ'], top: true, apiFootballLeagueId: 17 },
  asianChampionsLeague2: { id: 242, name: 'Asian Champions League Two', names: { ar: 'دوري أبطال آسيا 2' }, country: 'Asia', countryNames: { ar: 'آسيا' }, countryId: null, isCup: true, isLeague: false, hasGroups: true, tier: 'asia', seasonId: 57, countries: ['IQ'], apiFootballLeagueId: 18 },
  gulfClubChampions: { id: 509, name: 'Gulf Club Champions League', names: { ar: 'دوري أبطال الخليج للأندية' }, country: 'Asia', countryNames: { ar: 'آسيا' }, countryId: null, isCup: true, isLeague: false, hasGroups: true, tier: 'asia', seasonId: null, countries: ['IQ'], apiFootballLeagueId: 1162 },
}

// Order in which tiers render on the Competitions hub.
export const COMPETITION_TIER_ORDER = ['arab', 'asia', 'european-cup', 'top5', 'secondary', 'local', 'bonus']

// Display name / country in the UI language: `names` / `countryNames` hold
// per-locale labels (e.g. { ar: '…' }); otherwise the English config value.
export function competitionName(comp, locale) {
  return comp?.names?.[locale] || comp?.name || ''
}
export function competitionCountry(comp, locale) {
  return comp?.countryNames?.[locale] || comp?.country || ''
}

// Every curated competition id as a Set<number> — used by the live store to
// always keep curated matches visible even when the country-based Europe
// filter is on (UEFA cups have no European country id and would otherwise
// be dropped).
export const ALL_COMPETITION_ID_SET = new Set(
  Object.values(EUROPEAN_COMPETITIONS).map((c) => c.id),
)

// ─── HELPER GETTERS ───

// Get competitions for a specific brand (shared + brand-specific) and country.
// `brand` on an entry is either omitted (shown on every brand), a single brand
// key, or an array of brand keys (a local league whose market both portals sell in).
// `country` defaults to the visitor's country (subdomain / ?country=); pass
// null to skip the country scope.
export function getCompetitionsForBrand(brand, country = getCountryKey()) {
  return Object.values(EUROPEAN_COMPETITIONS).filter((c) => {
    if (c.brand && !(Array.isArray(c.brand) ? c.brand.includes(brand) : c.brand === brand)) return false
    if (country && c.countries && !c.countries.includes(country)) return false
    if (country && c.excludeCountries?.includes(country)) return false
    return true
  })
}

// Get competitions filtered by tier (respecting brand scope when passed).
export function getCompetitionsByTier(tier, brand = null) {
  return getCompetitionsForBrand(brand).filter((c) => c.tier === tier)
}

// Find competition by numeric id.
export function getCompetitionById(id) {
  return Object.values(EUROPEAN_COMPETITIONS).find((c) => c.id === Number(id)) || null
}

// Map a live-score-api competition id → its API-Football league id (or null when
// unmapped / a bonus one-off). Used to gate + drive the API-Football enrichment
// on the competition and team pages.
export function getApiFootballLeagueId(competitionId) {
  const comp = getCompetitionById(competitionId)
  return comp?.apiFootballLeagueId ?? null
}

// API-Football season year for a competition, derived from today's date (e.g.
// 2026 for the 2026/2027 season). Season is the starting year in API-Football.
export function getApiFootballSeason(date = new Date()) {
  return currentSeasonStartYear(date)
}

// All ids as CSV for multi-competition live/fixtures calls (brand-scoped).
// The backend accepts a CSV competition_id on /live and /fixtures.
export function getCompetitionIdsCsv(brand = null) {
  return getCompetitionsForBrand(brand)
    .map((c) => c.id)
    .join(',')
}

// A "tournament" competition has a group phase + knockout bracket (UCL, UEL,
// UECL, Club World Cup) and gets the rich TournamentView. Pure leagues (and
// one-off finals like the Super Cup) use the simpler CompetitionDetailView.
export function isTournamentCompetition(comp) {
  return Boolean(comp && comp.isCup && comp.hasGroups)
}

// Router target for a competition object. Cup+groups -> TournamentView,
// everything else -> CompetitionDetail. Data-driven; no hardcoded id lists.
export function getCompetitionRoute(comp) {
  if (!comp) return { name: 'Competitions' }
  return isTournamentCompetition(comp)
    ? { name: 'TournamentView', params: { competitionId: comp.id } }
    : { name: 'CompetitionDetail', params: { competitionId: comp.id } }
}

// Router target resolved from a bare competition id (e.g. from a match row).
// Falls back to CompetitionDetail for uncurated ids; the World Cup (362) has
// its own dedicated /tournament page.
export function getCompetitionRouteById(id, { worldCupId } = {}) {
  if (worldCupId != null && String(id) === String(worldCupId)) {
    return { name: 'Tournament' }
  }
  const comp = getCompetitionById(id)
  if (comp) return getCompetitionRoute(comp)
  return { name: 'CompetitionDetail', params: { competitionId: id } }
}

// Backwards-compatible alias.
export function getAllCompetitionIds(brand = null) {
  return getCompetitionIdsCsv(brand)
}
