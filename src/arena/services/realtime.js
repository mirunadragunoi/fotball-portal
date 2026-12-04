/**
 * Opens the Arena real-time socket: a browser WebSocket in real mode, the
 * in-memory MockArenaSocket in mock mode. The caller treats both the same.
 * URL: `rt_url` from GET /football/arena/games when present, else VITE_ARENA_RT_URL.
 */
import { IS_MOCK, getArenaRealtimeUrl } from '../config'
import { getGamesCached } from './arenaApi'

async function resolveUrl() {
  const games = await getGamesCached()
  const sk = games.find((g) => g.slug === 'spotkick')
  return (sk && sk.rt_url) || getArenaRealtimeUrl()
}

export async function openArenaSocket() {
  const url = await resolveUrl()
  if (IS_MOCK) {
    const { MockArenaSocket } = await import('./mockRealtime.js')
    return new MockArenaSocket(url)
  }
  return new WebSocket(url)
}
