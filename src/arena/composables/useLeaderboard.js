import { ref, watch, onScopeDispose } from 'vue'
import { getArenaPortalId } from '../config'
import { useAuthStore } from '@/stores/auth'
import { useArenaSessionStore } from '../stores/arenaSession'
import { getLeaderboard } from '../services/arenaApi'

/** Loads one leaderboard; masked automatically when the visitor is anonymous. */
export function useLeaderboard(game, { period = 'week', limit = 20 } = {}) {
  const session = useArenaSessionStore()
  const auth = useAuthStore()
  const currentPeriod = ref(period)
  const board = ref(null)
  const loading = ref(false)
  const error = ref(null)
  let seq = 0

  async function load() {
    const my = ++seq
    loading.value = true
    error.value = null
    try {
      const data = await session.callPublic((t) =>
        getLeaderboard(t, game, { period: currentPeriod.value, portalId: getArenaPortalId(), limit }))
      if (my === seq) board.value = data
    } catch (e) {
      if (my === seq) error.value = e
    } finally {
      if (my === seq) loading.value = false
    }
  }

  const stop = watch([currentPeriod, () => auth.isAuthenticated], load)
  onScopeDispose(stop)

  return { board, loading, error, period: currentPeriod, load }
}
