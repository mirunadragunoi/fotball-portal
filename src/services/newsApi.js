/**
 * News aggregation is fully server-side as of 2026-06-08
 * (see docs/FRONTEND_NEWS_API.md). The backend fans out to BBC / Guardian
 * / ESPN + per-country local feeds, dedupes, caches for 10 minutes, and
 * returns the merged list paginated. The frontend just calls one route.
 *
 * Public — no access_code. Country drives which local feeds are included.
 *
 * Three safeguards are applied here, on every article, before any view sees it
 * (both /news and the homepage NewsWidget go through getNews):
 *   1. Football only — most local feeds (Sport.cz, iSport, Sportnet, Digi Sport,
 *      Przegląd Sportowy, …) are general-sport feeds. An article is kept only
 *      when its source URL carries a football category. No category → dropped.
 *      Showing fewer articles is preferred to showing hockey on a football page.
 *   2. Excerpt capped at SNIPPET_MAX characters.
 *   3. No hotlinked publisher images — the feed image is replaced with one of
 *      our own generic football images.
 */

import { getPortalName } from '@/config/api'
import { getCountryKey, getBrandKey } from '@/config/brand'
import { getLandingImages } from '@/config/landingImages'
import { request, getLanguage, unwrapData } from '@/services/footballApi'
import { decodeHtml } from '@/utils/decodeHtml'

// Some RSS feeds (e.g. iSport/Blesk) ship link URLs with HTML entities
// already baked in (`?v=0&amp;st=...`). Decode so consumers get clean URLs.
function cleanUrl(url) {
  if (!url) return url
  return decodeHtml(url)
}

// ── 1. Football-only filter ────────────────────────────────────────────────
// Category slugs publishers put in their URL paths for football. A path
// segment matches when it equals a token or starts with `<token>-`
// (sport.cz: /clanek/fotbal-premier-league-…, isport: /clanek/fotbal-chance-liga/…,
// digisport: /fotbal/…, prosport: /fotbal-extern/…, BBC: /sport/football/…,
// ESPN: /soccer/…, Przegląd/WP: /pilka-nozna/…, Aktuality/Sportnet: /futbal…).
const FOOTBALL_TOKENS = ['fotbal', 'futbal', 'football', 'soccer', 'pilka-nozna', 'fussball', 'calcio', 'futbol']

// Never football, even if a football token also appears (e.g. "americky-fotbal").
const EXCLUDED_TOKENS = [
  'hokej', 'hockey', 'nhl', 'biatlon', 'biathlon', 'mma', 'ufc', 'box', 'bojove-sporty',
  'tenis', 'tennis', 'basketbal', 'basketball', 'koszykowka', 'nba', 'hadzana', 'handbal',
  'pilka-reczna', 'volejbal', 'siatkowka', 'atletika', 'lekkoatletyka', 'zimni-sporty',
  'sporty-zimowe', 'ostatni', 'motorsport', 'formule', 'f1', 'cyklistika', 'golf',
  'americky-fotbal', 'american-football', 'nfl', 'plazovy-fotbal', 'futsal', 'rugby',
  'esport', 'zuzel', 'ofsajd', 'blesk-sport', 'special', 'diverse', 'alte-sporturi',
]

function segmentMatches(segment, token) {
  return segment === token || segment.startsWith(`${token}-`)
}

export function isFootballArticle(article) {
  // Backend-classified articles are trusted as-is. Needed for sources whose
  // URLs carry no football category at all (e.g. Arabic feeds such as
  // /sport/1860180-…, /node/5345830): the backend tags them after its own
  // keyword classification. See the request sent to the backend 2026-12-04.
  if (article?.category === 'football') return true

  let path
  try {
    path = new URL(article?.link || '').pathname.toLowerCase()
  } catch {
    return false
  }
  // The category lives in the first path segments on every feed we carry
  // (e.g. /clanek/<category>/…, /sport/football/…, /soccer/…). Only look
  // there so a slug word deep in the URL can't let an off-topic article through.
  const head = path.split('/').filter(Boolean).slice(0, 2)
  if (head.some((seg) => EXCLUDED_TOKENS.some((tok) => segmentMatches(seg, tok)))) return false
  return head.some((seg) => FOOTBALL_TOKENS.some((tok) => segmentMatches(seg, tok)))
}

// ── 2. Excerpt length ──────────────────────────────────────────────────────
export const SNIPPET_MAX = 150

export function truncateSnippet(text, max = SNIPPET_MAX) {
  if (!text) return ''
  const clean = decodeHtml(String(text)).replace(/\s+/g, ' ').trim()
  if (clean.length <= max) return clean
  const cut = clean.slice(0, max - 1)
  const lastSpace = cut.lastIndexOf(' ')
  const base = (lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).replace(/[\s.,;:!?…-]+$/, '')
  return `${base}…`
}

// ── 3. Own generic image instead of the publisher's ────────────────────────
function genericImageFor(article) {
  const gallery = getLandingImages(getBrandKey()).gallery || []
  if (!gallery.length) return null
  const key = String(article?.id || article?.link || '')
  let h = 0
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0
  return gallery[h % gallery.length].src
}

function normalize(article) {
  return {
    ...article,
    description: truncateSnippet(article.description),
    image:       genericImageFor(article),
    link:        cleanUrl(article.link),
  }
}

export async function getNews(_creds, { limit = 20, page = 1, source, langs } = {}) {
  const query = {
    portal_name: getPortalName(),
    country:     getCountryKey(),
    language:    getLanguage(),
    limit,
    page,
  }
  if (source) query.source = source
  // `langs` (CSV of feed languages, e.g. "en,pl,sk") filters server-side and
  // also pulls the matching local feeds; omit for the default (all) view.
  if (langs) query.langs = langs

  const data = await request('/football/news', { query })
  const payload = unwrapData(data)
  const articles = (payload?.articles || [])
    .map((a) => ({ ...a, link: cleanUrl(a.link) }))
    .filter(isFootballArticle)
    .map(normalize)
  return {
    articles,
    // Backend sets `empty: true` when the portal has no news to show at all
    // (e.g. a market with no football feed). Callers hide the News section.
    empty:    Boolean(payload?.empty),
    total:    payload?.total ?? 0,
    page:     payload?.page ?? page,
    limit:    payload?.limit ?? limit,
    hasMore:  Boolean(payload?.hasMore),
  }
}
