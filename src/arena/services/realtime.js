/**
 * Opens the Arena real-time socket: a browser WebSocket in real mode, the
 * in-memory MockArenaSocket in mock mode. The caller treats both the same.
 */
import { IS_MOCK, getArenaRealtimeUrl } from '../config'

export async function openArenaSocket() {
  const url = getArenaRealtimeUrl()
  if (IS_MOCK) {
    const { MockArenaSocket } = await import('./mockRealtime.js')
    return new MockArenaSocket(url)
  }
  return new WebSocket(url)
}
