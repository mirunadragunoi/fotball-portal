# CLAUDE.md — Football Portal Frontend

## PROJECT CONTEXT

This is a **Vue 3 + Vite + JavaScript** portal for football content. The codebase already exists as a wellness portal with a brand override system. We are adding **two new football brands** (`football1`, `football2`) that override the base design with football-specific theming, layout tweaks, and content structure.

**Branding posture (updated 2026-06-08):**
- "World Cup" / "World Cup 2026" are **FIFA trademarks** — DO NOT use in any user-facing copy. The earlier 2026-06-01 revision allowed them; that was wrong.
- Use the generic **"Tournament 2026"** everywhere users see it: hero copy, navigation labels, page titles, the dedicated route (now `/tournament`, with `/world-cup` redirecting for back-compat).
- Per-locale equivalents (also generic): RO "Turneul 2026", CZ "Turnaj 2026", SK "Turnaj 2026", PL "Turniej 2026".
- Internal identifiers may keep the "worldcup" / "wc" prefix to avoid churn — they aren't visible to users. Examples kept: `useWorldCupTeamsStore`, i18n key prefix `worldcup.*`, `wc2026-teams.json`, CSS class hints. Only USER-VISIBLE strings and URL paths must be neutral.
- Also off-limits in user-facing copy: FIFA, UEFA, CONMEBOL, AFC, and official sponsor logos.
- Competition names returned by external APIs (e.g. "UEFA Champions League" in `src/config/allowedCompetitions.js`) are tolerated as data labels — don't strip them from API payloads, just don't promote them in marketing copy.

---

## EUROPEAN COMPETITIONS EXTENSION (added 2026-08-24)

The portal was extended from a World-Cup-first microsite toward a European football hub covering the UEFA club cups + top/secondary/local leagues. The live data layer (service + `competition`/`livescore` stores + `CompetitionDetailView`) was already generic and parameterised by `competition_id`; this round added the config, navigation and surfacing on top. **All frontend-only** — no backend, store/service, or auth changes.

### `src/config/europeanCompetitions.js` — the central competitions config
- **This is the single source of truth for which competitions the portal curates.** To add or remove a competition, edit `EUROPEAN_COMPETITIONS` here — nothing else needs touching.
- Each entry: `{ id, name, country, countryId, isCup, isLeague, hasGroups, tier, seasonId, brand? }`. `tier` ∈ `european-cup | top5 | secondary | local | bonus`. `brand` scopes local leagues to one portal (`football1` = Ekstraklasa 60, Slovak Super League 63; `football2` = Liga I 61, Czech 1st League 72); entries with no `brand` show on both.
- Confirmed live-score-api IDs: UCL **244**, UEL **245**, Conference **446**, Premier League **2**, La Liga **3**, Serie A **4**, Bundesliga **1**, Ligue 1 **5**, Eredivisie **196**, Primeira Liga **8**, Süper Lig **6**, UEFA Super Cup **349**, FIFA Club World Cup **372**. (`seasonId`: domestic 2026/27 = **57**, UEFA cups 2025/26 = **56**.) The World Cup keeps its own `WC_2026_COMPETITION_ID = 362` in `src/config/livescore.js` and is intentionally NOT in this map.
- Helpers: `getCompetitionsForBrand(brand)`, `getCompetitionsByTier(tier, brand)`, `getCompetitionById(id)`, `getCompetitionIdsCsv(brand)`, plus `ALL_COMPETITION_ID_SET` and `COMPETITION_TIER_ORDER`.

### Live/Fixtures CSV competition filter
- `getCompetitionFilterForCountry()` (`src/utils/liveScoreFormat.js`) now returns a **CSV** of the brand's curated competition ids + WC `362` (was an empty string → all leagues). The `livescore` store passes it as `competition_id` on `loadLive`/`loadFixtures`, so the API only returns OUR competitions. The backend accepts CSV here (for `/live` it fetches all then filters by the id set; for `/fixtures` live-score-api accepts CSV natively).
- The store's client-side Europe filter now also keeps any curated competition (`isCurated()` via `ALL_COMPETITION_ID_SET`) so UEFA cups (no European country id) are never dropped.
- **Quick-filter chips** on the Live page (`[All] [UCL] [PL] [La Liga] [Serie A] [Bundesliga] [Ligue 1]`) narrow the already-loaded matches client-side via store `liveCompetitionId` + `setLiveCompetitionFilter()`.

### Competitions hub + surfacing the (previously orphaned) competition page
- New route `/competitions` → `src/views/CompetitionsHubView.vue`: static, brand-scoped cards grouped by tier, each linking to `/live/competition/:id`. No API call (pure config).
- Nav key **`competitions`** added to both brand navs (after Live) + `getVisibleNavKeys()` in `src/config/navigation.js`. i18n `nav.competitions` + a full `competitions.*` block + `live.viewCompetition`/`live.quickAll` + `hero.eyebrowGeneric` added to **all 6 locales** (parity kept).
- Competition names are now **clickable** on match rows: `LiveMatchRow` emits `select-competition` (keyboard-accessible, stops row-click propagation) → view routes to `/live/competition/:id`. Live standings tab also gained a "View competition →" link.
- `CompetitionDetailView` now shows the real competition **name + country** (via `getCompetitionById`, falls back to generic label) instead of the hardcoded "Competition", and passes the config `seasonId` to standings.

### World Cup de-emphasis
- Nav: the `worldcup` entry **lost `highlight: true`** on both brands (normal nav item now); `competitions` sits before it.
- Live page: the WC live banner was removed.
- Home hero (`src/brands/<brand>/components/AppHero.vue`): the dynamic WC countdown eyebrow was replaced with a **static generic** `hero.eyebrowGeneric` string ("Live Football · …"). The `/tournament` page itself is unchanged.

### Quick wins + medium improvements (2026-08-24, round 2)

Follow-up work on the same branch. All frontend-only; both brands build clean; all 6 locales stay key-identical (now **433 keys** each).

- **Generic hero copy** — `hero.f1.*` / `hero.f2.*` fully rewritten to European-football messaging across all locales (headline/body/CTAs/ticker); primary hero CTA now points to `/competitions` (label "Explore competitions"). Goal Plaza hero stats changed to `17 competitions · 5 top leagues · 3 UEFA cups` (values in `football2.js`; the `statTeams/statMatches/statGroups` label keys were repurposed).
- **Dead code removed** — `src/composables/useTournamentEyebrow.js` deleted (unreferenced after the static eyebrow). Later, `LiveScoreWidget.vue` was also removed, superseded by the new Live Now widget.
- **`CompetitionCard.vue`** (`components/shared/`) — extracted shared card (crest monogram + name + country) used by both the Competitions hub and the home Top Competitions section.
- **`TopCompetitions.vue`** (`components/home/`) — home section listing UEFA cups + top-5 + the brand's local league(s), each linking to `/live/competition/:id`. Static config, no API. Keys: `home.topCompetitions`, `home.viewAllCompetitions`.
- **`LiveNowWidget.vue`** (`components/home/`) — under the hero; shows up to 3 in-play matches from curated competitions, or the next 2 upcoming fixtures with a "Starts in Xh Ym" countdown. **Self-contained** (direct service calls, no coupling to the `/live` store), polls 30s **paused when the tab is hidden** (Page Visibility), clean teardown. Replaced the old `LiveScoreWidget` on home. Keys: `home.liveNow/noLiveMatches/nextMatch/startsIn`.
- **Match detail** — the competition name on `/live/match/:id` is now a link to the competition page.
- **Commentary** — verified there is **no** World-Cup/competition gating; commentary loads by `match_id` for any match. Additionally i18n'd the previously hardcoded commentary labels (`live.liveCommentary/matchCommentary/commentaryPlaceholder`).
- **`CompetitionDetailView` upgrades:**
  - **Season selector** (Standings tab) — current + prior 2 seasons, labels anchored to live-score-api `season_id 57 = 2026/2027`. Drives standings only (fixtures/goalscorers backends don't accept `season_id`). Keys: `competition.season/selectSeason/noSeasonData`.
  - **Disciplinary tab** — new `DisciplinaryTable.vue` (YC/RC) from `loadDisciplinary`; auto-hidden when empty.
  - **Team form** — `StandingsTable` gained opt-in `showForm`/`formLabel`, rendering last-5 W/D/L dots (data-driven; empty when the API omits form).
  - **Richer header** — tier badge (UEFA / Top League / League / Local League / Cup).
  - **Live standings** — switches to `LiveStandingsTable` (with ▲/▼ position arrows) when the competition has a match in play; polls 30s, visibility-gated, falls back to static. Keys: `competition.liveStandings`, `standings.live`, `competition.disciplinary/form/badge*/noDisciplinary`.
  - **Bug fixes** — goalscorers table was passed `:rows` but expects `:scorers` (rendered empty) → fixed; `GroupStageGrid` was passed an always-empty `:live-match-ids` → now gets real `:live-matches` for the competition.

### Large improvements — tournament generalization, club squads, local news (2026-08-24, round 3)

Frontend on `feature/european-competitions-extension`; backend (RVDPlatform) on `feature/football-news-club-sync`.

- **Generic `TournamentView`** (`views/live/TournamentView.vue`, replacing the dead legacy file) — competition-driven at `/tournament/:competitionId(\d+)`: Groups / Knockout / Fixtures / Teams / Top Scorers, tabs auto-shown by data. New `TournamentBracket.vue` + `utils/bracket.js` derive knockout rounds from fixture round labels. **World Cup unchanged** — `WorldCupView` still owns `/tournament`, and `/tournament/362` redirects there.
  - `getCompetitionRoute(comp)` / `getCompetitionRouteById(id, {worldCupId})` in `europeanCompetitions.js` route cup+groups competitions (UCL 244, UEL 245, UECL 446, Club WC 372) to `TournamentView` and leagues to `CompetitionDetail`. Wired into `CompetitionCard`, LiveView + MatchDetailView competition links. i18n: `tournament.tabsBracket/emptyBracket`.
- **Commentary** — re-verified generic after the refactor: every match-click path (LiveView, WorldCupView, TournamentView, CompetitionDetailView, TeamDetailView, LiveNowWidget) converges on `/live/match/:id` (`MatchDetailView`), which loads commentary by `match_id` with an empty state. Removed the now-orphaned side-panel trio `MatchDetail.vue`/`CommentaryTimeline.vue`/`CommentaryEvent.vue`.
- **Club squads & player photos** (top-5 leagues):
  - **Backend** `scripts/sync_club_squads.py` (new; WC `sync_apifootball.py` untouched) — resumable, rate-limited (`--max-requests`, default 90/run; progress manifest; `--league`), writes `public/data/leagues/<slug>-<season>.json`, reuses the WC image layout. Full 5-league sync ≈105 api-football requests (~2 days on the free 100/day tier).
  - **Frontend** `stores/clubTeams.js` loads those league JSONs and resolves a live-score-api team to its api-football squad **by normalized name** (the two providers use different team ids — mirrors the WC name-match). `TeamDetailView` renders the club squad with `PlayerPositionGroup`/`PlayerPaniniCard` + `PlayerDetailModal`, falling back gracefully (live-score-api squad, then recent matches) when no roster JSON matches. Team names in standings + match rows now link to `/live/team/:id`.
- **Local-language news** (RO/PL/CZ/SK):
  - **Backend** `RssFeedManager` — expanded feed catalogue (all URLs verified live): RO +Digi Sport/ProSport, PL +Sportowe Fakty/Przegląd Sportowy/Weszło, CZ +Sport.cz, SK +Sportnet. `get_news` gains a `langs` filter (CSV) that also pulls brand-scoped feeds; `/football/news?langs=…`.
  - **Frontend** — News page language chips driven by brand config `newsLanguages` (football1 en/pl/sk/cs, football2 en/ro/cs), UI language pre-selected; per-article language tag on cards. i18n: `news.language/allLanguages`.

### Technical cleanup & consolidation (2026-08-25, round 4)

Refactor-only round (zero behaviour change). Frontend on `feature/european-competitions-extension`; backend on `feature/football-news-club-sync`.

- **Unified rosters store** — `worldcupTeams.js` + `clubTeams.js` merged into **`src/stores/rosters.js`** (`useRostersStore`, with `useWorldCupTeamsStore` kept as a back-compat alias per the branding note). WC and club rosters live in separate collections with separate name matchers (they never cross-match); player-details / fantasy / selection are shared. Club API: `loadLeagueRosters(season)`, `getClubTeamByName`, `getClubTeamById`. `clubTeams.js` deleted. Note: `src/stores/teams.js` is a **different** store (live-score-api team reference: last matches / squad).
- **Unified squad view** — `TeamSquadView.vue` is now the single squad page with two preserved render modes: WC/tournament (TeamBanner + Panini, gated to tournament routes) and club/generic (header + recent matches + Panini + fallback, resolved by name). `/live/team/:id` points at it (route name `TeamDetail` kept); `TeamDetailView.vue` deleted. The previously-broken `/tournament/:cid/team/:id` now renders club mode.
- **Dynamic seasons** — `CompetitionDetailView` season options/labels come from `/livescore/seasons` (competition store `loadSeasons()`, cached). Removed the hardcoded `SEASON_ANCHOR_START = 2026`; any label fallback anchors on **today's date** via new **`src/utils/season.js`** (`currentSeasonStartYear` / `currentSeason`), which also replaces the `|| '2026'` roster-season defaults. Standings still default to the competition's config `seasonId`. **Backend:** `sync_club_squads.py --season` now defaults to the date-derived current season (manifest keys on season); `sync_apifootball.py` gained `--league/--season` args (defaults stay 1/2026 — the WC is a fixed edition).
- **`.gitattributes`** added to both repos (`* text=auto eol=lf` + explicit types) to normalise to LF and silence Windows CRLF warnings. No bulk renormalisation was run.

---

## RECENT UPDATES (2026-06-08)

Decisions and conventions added in this round of work — keep these in mind when editing.

### Tournament 2026 rebrand
- All visible occurrences of "World Cup" / "World Cup 2026" replaced with **"Tournament 2026"** in copy, headlines, footer, nav, routes (`/world-cup` → `/tournament` with redirects for old links).
- Per-locale equivalents: RO "Turneul 2026" · CZ "Turnaj 2026" · SK "Turnaj 2026" · PL "Turniej 2026".
- Internal identifiers kept on purpose: `useWorldCupTeamsStore`, i18n key prefix `worldcup.*`, `wc2026-teams.json`, `WC_2026_COMPETITION_ID`, `WC_2026_GROUPS`. None are visible to users.

### Subscription via external carrier landings
- New users on supported countries are redirected from the "Sign up" CTA to a carrier landing page (SMS / mix billing) instead of the internal phone form. Mapping in `src/config/landingUrls.js`:
  - Nation Foot × SK / PL → `https://premium.nationfoot.com/<sknatf|plnatf>/click/` (sms); × CZ → `https://premium.nationfoot.com/cznatf/` (mix)
  - Goal Plaza × CZ / RO → `https://premium.goalplaza.com/<czgoal|rogoal>/...`
- Brand × country combos without a mapping (e.g. GB on either brand) fall back to the internal `/signup` route. To add a new country, drop another line into `SUBSCRIBE_LANDING_URLS`.
- `goToSignup()` in `src/composables/useAuth.js` consults this map and does `window.location.href = ...` when matched.

### Legal endpoints — public contract
- `legalContext()` in `src/services/footballApi.js` sends only `portal_name + country + language`. No `access_code` — anonymous reads on `/about` and `/legals/*` are live.
- The response shape extraction lives in the service per endpoint (FAQ array, contact list join, content string), so the view stays trivial. Don't reintroduce shape parsing in `LegalPageView.vue`.
- Backend response shape sniff: `/about` on some portals wraps in `{data: {content}}`; `/legals/*` returns top-level `{treatment, error_code, error_description, <key>: ...}`. `unwrapData()` handles both.
- **Language switch reloads the page** (2026-12-21, `0d6f5eb`): `LegalPageView` watches `locale` and re-fetches in the new language (`loadSeq` drops late answers). On `/unsubscribe` only the intro text is swapped — the form and reCAPTCHA stay mounted. If the chosen language has no content, it asks again in the country's `defaultLanguage` (on IQ/en you'd see Arabic) rather than show an error.
- Literal `\n` (backslash + n) in backend content is converted to real newlines in the view. The backend cleaned IQ (all 7 pages, ar + en, 2026-12-21); the conversion stays as a safety net.
- Checked 2026-12-21: Goal Plaza × IQ serves all 7 pages (about, contact, faq, terms, privacy, cookies_policy, unsubscribe) in **ar and en**. Missing content answers HTTP 500 with a page-specific `error_code` (terms 2009, privacy 2010, cookies 2064, faq 2007, unsubscribe 2011) or 404/4014 for `/about`.

### Footer — unsubscribe gating
- `unsubscribe` link in the footer is shown **only** when `getCountryKey()` is `CZ` or `SK` (carrier-driven SMS opt-out). On RO / PL / GB it disappears. (The United Kingdom is `GB` since 2026-11-09: `billing.country` id 1 was renamed from `UK`, and the backend matches on the code, so `UK` no longer resolves.) The `/unsubscribe` route itself remains accessible — only the footer entry is filtered.
- For the form behind that link — the `service` payload key, phone prefixes, and the `error_code` → message mapping — see **Unsubscribe page — made to actually work** below.

### Header behaviour
- Single CTA on both brands: **Sign In** (the old Goal Plaza "Sign Up" CTA is gone — Sign Up flow now lives behind the carrier landing).
- AppHeader is rendered on auth pages too, but only the logo (with link to `/`). Nav, search, live badge, hamburger, mobile menu are all hidden via `v-if="!isAuthPage"`.
- Live-matches badge in the top-right is gated by both `PHASE2_LIVE_HERO_ENABLED` and `liveCount > 0` — so it never renders as an empty bordered chip.
- Mobile menu (hamburger drawer) gained a Sign In (green `#16A34A`) / Sign Out (red `var(--color-red)`) row at the bottom.
- Logo on mobile / tablet: `max-width: calc(100vw - 80px)`, `max-height: 40px`. SVG viewBoxes were tightened to remove empty padding so the wordmark fills the canvas — if the user re-exports a logo, retighten or the icon will look small again.

### Nav order (both brands)
Home · Tournament 2026 · Live · News · History · Trivia · Games · Videos, with `highlight: true` on the Tournament entry. **Superseded 2026-08-24** (see European Competitions Extension): a `competitions` entry was inserted after Live, order is now Home · Live · Competitions · Tournament 2026 · News · History · Trivia · Games · Videos, and the Tournament `highlight` was removed.

### Hero copy — Tournament-first
- Headline, body, CTAs in `src/brands/<brand>/components/AppHero.vue` promote Tournament 2026. CTAs point to `/tournament` (primary) and `/live` (secondary). Body line acknowledges the rest of the portal (history / trivia / games / videos).
- Eyebrow was **dynamic** via `src/composables/useTournamentEyebrow.js` — counted down to 2026-06-11, then "Live now", then "Tournament closed" after 2026-07-19. Translations: `hero.eyebrow.{kickoff|kickoffToday|kickoffTomorrow|live|concluded}`. **Superseded 2026-08-24**: the hero eyebrow now uses the static generic `hero.eyebrowGeneric` string; `useTournamentEyebrow.js` is no longer referenced.
- Goal Plaza hero stats strip is now i18n-driven (`labelKey` per stat) — values `48 teams · 104 matches · 12 groups`.

### Backend API alignment (see `docs/FRONTEND_FOOTBALL_API.md`)
- New service + endpoint: `LIVESCORE_API.fantasy` → `fetchFantasy({competitionId, matchId, playerId, teamId, opponentTeamId})`. Surfaced on `PlayerDetailModal.vue` as a "Tournament 2026" stats section, filtered by team (`liveScoreApiId`) + competition `362`, matched to the modal's player by **name** (api-football ids ≠ live-score-api ids).
- Commentary now supports `from_second` / `to_second`. The match-detail store polls incrementally every 15s: ask only for events past `max(match_second)`, dedupe by `id`, append fresh entries to existing array.
- `fetchTeamEventMinutes` signature changed (backend breaking): `{ teamIds, eventTypes, number }`. Old single `team_id` is gone.
- `fetchSquad(creds, competitionId, teamId, season)` and `fetchRosters(creds, competitionId, season)` now require `season`. `TeamDetailView` defaults to `'2026'` (URL can override via `?season=`). Future work: pull valid values from `/livescore/seasons` per competition.
- `fetchTeamLastMatches` accepts optional `{ number }` (1-10).

### News — backend relay (2026-06-08 contract — see `docs/FRONTEND_NEWS_API.md`)
- News is now fully server-side. Frontend calls `GET /football/news` once and renders. Endpoint is **public** (no `access_code`), driven by `portal_name + country + language`. Backend handles RSS fan-out (BBC / Guardian / ESPN + per-country local feeds), 10-min cache, dedup, local-first ordering.
- `src/services/newsApi.js` is a ~50-line shim. NO more browser-side XML parsing or CORS-proxy fallback chain — both gone.
- One frontend safety net: `normalize()` runs `decodeHtml` on `image` and `link` URLs because some feeds (iSport/Blesk) ship signed CDN URLs with `&amp;` baked in; raw browsers don't decode entities inside attribute values, so the CDN signature breaks. Backend would ideally fix at source.
- Article images: `<img referrerpolicy="strict-origin-when-cross-origin">` — needed because The Guardian returns 401 when `Referer` is empty.

### Match kickoff in visitor's country timezone
- `formatKickoff(dateStr, timeStr, { locale })` in `src/utils/liveScoreFormat.js` parses live-score-api's UTC `date` ("YYYY-MM-DD") + `time` ("HH:MM:SS") and renders in the country's timezone — `Europe/Bucharest` for `ro.*`, `Europe/Prague` for `cz.*`, etc. (map in same file as `COUNTRY_TZ`).
- Used by `LiveMatchRow`, `CompetitionDetailView`, `TeamDetailView`, `H2HComparison`, and `matchMinuteLabel`. When you add a new view that renders a match date/time, route through this helper instead of `toLocaleDateString` so the visitor doesn't see UTC.
- Returns `{ date, time, dateTime }` so callers pick what they need.

### Polling intervals
- Bumped in `src/config/livescore.js` from the original 15-30s defaults — live data is rarely changing at the original cadence and we were burning API budget. Current values: `live=60s`, `hero=60s`, `detail=120s` (commentary + stats on match page), `liveStandings=60s`. All polling pauses when `document.visibilityState !== 'visible'`. Commentary polling is **incremental** (`from_second = max(seen)+1`, append + dedupe) — small payload per cycle.

### Live page — Tournament 2026 priority
- The Europe filter (`filterEurope: true` by default) now **always includes** Tournament 2026 matches even though the host countries (US/MX/CA) aren't in `EUROPE_COUNTRY_IDS`. The grouping computed (`matchesByCompetition`) inserts the WC group first, then everything else in arrival order. Same applies to `filteredFixtures`.
- `/tournament` match rows navigate to `/live/match/:id` on click (full commentary + stats page). The old inline `MatchDetail` side panel was removed from `WorldCupView`.

### Match detail — stats / lineups shape
- live-score-api returns **statistics as a flat object** like `{ yellow_cards: "1:1", possesion: "54:46", ... }`. Service transforms to `[{ type, home, away, _rawKey }]` array with a curated `STAT_ORDER` and label prettification (incl. fixing backend typos `possesion`/`fauls`).
- **Lineups** come wrapped as `{ lineup: { home: { team, players }, away: { team, players } } }`. Service unwraps and splits players into `starting` / `substitutes` via the `substitution` flag ("0" = starter, "1" = sub).
- The right-side "Key Events" panel renders `summaryEventsDescending` (newest first); `summaryEvents` (ascending) is kept for the scoreboard goal lists.

### Homepage anonymous teaser
- Backend `/football/products` requires `access_code`, so anonymous visitors can't pull the live catalogue. `src/config/featuredSamples.js` holds a static snapshot (4 games + 4 videos pulled from Goalplaza on 2026-06-08). IDs are real and identical on both portals, so a click → `/login?redirect=/games/<id>` → after auth the user lands on the actual product page.
- `FeaturedGames.vue` and `FeaturedVideos.vue` render the samples when `!authStore.isAuthenticated`; the live store is queried only after login.

### DoLogin token format
- `/dologin/:token` accepts either `123456` (raw 6-digit access code) or `AB123456` (2 letters + 6 digits, case-insensitive — the letters are stripped before login). Regex: `^[A-Za-z]{2}\d{6}$`. Anything else passes through to the login API as-is so we don't accidentally reject other token shapes.

### Video player — click-to-load
- `VideoDetailView` shows the thumbnail with a play button overlay until the user clicks. Then it swaps in `<video controls autoplay playsinline>` with `src = video.videoUrl`. Saves bandwidth, avoids autoplay UX issues, and supports browsers that block autoplay-with-sound.

### Android games trigger a download
- Android products from `/football/products?product_type=2` have `url` ending in `.apk`. `GameDetailView` renders an `<a download target="_blank">` for these instead of the play RouterLink. `GamePlayView` redirects to the detail page if you somehow land on `/games/<android-id>/play` directly — APKs aren't playable in an iframe.
- HTML5 iframe (`GamePlayView`) used to have `display: none` (dev placeholder leftover). Removed; sandbox/permissions widened (`allow-popups`, `allow-pointer-lock`, `allow-orientation-lock`, etc.) so real HTML5 games work.

### Subscription via external carrier landings
*(unchanged — see earlier entry above)*

### i18n parity + formatting
- All 6 locales (`en/ro/cz/sk/pl/fr`) are now key-identical (`node` script checks `Object.keys` flat across files). JSON files are auto-formatted: when every value in an object is a primitive, keys are vertically aligned; otherwise one-space-after-colon. Don't fight the formatter — run any merge through it.
- `timeAgo(dateString, { t, locale })` (`src/utils/timeAgo.js`) is fully i18n-driven via `time.justNow / minutesAgo / hoursAgo / yesterday`. The BCP-47 fallback map (`en→en-GB`, `ro→ro-RO`, `cz→cs-CZ`, `sk→sk-SK`, `pl→pl-PL`, `fr→fr-FR`) is used for `toLocaleDateString` on older entries.

### User action logging — backend event log (added 2026-07-15)
- New fire-and-forget helper `logEvent({ event_type, product, page, duration_seconds })` in `src/services/footballApi.js`. POSTs to `/football/logEvent` with `portal_name + country + event_type` (+ optional `access_code` read straight from `localStorage[\`${storagePrefix}_access_code\`]` to avoid a circular import on the Pinia auth store). **Never throws** — any network/parse error is swallowed so logging can't break the UI.
- Event types: **601** login (logged server-side inside `/football/auth/login`, no frontend call), **602** launch, **603** page_view, **604** consumption.
- **603 page_view**: single global `router.afterEach` hook in `src/router/index.js` — fires on every navigation (incl. public/legal pages). Only `GameDetail` / `GamePlay` / `VideoDetail` routes attach `product = to.params.id` (that `:id` IS the product id); other `:id`-like params (matchId, teamId) are intentionally omitted.
- **602 launch**: `GameDetailView.vue` logs on every play/download CTA click (`logLaunch`); `VideoDetailView.vue` logs when native playback starts (`startPlayback`).
- **604 consumption** (`VideoDetailView.vue`, native `<video>` only): sums wall-clock time between play↔pause/ended (seeks/pauses excluded), flushed **once per session** on `ended`, `beforeunload`, or route-param change (component is reused, not unmounted, between videos, so `onBeforeUnmount` won't fire on nav). Min 1s guard; a fresh play after a flush starts a new session.

### Unsubscribe page — made to actually work (2026-09-01 → 2026-09-23)

The `/unsubscribe` form had **never** worked on either football portal since the legal pages landed on 2026-05-21. Four separate faults, each of which alone was enough to break it, fixed in commits `4c8bfc2`, `5ecdc4a`, `789cf00`, `accc3aa`. All in shared code (`src/legal/LegalPageView.vue` + base locales) — **both portals, all 6 locales**. `LegalPageView` is not brand-overridden and no brand locale touches `legal.*`.

- **`service`, not `portal_name`** (`unsubscribePhoneNumber` in `src/services/footballApi.js`) — `/football/UnsubscribePhoneNumber` shares its handler with the `/store/` and `/wellness/` routes, whose contract came first and names that field **`service`**. It is the **only** football endpoint that does not take `portal_name`, which is exactly what made this easy to miss. The value was right all along; the key was wrong, and the mandatory-parameter check rejected the call before any handler ran → HTTP 500 on every attempt. The wellness portal, on the same handler, always sent `service`. **Don't "fix" this back to `portal_name`.**
- **Czech `6xx` mobile prefix** (`PHONE_COUNTRIES`, `LegalPageView.vue`) — the CZ entry matched `/^7\d{8}$/`, but Czech mobiles start with **6** (601-608) as well as 7 (70x, 72x-73x, 77x, 79x). Every O2/Vodafone 60x subscriber typed a valid number and watched the submit button stay disabled with no error text (the form gives no feedback beyond the valid-state border). Now `/^[67]\d{8}$/`, placeholder `6xxxxxxxx`. **Open follow-up:** PL is `/^[5-9]\d{8}$/` and has the same shape of gap — the `45x` mobile range is rejected, while `9xx` is accepted though not allocated to mobile. Left alone deliberately; wants the operator's prefix list before touching a live market.
- **Error codes → messages** — the endpoint answers **HTTP 500 for every failure** and puts the real reason in `error_code`, so the status tells you nothing; the code is the only signal. `ApiError` already exposes it (`errorCode` ← `data.error_code`, populated on 500 too), so no service change was needed. The catch used to render `e.message` — the backend's own English text, which names internals (`ERR_INSERTING_PORTAL_UNSUB_BLACKLIST` and friends) to a Czech or Polish subscriber. **That raw message is never shown now**; the message comes only from `UNSUB_ERROR_KEYS[code]` → i18n.

  | code | i18n key | why specific / generic |
  |---|---|---|
  | 2031 invalid format | `error_invalid_number` | the only one the user can fix; message names the country's `{dialCode}` so they see what was expected |
  | 2048 no subscription | `error_not_found` | may be a mistyped number → **red, form stays reachable** |
  | 2057 already canceled | `already_canceled` | they are done; silence would leave them believing they are still billed — **green success box, see below** |
  | 2053 too many requests | `error_too_many` | **reworded on purpose**: the throttle is portal-wide, NOT the caller's doing, so the copy blames us ("we are receiving too many requests"), never them |
  | 2027 IP blacklisted | `error_blocked` | otherwise they retry identically forever; points at another network or contacting us |
  | 2001, 2056 | generic | **our** bad request (missing params / unknown country) — also `console.error` via `UNSUB_FRONTEND_BUG_CODES` so they surface instead of hiding behind a polite message |
  | 2054, 2055, 999 | generic | internal insert failures / unhandled exception — nothing the user can act on |

- **2057 is a success, not an error** (`UNSUB_SUCCESS_CODES`) — "this number no longer has an active subscription" is the outcome the caller came for, so it takes the same green `.legal-success` box as a subscription we just cancelled and **replaces the form**; only the wording differs. Hence the i18n key is `already_canceled`, **not** `error_*` — it renders in a success box, so don't rename it back. No `resetRecaptcha()` on this path: the widget lives inside the form being unmounted.
- **Known trade-off:** 2048 and 2057 confirm indirectly whether a number has or had a subscription, so they technically allow enumeration. Accepted deliberately — a legitimate subscriber blocked without explanation is a certain cost, enumeration a theoretical one, and the backend already has the IP blacklist (2027) and the throttle (2053) for exactly that. If this ever needs tightening, merge the two into one message ("this number has no active subscription").

### Compliance round — cz.goalplaza.com complaint (2026-11-30)

Triggered by a journalist complaint (possible ČTÚ / ČOI / ÚOOÚ escalation). Before/after screenshots: `../fotball-portal-evidence/2026-11-30-*`. Rules that must hold from now on:

- **No fake personalisation, ever.** Anonymous visitors see no name, XP, "games left", challenge, streak, friends list, leaderboard or account state. The Goal Plaza hero's right column is a neutral sign-in CTA (`hero.loginPrompt/loginCta`) for anonymous users and real catalogue titles (no counters) for logged-in users. The F2 home "friends leaderboard" strip and the `GameDetailView` leaderboard / invented "Long Range Legends" copy / fake controls / "Trending today" / "Single player" were deleted.
- **No fabricated numbers.** `plays`/`views` were derived from `rating_count` (number of *ratings*) and labelled as launches/views — every display of them is gone, and so is the "Most played" sort (default sort is now `rating`). Ratings render only when `> 0`; the static `featuredSamples.js` ratings were zeroed. Home tile counts appear only when they are the real loaded catalogue size. Goal Plaza hero stats are **computed** from `europeanCompetitions.js` (it is 15, the old hardcoded "17" was wrong). Eyebrows no longer claim "updated daily" / "N categories"; Goal Plaza games subtitle no longer promises daily tournaments.
- **Operator footer on every page.** `src/config/operatorInfo.js` (`brand × country`) → `AppFooter` operator block (company, address, reg. no., VAT, contact, price, cancellation). Only `football2.CZ` has an entry today. `AppFooter` is now rendered on auth pages too (was hidden on `/login`, `/signup`, `/dologin`).
- **News = football only.** `services/newsApi.js` keeps an article only if the first two URL path segments carry a football category (`fotbal`, `futbal`, `football`, `soccer`, `pilka-nozna`, …) and none of the excluded ones (`hokej`, `nhl`, `biatlon`, `mma`, `tenis`, `basketbal`, `blesk-sport`, …). No category → dropped (e.g. fanatik.ro, weszlo.com). Applies to `/news` and the home widget alike. Store `limit` raised to 40 to compensate. **The backend (`RssFeedManager`) should filter at ingestion too** — not done yet, the frontend filter is the safety net.
- **News section hidden when there is no news.** `/football/news` may answer `empty: true` (backend contract, 2026-11-30). `newsApi` exposes it as `empty`; the news store keeps `availability` (`unknown | available | empty`) decided by the **default** request only (no `langs`, page 1) — a backend `empty: true` **or** a first page left with zero articles after the football filter → `empty`. `AppHeader` (desktop + mobile menu) drops the `news` nav item and `HomeView` drops the news block unless `newsAvailable`; both call `checkAvailability()` (one shared request, also seeds the widget). The section is hidden until confirmed, so it can appear a moment after first paint. The `/news` route itself stays reachable (shows its empty state).
- **News copyright surface.** Excerpts are capped at 150 chars (`truncateSnippet`); publisher images are never hotlinked — each article gets one of our own `public/images/landing/*` gallery images (decorative, `alt=""`).
- Typo fixed: "officiálních afiliací" → "oficiálních afiliací" (CZ) and the SK equivalent.
- **Goal Plaza × CZ subscription discontinued** — billing stopped **2026-10-01**. Paid access ran to the end of each paid period — **no end date is shown**: billing retries pushed some access past 8 Oct (to late October), and a fixed date contradicted support's answers to customers. `src/config/serviceNotices.js` (`brand × country`) drives: the permanent `ServiceClosedBanner` (`components/shared/`, i18n `serviceNotice.*`, past tense) on Home (top of `<main>`) and `/login`; and **sign-up closure** — the `/login` "Sign up" link is hidden, `goToSignup()` is a no-op, and the router guard sends `/signup` to `/login`. Don't just delete the `landingUrls.js` mapping to "close" a market: `goToSignup` would then fall back to the internal `/signup` form. Nation Foot × CZ is deliberately untouched. The operator footer (incl. the 99 Kč price line) stays on purpose.

### Iraq market on Goal Plaza — Arabic, right-to-left (2026-12, branch `feature/goalplaza-iraq-arabic`)

`iq.goalplaza.com` → country **IQ** (`defaultLanguage: 'ar'`, `languages: ['ar', 'en']` — footer selector **plus a header toggle** (country flag `headerLangSwitcher: true` → `showHeaderLangSwitcher` in `i18n/index.js`; one button showing the target language, `EN` / `عربي`, also on auth pages), choice kept in the `football2-locale-IQ` cookie, `dir` follows the chosen language), added to `football2.countries` only. 7th locale **`ar`** (`src/i18n/locales/ar.json` base + `src/brands/football2/i18n/locales/ar.json`), key-identical to `en` (**642 keys** in every locale since the trivia API round, 2026-12-20). Tournament copy is the generic **"بطولة 2026"** — no كأس العالم / FIFA. Iraqi month names (حزيران، تموز). Brand name stays Latin "Goal Plaza".

- **Full mirroring is intended** (decided 2026-12-05): in Arabic the whole layout flips — logo on the right, nav read right-to-left, actions on the left — like every Arabic news/sports site. Not mirrored: logos, photos/posters, video player, games, digits/scores, Latin team/competition names. Home team renders on the right (reading start). Don't "fix" this back to LTR menus with RTL text only. The header `EN` toggle exists so non-Arabic speakers can check structure and content.
- Home `LiveNowWidget` link to `/live` used `news.seeAll` ("See all news"); it now uses `common.seeAll` ("See all") — all markets.
- **RTL mechanism:** `i18n/index.js` sets `<html lang dir>` (`RTL_LOCALES = {'ar'}`, `applyDocumentLocale`). Flex/grid mirror by themselves; component CSS was converted to **logical properties** (`margin/padding-inline-*`, `inset-inline-*`, `border-inline-*`, `text-align: start|end`, `border-start-*-radius`). **New CSS must use logical properties, never `left`/`right`/`margin-left`…** — the only physical survivor is the `left:50% + translateX(-50%)` centring in the Goal Plaza hero notch.
- Direction-bound glyphs: text arrows `→ ←` in templates are wrapped in `<span class="rtl-flip">`; `AppIcon` `chev-l`/`chev-r` get `.rtl-flip`; mirrored by `[dir="rtl"] .rtl-flip` in `styles/main.scss`. Write arrows in **Arabic strings** already pointing the RTL way (`←` = forward).
- **Never use `:global(...)` in scoped CSS for RTL rules** — Vue replaces the whole selector with the inner part (`:global([dir=rtl]) .x` became `[dir=rtl]` and mirrored the entire `<html>`). Use a plain ancestor: `[dir="rtl"] .x`.
- Latin data in RTL (competition/team names) that truncates with an ellipsis needs `dir="auto"` (see `CompetitionCard`), otherwise the ellipsis eats the start of the name.
- Fonts: `Cairo` (Google Fonts link in `index.html`) is put first for `:root[data-brand][lang="ar"]`; Latin brand fonts have no Arabic glyphs.
- Dates/times: `ar → 'ar-IQ-u-nu-latn'` (Arabic formatting, **Western digits**, to match scores from the API). Timezone `IQ → Asia/Baghdad`.
- Own HTML5 games get `?lang=en` for locales they don't support (`ar`, `fr`).
- Unsubscribe form knows `IQ` (+964, `7xxxxxxxxx`); the footer link stays CZ/SK-only.
- Fixed along the way (all markets): the mobile Top Competitions grid overflowed sideways (`repeat(2, 1fr)` → `minmax(0, 1fr)`).
- **Not wired yet:** no carrier landing for Goal Plaza × IQ (sign-up falls back to the internal `/signup` form), no operator/price footer data for IQ,  no Arabic news feeds, live-score team names stay English (`LIVESCORE_LANG_MAP` has no `ar`). (Trivia: solved 2026-12-20, see **Trivia — own backend bank** below.)
- **Hardcoded strings pass (2026-12-04, all 7 locales):** template copy, table headers (`table.*`, incl. per-country short forms P/W/D/L…), tooltips, `aria-label`s and `alt`s now go through i18n (`a11y.*`, `common.*`, `live.*`); match-statistic labels are translated from the API key via `utils/statLabel.js` → `matchStats.<key>` (fixes the backend typos `possesion`/`fauls`); the 10 `worldcup.playerWc*` keys that were used but never defined now exist. Components without `t` in `<script>` use `$t` in the template. Remaining `t('key', 'Fallback')` calls all point to existing keys.
- News languages: `football2.newsLanguagesByCountry.IQ = ['ar', 'en']` replaces the brand-wide `newsLanguages` on IQ only (NewsView picks the country list first); Arabic chip pre-selected. Shows content once the backend serves Arabic feeds (`langs=ar`).
- News: `isFootballArticle()` trusts `article.category === 'football'` (backend keyword classification) before the URL rule — needed for Arabic sources whose URLs carry no football category.

### Per-country content — competitions, hero copy, language (2026-12-05)

- **Competitions per country** (`src/config/europeanCompetitions.js`): on top of `brand`, entries take `countries` (allow-list) and `excludeCountries` (deny-list); `getCompetitionsForBrand(brand, country = getCountryKey())` applies both (pass `null` to skip), so the hub, home Top Competitions, hero stats, rosters and the live/fixtures CSV filter are all country-scoped. Local leagues show **only in their own market**: Liga I → RO, 1st League → CZ, Ekstraklasa → PL, Slovak Super League → SK (GB/FR have no local league). IQ hides Conference League, Eredivisie, Primeira Liga, Süper Lig (`excludeCountries: ['IQ']`) → 9 competitions. IQ instead gets **15 Arab/Asian competitions** (`countries: ['IQ']`, ids checked by the backend 2026-12-05 against our live-score-api plan) → 24 in total:
  - tier **`arab`**: Iraq Stars League 281, Saudi Pro League 313, Qatar Stars League 305, UAE Pro League 354, Egyptian Premier League 36, Botola Pro 38, Jordanian Pro League 287 (season 56), Kuwait Premier League 33, Oman Professional League 301, King's Cup 315, QSL Cup 307, Egypt Cup 272;
  - tier **`asia`**: Asian Champions League Elite 243, Asian Champions League Two 242, Gulf Club Champions League 509. Labelled "Asian …", never "AFC" (trademark rule).
  - Not in the plan / no current matches: Iraq FA Cup, Kuwait Emir Cup, Jordan Cup, UAE/Morocco/Oman cups, Arab Club Champions Cup, Gulf Cup, Arab Cup — add when a new edition has matches.
  - `COMPETITION_TIER_ORDER` starts with `arab, asia` (empty tiers are hidden elsewhere). `top: true` adds an entry to the home Top Competitions (sorted by tier order): Iraq, Saudi, Qatar, Egypt leagues + Asian CL Elite.
  - **Localized names**: optional `names: { ar }` / `countryNames: { ar }` on an entry, read through `competitionName(comp, locale)` / `competitionCountry(comp, locale)` (CompetitionCard, CompetitionDetailView, TournamentView). The Club World Cup keeps its API name (its Arabic name contains "World Cup"). Card names clamp to two lines (Arabic names are long).
  - **Club squads / player popup** for the Arab leagues: frontend wired (`rosters.js` `LEAGUE_SLUGS` 281 `iraq-stars-league`, 313 `saudi-pro-league`, 305 `qatar-stars-league`, 354 `uae-pro-league`, 36 `egyptian-premier-league`, 38 `botola-pro`, 287 `jordan-pro-league`, 33 `kuwait-premier-league`, 301 `oman-professional-league`; tier `arab` in `CLUB_ROSTER_TIERS`). Backend synced them 2026-12-05 (RVDPlatform `4050250`, all season 2026 incl. Jordan → `<slug>-2026.json`, ~3,000 player photos). API-Football rosters are thin for Oman (9/14 teams empty), Iraq (6 empty), Jordan, Kuwait — those team pages fall back to live-score-api squad / recent matches; nothing to fix on our side. 19 global `CLUB_ALIASES` added from `check_club_name_matching.py`; "AL Ahli Jordan" and "Sama Al Sarhan" have no API-Football counterpart. Known data gap: live-score-api Iraq standings return only 5 of 20 teams.
  - **Club lookup is league-scoped**: Arab names repeat across countries (Al Ahli, Al Shabab, Al Nasr…). `getClubTeamByName(name, { competitionIds })` — `TeamSquadView` passes the competition ids of the team's recent matches (+ `?competitionId`); when one maps to a synced league (`leagueSlugForCompetition`), the search (exact, then containment) stays inside that league's file and returns null rather than crossing leagues. No known league → global index as before. `CLUB_ALIASES_BY_LEAGUE[slug]` holds aliases valid in one league only (Kuwait `al nasr`→`al nasar`, Oman `al nassr`→`al nasr`; global they would break Al Nasr UAE / Al Nassr KSA).
  - IQ hero: "Arab and European football, all in one place"; second stat counts Arab leagues (`statArabLeagues`, IQ copy only).
- **Per-country copy**: `useCountryCopy(prefix)` (`src/composables/`) → `ct(key)` reads `<prefix>.country.<CC>.<key>` when it exists, else `<prefix>.<key>`. Country keys live in the **brand** locale files, only in the languages that country offers (IQ: `src/brands/football2/i18n/locales/{en,ar}.json` → `hero.f2.country.IQ.*`), so base-locale parity is unaffected. Used by the Goal Plaza hero. IQ copy promotes Arab + European football now that the Arab leagues are listed.
- Hero stat label `hero.f2.statGroups` is now "European cups" in every locale (was "UEFA cups" — UEFA is off-limits in marketing copy).
- **`getLanguage()` follows the chosen UI language** when the country offers it (IQ ar/en, GB en/ro), else the country default. Products, legal pages, news and live-score `lang` all use it. `App.vue` reloads games + videos on a locale switch (descriptions come translated from the backend). Single-language markets are unchanged. Legal pages: IQ has ar + en content (2026-12-21); GB/ro not checked (without Romanian content it falls back to English).
- **Tournament page after the tournament**: live-score-api `/fixtures` only returns matches still to be played, so `/tournament?tab=fixtures` was empty after 19 Jul (all markets). `WorldCupView` now falls back to `compStore.loadResults()` (`scores/history`, paginated) over `WC_2026_DATES`. The groups tab falls back to the known `WC_2026_GROUPS` ids when `/groups` returns none (each GroupCard loads standings by `group_id`). The view also no longer reuses another competition's fixtures left in the shared store.
- **Season selector** (`CompetitionDetailView`): `/livescore/seasons` is the global list of every season (incl. single-year ones pre-created for future tournaments, e.g. "2028", "2030"), so the options are the competition's config `seasonId` + up to 3 **earlier** seasons in the **same format** (split `2026/2027` vs single-year), never the list's highest ids. No `seasonId` (national cups) → no selector. (Bug seen 2026-12-05 on the Iraq Stars League: 2028 / 2030 offered.)
- **News images are generic on purpose** (compliance round 2026-11-30, copyright) — publisher images are never shown.

### Video subtitles (2026-12-21)

Contract: RVDPlatform `docs/FRONTEND_VIDEO_SUBTITLES_API.md`. `/football/products` (+ detail) carry `subtitles: [{ language, url }]` on every product (`[]` = none; 12 of the 20 videos have `ar` + `en`). Mapped as `video.subtitles` in `productMapper.js`.

- **Never `crossorigin` on the `<video>`**: the mp4 host sends no CORS, so a plain `<track src="https://media…">` would break playback. Only `*.vtt` has CORS (`*.goalplaza.com`, `*.nationfoot.com` — **not localhost**: in `npm run dev` videos play without subtitles, that's expected). `src/composables/useVideoSubtitles.js` fetches the `.vtt` (no credentials / headers) and gives the player a `blob:` URL; `VideoDetailView` renders one `<track kind="subtitles">` keyed by that URL.
- Shown **only in the site language** (`locale`); no file for it → no track. Loaded once playback starts (click-to-load player), re-loaded on locale change and on video change; late answers dropped (`seq`); blob URLs revoked on change / unmount (`onScopeDispose`). Any failure → plays without subtitles, no message.
- Turned on through the TextTrack API (`mode = 'showing'`, also on `loadedmetadata`) — `default` alone is not honoured for a track added after load. If the viewer turns them off with the player's CC button, that choice holds across language switches of the same video; a new video starts with them on.
- RTL / score isolation is inside the Arabic files (RLM / LRM marks) — add no `dir`.
- Tested 2026-12-21 (Node, real Vue reactivity + real files): IQ ar → en → ro (none) → ar, CC off kept, 1091 (none), vtt 404, network down, race between videos, revoke on unmount; CORS headers checked per origin. **Not tested in a real browser** (no browser tooling here): Safari iPhone (incl. full screen) and Chrome Android must be checked by hand.

### How to hand over a deploy (owner rule, 2026-12-21)

- The owner runs every deploy, in one line: `python deploy_football.py` (RVDPlatform `scripts/deployment/`, portal picked by `curent_portal_name`). **Never write long deploy procedures** — no S3 backup steps, no `curl` checks, no rollback scripts.
- Only say, briefly, what has to be done **in addition** to the script (e.g. switch `curent_portal_name`, a missing `.env.<brand>` file, a backend change that must be live first). If nothing extra is needed, say so in one line.
- Verification after a deploy is done by the team in the browser.

### Deploy prerequisites (checked 2026-12-05)

- Deploy = RVDPlatform `scripts/deployment/deploy_football.py`: runs `npm run build -- --mode football1|football2` **in this folder**, wipes the S3 bucket except `images/{teams,players,venues}/`, uploads `dist/`, invalidates CloudFront. So production gets exactly what is local at deploy time.
- **Env files** (gitignored, must exist locally): `.env.football2` (Goal Plaza: `api.dnaperf.com`, `Goalplaza`) and `.env.football1` (Nation Foot: `api.rvdhub.com`, `Nationfoot`, created 2026-12-05). Without them the bundle has an empty API base and login breaks.
- **2026-12-05 sync done** (backend, no script changes): all 21 league files (12 European with full squads + 9 Arab), `wc2026-teams.json` (48 teams, 1,226 players), `images/players` ~202 MB / 10k files, `images/teams` 16 MB, plus `images/venues`. First deploy after this uploads ~220 MB; later deploys skip existing images (`skip_existing_prefixes`). Only new alias: Czech `sk lisen` → `artis` (verified: code LIS, Stadion SK Líšeň, Brno).
- **Generated data** (gitignored, produced by the backend syncs into this folder): `public/data/wc2026-teams.json` (`sync_apifootball.py`), `public/data/leagues/<slug>-<season>.json` + `public/images/{players,teams}/` (`sync_club_squads.py`). `data/` is re-uploaded on every deploy, so a missing file locally = missing in prod. On 2026-12-05 production had **none** of them (no club squads, no Tournament rosters ever served); locally only the 9 Arab league files existed.

### Own HTML5 games catalogue v1.2 (2026-12, branch `feature/html5-v1.2-games`)

All licensed games (10 HTML5 + 17 Android) on Nation Foot (portal 80) and Goal Plaza (portal 81) are replaced by 20 own HTML5 football games (catalogue `jocuri_html`, release v1.2). `/football/products` now returns **only type 1** for games — 0 Android. Videos unchanged. DB work is done in RVDPlatform, not here; **deploy only after the games are live on both portals in the DB.**

- Game files: `https://media.rvdhub.com/games4/<code>/<slug>.html`, all portrait. Poster 480x480 in `banner_small`/`icon_small` (`icon_large` is NULL — `thumbnailUrl()` already falls through). Titles stay **English** in every locale; descriptions come translated from the API.
- `featuredSamples.js` `SAMPLE_GAMES` = Sand Volley / Valley Cup / Twelve Yards / Cage Duel. ids are the real `store.product.id`s (Sand Volley 2059, Valley Cup 2064, Twelve Yards 2063, Cage Duel 2049 — checked 2026-12-03); re-check them if the catalogue is re-imported.
- Game filters are **data-driven** (`games` store `platformCounts` / `availablePlatforms`): no platform option with 0 games, platform bar hidden with ≤1 real platform, category pills hidden with ≤1 category, and a selected platform/category that no longer exists falls back to `'all'`. Android support stays in the code.
- `GamePlayView`: for `games4/` URLs only, `?lang=<UI locale>` is appended to the iframe src (games also read `document.referrer`). **Never** put `referrerpolicy="no-referrer"` on that iframe.
- Posters have the title lettered into the art: `GameCard` thumbnails are **square** (no 16:10 crop), the poster platform badge shows only for non-HTML5 (it covered the title), the detail hero shows the whole poster (`contain` over a blurred copy), and the Goal Plaza hero phone tiles are square.
- Games subtitles no longer promise Android (base + both brands, all locales).

### Trivia — own backend bank (2026-12-20, branch `feature/football-trivia-api`)

Open Trivia DB (English-only, all sports) is replaced by `GET /football/trivia/quiz`. Contract: RVDPlatform `docs/FRONTEND_TRIVIA_API.md` (bank: `docs/db/trivia.md`, 248 active football questions, en / ar / ro). `services/triviaApi.js`, `config/trivia.js` and the `/opentdb` Vite proxy were deleted.

- **One call = one recorded quiz** (+ a 602 launch logged by the backend → the frontend sends **no** 602 for trivia; the 603 page view stays). Call only on Start / Play again — never prefetch, never cache. `fetchTriviaQuiz({ accessCode, portalName, language })` sends `access_code + portal_name + language` only (no filters).
- **`language` is always the UI locale** (`getCurrentLocale()`). The backend answers in `language` (whole quiz in English when it has none in the requested one — e.g. `cz`, `sk`, `pl`, `fr` today; note we send our own `cz`, not ISO `cs`). `languageFallback` (`language !== requestedLanguage`) shows `trivia.fallbackNotice`.
- **Language switch mid-quiz → the same quiz in the new language** (owner decision 2026-12-21, replacing the 2026-12-20 "quiz keeps its language" rule). `TriviaView` watches the locale; while `status === 'playing'` the store's `relocalize(lang)` calls `GET /football/trivia/quiz/<quizId>` (`fetchTriviaQuizById`: read-only, no new quiz, no 602) and swaps **only the texts, by question id and answer id**; current question, answers given, feedback and score stay. Applied only if every id matches. `quizId` null, 404/4031, network or 500 → the quiz silently keeps its language (console.warn only), the page still switches. On the result screen nothing is refetched; Play again uses the new language. A `seq` counter drops late answers (en → ar → en quickly ends on en; a new quiz cancels a pending switch); a switch during the initial load re-asks right after it.
- **The quiz direction follows the language of the texts held** (response `language`, `RTL_LOCALES` exported from `i18n/index.js`), not the page: question + answers sit in `.trivia-question__content` with their own `lang`/`dir` (RTL only for `ar`; an English fallback quiz is LTR on the Arabic site; a quiz that could not be re-fetched keeps its direction). A fallback on switch (`language !== requestedLanguage`) shows `trivia.fallbackNotice`, like a new quiz. Badges, feedback, buttons, progress and results are page chrome. The correct answer inside the feedback sentence is a `<bdi>` in the quiz language; scores / `n / total` are `<bdi dir="ltr">`. Arabic quizzes use أ ب ج د option markers.
- **Answers render in the order received** (pre-shuffled; boolean = true, false), keyed by `answer.id`. Checking is local: `selectedId === correctAnswerId`, no round trip. Texts are plain text — never `v-html`.
- **Errors**: 401/4007 → the global `request()` handler (logout + login); 404/4030 → `trivia.errorEmpty` (friendly, with Try again); 400 → `trivia.errorRequest` + `console.error` (our bug); 500 / network → `trivia.errorLoad`. Never an empty page.
- i18n `trivia.*` rewritten from "sport" to football in all 7 locales; new keys `eyebrow, retry, scoreLabel, errorRequest, topic.*` (9 backend topics).
- **Tested 2026-12-20** against production with the shared test access code (Vite `ssrLoadModule` harness rendering the real view): Goal Plaza IQ ar / en + mid-quiz switch (re-tested 2026-12-21 with the by-id call: IQ en → ar → en, GB en → ro → en, fallback via `cz`, race, quizId null, 4031, network, result screen), RO ro, GB en / ro, CZ → English fallback, 4030, network down, 400. Nation Foot has its **own** test access code (Goal Plaza's is refused there with 401); tested the same way on 2026-12-20: GB en / ro, SK / PL / CZ → English fallback with the notice shown, 4030, network down.
- Content caveat (backend): 129 of the 251 bank questions are flagged `mentions_trademark` (World Cup, FIFA, Champions League…), against the branding rule for user-facing copy. Backend/owner decision, not filtered on the frontend.

### CZ market on Nation Foot — added 2026-08-27
- `football1.countries` is now `['UK', 'SK', 'PL', 'CZ']`; Nation Foot serves the Czech market from `cz.nationfoot.com` (subdomain `cz.` → `CZ` was already in `countries.js`, shared with Goal Plaza).
- No new locale needed: the `cz` base locale and the `src/brands/football1/i18n/locales/cz.json` override already existed and are key-complete. Czech UI copy, `Europe/Prague` kickoffs and the `cz→cs-CZ` date fallback all came for free.
- Subscribe CTA: `SUBSCRIBE_LANDING_URLS.football1.CZ = 'https://premium.nationfoot.com/cznatf/'` (**mix** billing — no `/click/` suffix, same shape as Goal Plaza × CZ, unlike the SMS SK/PL landings).
- News: `football1.newsLanguages` gained `'cs'` → `['en', 'pl', 'sk', 'cs']`. Depends on the backend local-feed work (iSport / Sport.cz are already in `RssFeedManager.py`).
- Competitions: the Czech 1st League (id 72) now shows on **both** portals. `brand` in `src/config/europeanCompetitions.js` accepts a **string or an array** — `getCompetitionsForBrand` handles both. Nation Foot now surfaces 16 curated competitions, Goal Plaza 15.
- Already generic, nothing to change: footer `unsubscribe` link (gated on CZ/SK), `+420` phone validation in `LegalPageView.vue`, legal/about endpoints (country + language driven).

---

### French locale + FR market (Goal Plaza) — added 2026-07-14
- Added a 6th locale `fr` (`src/i18n/locales/fr.json` base + `src/brands/football2/i18n/locales/fr.json` Goal Plaza override). Key-identical to `en` (parity check passes).
- Uses the generic **"Tournoi 2026"** for the tournament (no "Coupe du Monde" / FIFA in user-facing copy). Internal `worldcup.*` keys kept as elsewhere.
- New country **FR** (France) in `src/config/countries.js`: `defaultLanguage: 'fr'`, `languages: ['fr']`, subdomain `fr.` → `FR`. Added to `football2.countries` (`UK, RO, CZ, FR`). Not on `football1`.
- `fr` wired into `src/i18n/index.js` (base + brand imports, `LOCALE_LABELS.fr = 'Français'`), plus `fr→fr-FR` / `FR→Europe/Paris` in `src/utils/timeAgo.js` and `src/utils/liveScoreFormat.js` so dates/kickoffs render in French/Paris time.
- **Not yet wired:** no carrier landing for Goal Plaza × FR in `src/config/landingUrls.js`, so the subscribe CTA falls back to the internal `/signup` phone form. Add a `SUBSCRIBE_LANDING_URLS` line when a French carrier is available.

---

## ARCHITECTURE — BRAND OVERRIDE SYSTEM

The project uses a brand folder system under `src/brands/`. Each brand folder can override styles, config, assets, components and i18n strings from the base.

```
src/
├── brands/
│   ├── football1/          ← Nation Foot (dark/stadium theme)
│   │   ├── assets/         ← logos, hero images, icons
│   │   ├── styles/         ← _variables.scss, overrides.scss
│   │   ├── components/     ← brand-specific component overrides (AppHero)
│   │   └── i18n/locales/   ← per-locale overrides merged over base
│   └── football2/          ← Goal Plaza (vibrant light theme)
│       └── … same shape …
├── components/             ← shared components (games, videos, layout, livescore, history, trivia, news, shared)
├── composables/            ← useAuth, useCatalog, useGames, useVideos, useLiveScores, useCountryCopy, useVideoSubtitles, …
├── config/                 ← brands/*.js, api.js, brand.js, navigation.js, livescore.js, landingUrls.js, …
├── i18n/                   ← base locales (en/ro/cz/sk/pl) + merge logic in index.js
├── legal/                  ← LegalPageView (about/contact/faq/terms/privacy/cookies/unsubscribe)
├── router/                 ← vue-router setup + auth guard
├── services/               ← footballApi (incl. trivia), livescoreApi, apiFootballService, newsApi, historyApi
├── stores/                 ← Pinia stores (see STORES below)
├── styles/                 ← base/_variables.css, _reset.css, main.scss
├── utils/                  ← cookies, decodeHtml, liveScoreFormat, productMapper, accessCode
├── views/                  ← page-level views
├── App.vue
└── main.js
```

### How brands work

- Brand is selected at Vite build time via `--mode football1|football2`. `vite.config.js` aliases `@brand` to `src/brands/<key>`.
- Brand `src/config/brands/<key>.js` exports: key, displayName, colors, fonts, nav items, hero copy, footer config, feature flags, allowed countries.
- Brand `styles/overrides.scss` reassigns the CSS custom properties defined in `src/styles/base/_variables.css`.
- Brand `components/AppHero.vue` is the only per-brand component (loaded dynamically in `HomeView.vue`).
- Brand `assets/` holds `logo.svg`, `logo-footer.svg`, brand-specific icons.
- Brand `i18n/locales/<lang>.json` is recursively merged over the base locale at app boot (`src/i18n/index.js`).

### Shared components must remain brand-agnostic

Use CSS variables, brand-config values, and i18n keys — no hardcoded colors, fonts, copy or brand names in shared components.

---

## PHASE 2 — BUILT (as of 2026-06-01)

These sections were placeholders in the original spec but are now fully implemented. Treat them as production features, not stubs.

- `/trivia` — Football trivia from our own backend bank, `GET /football/trivia/quiz` (since 2026-12-20; Open Trivia DB is gone). See **Trivia — own backend bank** in Recent updates.
- `/history` — Tournament history backed by own backend at `/football/history/*`. Tabs: tournaments, teams, matches, players, squads. See `src/services/historyApi.js`, `src/views/history/HistoryView.vue`, components under `src/components/history/`.
- `/live` — Live scores, fixtures, standings, lineups, H2H, commentary, group stages. Powered by **live-score-api** through own backend `/football/livescore/*` (24 endpoints, see `src/config/livescore.js`). Polling: see **Polling intervals** (live 60s, detail 120s). Main view `src/views/live/LiveView.vue`; sub-views for match detail, H2H, team detail, standings, competition detail, tournament, team squad.
- `/tournament` (renamed from `/world-cup` on 2026-06-08 for trademark reasons) — dedicated Tournament 2026 section. Competition ID `362`; group IDs (A–L) hardcoded as `WC_2026_GROUPS` in `src/config/livescore.js`. View at `src/views/WorldCupView.vue`, store `src/stores/rosters.js` (`useWorldCupTeamsStore` alias), sync output `public/data/wc2026-teams.json` (gitignored — populated by `scripts/sync_apifootball.py`). Legacy paths `/world-cup` and `/world-cup/team/:id` redirect to `/tournament*` for compat. Internal identifiers keep the `wc` / `worldcup` prefix — they aren't user-visible.
- `/news` — served by the backend relay `GET /football/news` (RSS fan-out + cache server-side); `src/services/newsApi.js` is a thin shim plus the football-only filter. See **News — backend relay** and the compliance round.

Other live integrations:
- **api-football** for team/player photos (`src/services/apiFootballService.js`).
- Legal pages (about, contact, faq, terms, privacy, cookies, unsubscribe) all served by `src/legal/LegalPageView.vue`.
- i18n covers 7 locales (en/ro/cz/sk/pl/fr/ar, 642 keys each) with a recursive base-plus-brand-override merge (`src/i18n/index.js`). Per-brand overrides live in `src/brands/<brand>/i18n/locales/`.

---

## DATA SOURCES

All catalogue data comes from the own backend, not from static JSON files.

| Section | Endpoint(s) | Mapper |
|---|---|---|
| Games | `/football/products?product_type=1` (HTML5; Android `?product_type=2` returns nothing since catalogue v1.2) | `utils/productMapper.js` → `mapProductToGame` |
| Videos | `/football/products?product_type=5` (incl. `subtitles: [{language,url}]`) | `mapProductToVideo` |
| Favorites | `/football/favorites` | `mapFavoriteItem` |
| Tournament teams | `public/data/wc2026-teams.json` (gitignored, populated by `scripts/sync_apifootball.py`) | consumed by `rosters` store |
| News | `/football/news` (public, backend relay) | `normalize()` in `services/newsApi.js` |
| Trivia | `/football/trivia/quiz` + `/football/trivia/quiz/<quizId>` (subscriber routes, own bank en/ar/ro) | `fetchTriviaQuiz` / `fetchTriviaQuizById` in `footballApi.js` |
| Live / history | live-score-api proxied via own backend `/football/livescore/*` and `/football/history/*` | inline in services |
| Legal / about | `/football/legals/*` and `/football/about` (public, country + language driven) | per-endpoint extraction in `getLegal*` |

Product types are env-overridable via `VITE_PRODUCT_TYPE_HTML/ANDROID/VIDEO`.

---

## DESIGN SPECIFICATIONS

### Brand `football1` — "Stadium Nights" (Dark Theme)

- **Vibe**: premium, immersive, like watching a match in a dark stadium
- **Primary**: `#1B5E20` (deep green — pitch green)
- **Secondary**: `#FF6F00` (amber/orange — energy, action)
- **Background**: `#0D1117` (near-black)
- **Surface**: `#161B22` (dark card surfaces)
- **Text primary**: `#E6EDF3` (light gray)
- **Text secondary**: `#8B949E` (muted gray)
- **Accent**: `#FFD600` (golden yellow — trophy/winner feel)
- **Typography**: bold, sporty — use `'Oswald', 'Arial Black', sans-serif` for headings, `'Inter', 'Roboto', sans-serif` for body
- **Cards**: subtle border glow on hover, dark glass-morphism feel
- **Hero**: full-width dark image with gradient overlay, big bold headline

### Brand `football2` — "Matchday Energy" (Vibrant Light Theme)

- **Vibe**: energetic, young, social-media-native, like a sports app
- **Primary**: `#00C853` (vivid green)
- **Secondary**: `#2979FF` (electric blue)
- **Background**: `#F5F5F5` (light gray)
- **Surface**: `#FFFFFF` (white cards)
- **Text primary**: `#1A1A2E` (near-black)
- **Text secondary**: `#5F6368` (medium gray)
- **Accent**: `#FF1744` (red — passion, action CTA)
- **Typography**: `'Poppins', 'Nunito', sans-serif` for headings, `'Inter', sans-serif` for body
- **Cards**: white with shadow, colorful category tags, rounded corners
- **Hero**: colorful gradient or bright photo, playful typography

### Shared Design Rules (both brands):

- Mobile-first responsive
- Cards must have hover states (scale, shadow, or glow depending on brand)
- Navigation sticky on scroll
- Smooth page transitions (Vue Router transitions)
- Loading skeletons for async content
- Empty states for filtered results with no matches
- All images must have alt text
- Minimum touch target 44px on mobile
- Use CSS custom properties (variables) for all brand colors — base defines the property names, brands override the values
- Grid layouts: CSS Grid, not flexbox hacks

---

## CSS VARIABLE SYSTEM

Base styles define CSS custom properties. Brand overrides reassign them.

```css
/* src/styles/base/_variables.css — defaults */
:root {
  --color-primary: #1b5e20;
  --color-secondary: #ff6f00;
  --color-bg: #0d1117;
  --color-surface: #161b22;
  --color-text: #e6edf3;
  --color-text-secondary: #8b949e;
  --color-accent: #ffd600;
  --font-heading: "Oswald", sans-serif;
  --font-body: "Inter", sans-serif;
  --radius-card: 12px;
  --radius-button: 8px;
  --shadow-card: 0 4px 6px rgba(0, 0, 0, 0.3);
  --shadow-card-hover: 0 8px 25px rgba(0, 0, 0, 0.5);
  --transition-default: all 0.2s ease;
  --header-height: 64px;
  --max-content-width: 1280px;
}
```

```css
/* src/brands/football2/styles/_overrides.css — brand 2 overrides */
:root {
  --color-primary: #00c853;
  --color-secondary: #2979ff;
  --color-bg: #f5f5f5;
  --color-surface: #ffffff;
  --color-text: #1a1a2e;
  --color-text-secondary: #5f6368;
  --color-accent: #ff1744;
  --font-heading: "Poppins", sans-serif;
  --font-body: "Inter", sans-serif;
  --radius-card: 16px;
  --radius-button: 24px;
  --shadow-card: 0 2px 8px rgba(0, 0, 0, 0.08);
  --shadow-card-hover: 0 8px 24px rgba(0, 0, 0, 0.12);
}
```

---

## COMPONENT NAMING & STRUCTURE

`components/` is organised by feature folder (`layout/`, `games/`, `videos/`, `home/`, `livescore/`, `history/`, `trivia/`, `news/`, `shared/`). New components go into the folder that matches their feature; reusable, brand-agnostic ones go into `shared/`. Folder list is illustrative — check the tree before assuming what exists.

### Component rules

- Every component uses `<script setup>` syntax.
- Props validated with `defineProps` and proper types/defaults.
- Emit events with `defineEmits`.
- Scoped styles using `<style scoped>` — reference CSS variables only.
- No hardcoded colors, fonts, or brand names in component styles.
- Composables under `src/composables/` for shared logic (`useAuth`, `useCatalog`, `useLiveScores`, `useCountryCopy`, `useVideoSubtitles`, `useLandingImages`, `useFilters`, …).

---

## ROUTING

Authoritative source: `src/router/index.js`. Snapshot as of 2026-06-08:

| Path | Name | Notes |
|---|---|---|
| `/` | Home | public |
| `/login` | Login | public, hides AppFooter (logo-only AppHeader) |
| `/signup` | Signup | public, internal phone form — **bypassed** when the active brand × country has an external landing in `src/config/landingUrls.js` |
| `/dologin/:token` | DoLogin | public, magic-link login (token = access code) |
| `/games`, `/games/:id`, `/games/:id/play` | Games / GameDetail / GamePlay | gated |
| `/videos`, `/videos/:id` | Videos / VideoDetail | gated |
| `/tournament`, `/tournament/team/:teamId` | Tournament / TournamentTeamSquad | gated; legacy `/world-cup*` paths redirect here |
| `/news` | News | gated |
| `/trivia` | Trivia | gated |
| `/history` | History | gated |
| `/live`, `/live/match/:id`, `/live/h2h/:a/:b`, `/live/standings/:cid`, `/live/competition/:cid`, `/live/team/:id` | Live + sub-views | gated |
| `/about`, `/contact`, `/faq`, `/terms`, `/privacy`, `/cookies`, `/unsubscribe` | LegalPageView | public, single shared view driven by `meta.legalKey` |

"Gated" = router guard redirects to `/login` if not authenticated.

---

## STORES (Pinia)

`src/stores/`:
- `brand` — active brand config, theme, country resolution
- `auth` — access code + portal session, localStorage persistence, login/signup/logout, hydration
- `games`, `videos`, `favorites` — catalogue from `/football/products` and `/football/favorites`
- `livescore` — live matches + match detail (events/commentary/stats/lineups), polling
- `teams`, `competition`, `reference` — livescore reference data (countries, federations, seasons)
- `history`, `trivia`, `news`, `rosters` (WC + club squads) — feature stores for their respective pages

Cross-cutting: `src/composables/useCatalog.js` calls `loadGames` + `loadVideos` + `loadLive` after authentication so the live-match badge in the header is populated before the user navigates to `/live`.

---

## IMPORTANT TECHNICAL NOTES

1. **No npm additions without asking** — use only libraries already in `package.json`. If something new is needed, raise it before installing.
2. **i18n** — all user-facing strings go through `vue-i18n`. Hardcoded copy in templates is a regression to fix.
3. **Accessibility** — semantic HTML, ARIA labels on interactive elements, keyboard navigable, WCAG AA contrast.
4. **Performance** — lazy-load route views (`() => import(...)` in router), lazy-load images with `loading="lazy"`, keep bundle size in mind.
5. **Brand isolation** — never hardcode brand-specific colors, fonts, or copy in shared components. Use CSS variables + brand config + i18n.
6. **Internal vs visible** — `worldcup` / `wc` prefixes are kept in internal identifiers (stores, i18n keys, JSON files, constants) but never appear in user-visible copy. See branding posture above.
