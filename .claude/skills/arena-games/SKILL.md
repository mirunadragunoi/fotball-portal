---
name: arena-games
description: Rules for building and changing Arena (interactive, online, ranked football games) on the football portals - auth and token handling, server authority, live play over WebSocket with CPU fallback, honest opponent labelling, leaderboard masking for anonymous visitors, points/Elo, i18n, art direction. Use before touching src/arena/ or anything that calls /football/arena/*.
---

# Arena games (Phase 1a, behind `VITE_ARENA_ENABLED`)

Contract: `RVDPlatform/docs/arena/API_SPEC.md` (REST + WebSocket). Implement against it exactly; the mock
(`src/arena/services/mockArenaApi.js`, `mockRealtime.js`) mirrors it and must be updated in the same change.

1. **Feature flag.** Everything Arena is behind `VITE_ARENA_ENABLED === 'true'` (default off). Shared files test the
   flag **inline** (`import.meta.env.VITE_ARENA_ENABLED === 'true'`) so Vite drops the Arena imports when it is off.
   Never import from `src/arena/` statically in a shared file. After a change, build with the flag off and
   `grep -ri arena dist/` must find nothing.
2. **Never trust the client.** The server decides correctness, scores, outcomes, points, ranks and the clock.
   The client sends choices and, at most, a timing hint (clamped server-side). No score is ever computed in the UI.
3. **Identity.** Arena identifies the portal by **id** (80 Nationfoot, 81 Goalplaza) via `getArenaPortalId()` in
   `src/arena/config.js` (brand key → id, the only place), never by `VITE_PORTAL_NAME`. A game only knows `player_id`, `username`, `portal`, `country`, `lang` - from the arena token
   exchange. Never the access code, phone, subscription or IP. The access code goes **only** in the body of
   `POST /football/arena/session`, once per session; never in a URL, never in a log. The arena token lives in
   memory (Pinia `arenaSession`), never in `localStorage` or a URL. On `401/4602` refresh silently once.
   An Arena failure never logs the user out of the portal (do not use `footballApi.request` for Arena).
4. **Live play.** Spot-Kick runs over WebSocket: `auth` is always the first message (token never in the WS URL),
   `ping` every 5 s, matchmaking waits **5 s** for a human of the same portal, then the opponent is the **CPU**.
   On a drop during a match: reconnect with backoff, `auth`, then `resume {match_id}`. The leaver has **10 s**;
   after that the CPU takes over and **the leaver loses** (`reason: "forfeit"`). Close `4401` = refresh the
   token and reconnect once; `4409` = show the username prompt. The rt URL comes from `GET /games` (`rt_url`),
   else `VITE_ARENA_RT_URL`.
5. **Honest opponents.** A bot always carries the **CPU** chip, wherever the opponent appears (versus card, score
   bug, result, leaderboard seed rows). "Online opponent" only when the server says the opponent is a connected
   human (`opponent.is_cpu === false`). **No ghosts / recorded games.**
6. **Ratings and points.** Elo moves only in human-vs-human live matches; CPU matches never change it. Weekly
   Arena points with daily caps (quiz 5, CPU matches 6) are computed by the server. Points and Elo only: **no
   prizes, stakes, odds, purchases or advantages**, and no predictions game.
7. **Leaderboards.** Logged-in users see them normally. Anonymous visitors get **server-masked** rows
   (`masked: true`, `username`/`score` null): render neutral placeholder bars under a CSS blur plus a sign-in
   CTA. Never invent names or numbers for placeholders. Seed rows (`is_seed: true`) always show the CPU marker.
   This is a deliberate exception to the 2026-11-30 compliance rule, valid only while the flag is on (CLAUDE.md).
8. **Usernames.** One profile per portal. If `needs_username`, the player picks a name before any game
   (live availability check; codes 4610-4614 mapped to messages; one rename per 30 days, show
   `rename_available_at`). Report is offered only for other real players (never seeds, never yourself).
9. **Content.** Real competitions data is allowed **with attribution** (quiz: "J. Fjelstul, The Fjelstul World
   Cup Database, CC BY-SA 4.0", shown wherever quiz questions appear). Never logos, crests, kits, photos or
   stadiums. No "World Cup"/"FIFA" in UI copy except inside that attribution line.
10. **Rendering.** Vue + SVG/CSS only. **No new npm dependencies** (no PixiJS). Server time is authoritative:
   convert ISO deadlines with the clock offset from `hello`/`pong`.
11. **UI.** Shared pieces in `src/arena/components/` (ArenaLeaderboard, PeriodTabs, CpuChip, UsernamePicker,
   PlayGate, ReportDialog, ArenaDialog, ArenaGameCard). Body text >= 16 px in games, tap targets >= 64 px for
   answers and goal zones, contrast >= 4.5:1, visible focus, `prefers-reduced-motion` respected, mobile-first
   (360 / 768 / 1280).
12. **Art.** "Floodlit broadcast": play surfaces sit on a night plate derived from the brand variables
   (`--arena-night`, tokens in `src/arena/styles/arena-tokens.css`) and are lit by the brand accent
   (`--arena-light`). Broadcast score bug, slanted tabs, short motion (reveal <= ~900 ms). Both brands must look
   right (football1 dark, football2 light). CSS variables only, no hardcoded brand colours in components.
13. **i18n.** All strings in `src/arena/i18n/{en,pl,cz,ro,sk}.json` (merged at install). Portal `cz` = API `cs`
   (`toApiLang`). Do **not** add Arena keys to fr - vue-i18n falls back to en. RO uses comma-below ș ț.
   Keep the five files key-identical.
14. **Backend side** (RVDPlatform): routes before `if __name__`; every write with `RETURNING`; no
   `SqlFetcher use_cache`; `event=` log lines for every rejection.
