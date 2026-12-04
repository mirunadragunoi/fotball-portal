/**
 * Arena session (Pinia setup store).
 *
 * - Exchanges the portal access code ONCE for an arena token via
 *   POST /football/arena/session (code in the body, never in a URL or log).
 * - Keeps the token IN MEMORY only — never localStorage, never a URL.
 * - Refreshes silently on 401/4602 (one retry per call).
 * - Never logs the user out of the portal: an Arena failure is Arena's own state.
 */
import { defineStore } from 'pinia'
import { ref, computed, watch } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { getPortalName } from '@/config/api'
import { i18n } from '@/i18n'
import { toApiLang } from '../config'
import * as api from '../services/arenaApi'
import { ArenaApiError, ARENA_ERR } from '../services/errors'

const REFRESH_MARGIN_MS = 60_000

export const useArenaSessionStore = defineStore('arenaSession', () => {
  const auth = useAuthStore()

  const token = ref(null) // memory only
  const expiresAt = ref(0)
  const player = ref(null)
  const needsUsername = ref(false)
  const status = ref('idle') // idle | loading | ready | error
  const errorCode = ref(null) // 4601 expired access, 4603 banned, …

  let inflight = null

  const isLoggedIn = computed(() => auth.isAuthenticated)
  const isReady = computed(() => status.value === 'ready' && Boolean(token.value))
  const username = computed(() => player.value?.username || null)

  function reset() {
    token.value = null
    expiresAt.value = 0
    player.value = null
    needsUsername.value = false
    status.value = 'idle'
    errorCode.value = null
    inflight = null
  }

  // Portal logout or a different access code → drop the arena session.
  watch(() => auth.accessCode, reset)

  function tokenValid() {
    return Boolean(token.value) && expiresAt.value - REFRESH_MARGIN_MS > Date.now()
  }

  async function exchange() {
    auth.hydrate()
    if (!auth.isAuthenticated) throw new ArenaApiError('not logged in', { status: 401, code: ARENA_ERR.BAD_ACCESS_CODE })
    status.value = 'loading'
    try {
      const data = await api.createSession({
        accessCode: auth.accessCode,
        portalName: getPortalName(),
        lang: toApiLang(i18n.global.locale.value),
      })
      token.value = data.token
      expiresAt.value = data.expires_at ? Date.parse(data.expires_at) : Date.now() + (data.expires_in || 1800) * 1000
      player.value = data.player || null
      needsUsername.value = Boolean(data.needs_username)
      status.value = 'ready'
      errorCode.value = null
      return token.value
    } catch (e) {
      token.value = null
      status.value = 'error'
      errorCode.value = e?.code ?? null
      throw e
    }
  }

  /** Returns a valid token, exchanging the access code if needed (deduped). */
  async function ensure() {
    if (tokenValid()) return token.value
    if (!inflight) inflight = exchange().finally(() => { inflight = null })
    return inflight
  }

  function isTokenError(e) {
    return e instanceof ArenaApiError && (e.code === ARENA_ERR.BAD_TOKEN || (e.status === 401 && e.code !== ARENA_ERR.BAD_ACCESS_CODE))
  }

  /** Runs fn(token) with a valid token; on 401/4602 refreshes once and retries. */
  async function call(fn) {
    const t = await ensure()
    try {
      return await fn(t)
    } catch (e) {
      if (!isTokenError(e)) {
        if (e?.code === ARENA_ERR.BANNED) errorCode.value = ARENA_ERR.BANNED
        throw e
      }
      token.value = null
      const t2 = await ensure()
      return fn(t2)
    }
  }

  /**
   * Public routes: logged-in users call with their token (unmasked);
   * anonymous visitors (or a failed exchange) get the masked response.
   */
  async function callPublic(fn) {
    if (auth.isAuthenticated) {
      try {
        return await call(fn)
      } catch (e) {
        if (!(e instanceof ArenaApiError) || e.status === 0 || e.status >= 500) throw e
      }
    }
    return fn(null)
  }

  async function chooseUsername(name) {
    const data = await call((t) => api.setUsername(t, name))
    player.value = { ...(player.value || {}), ...(data.player || {}) }
    needsUsername.value = !player.value.username
    return data.player
  }

  /** Forget the token (e.g. the realtime service closed with 4401); next ensure() refreshes. */
  function invalidate() {
    token.value = null
    expiresAt.value = 0
  }

  async function deleteProfile() {
    await call((t) => api.deleteMe(t))
    reset()
  }

  return {
    player, needsUsername, status, errorCode, isLoggedIn, isReady, username,
    ensure, invalidate, call, callPublic, chooseUsername, deleteProfile, reset,
  }
})
