/**
 * Arena REST client — one function per route of docs/arena/API_SPEC.md.
 * The transport (real fetch or in-memory mock) is chosen by VITE_ARENA_API;
 * everything above this file runs the same code in both modes.
 */
import { IS_MOCK } from '../config'
import { httpCall } from './httpTransport'

let transport = httpCall
if (IS_MOCK) {
  // Lazy so the mock is a separate chunk when VITE_ARENA_API=real.
  let mockPromise = null
  transport = async (...args) => {
    mockPromise ||= import('./mockArenaApi.js')
    const { mockCall } = await mockPromise
    return mockCall(...args)
  }
}

const P = '/football/arena'

/** The access code travels ONLY here, in the body. Never log it. */
export const createSession = ({ accessCode, portalName, lang }) =>
  transport('POST', `${P}/session`, { body: { access_code: accessCode, portal_name: portalName, lang } })

export const getMe = (token) => transport('GET', `${P}/me`, { token })
export const checkUsername = (token, username) => transport('GET', `${P}/username/check`, { token, query: { username } })
export const setUsername = (token, username) => transport('POST', `${P}/username`, { token, body: { username } })
export const reportPlayer = (token, { playerId, reason, context }) =>
  transport('POST', `${P}/report`, { token, body: { player_id: playerId, reason, context } })
export const deleteMe = (token) => transport('DELETE', `${P}/me`, { token })

export const startQuizRun = (token) => transport('POST', `${P}/quiz/runs`, { token })
export const answerQuiz = (token, runId, { questionId, choice, clientElapsedMs }) =>
  transport('POST', `${P}/quiz/runs/${encodeURIComponent(runId)}/answer`, {
    token, body: { question_id: questionId, choice, client_elapsed_ms: clientElapsedMs },
  })
export const finishQuiz = (token, runId) =>
  transport('POST', `${P}/quiz/runs/${encodeURIComponent(runId)}/finish`, { token })

/** Public: token optional (anonymous → masked response). */
export const getLeaderboard = (token, game, { period = 'week', portalName, limit = 20 } = {}) =>
  transport('GET', `${P}/leaderboards/${game}`, { token, query: { period, portal_name: portalName, limit } })
export const getHome = (token, { portalName } = {}) =>
  transport('GET', `${P}/home`, { token, query: { portal_name: portalName } })
export const getGames = () => transport('GET', `${P}/games`, {})

let gamesPromise = null
/** GET /games once per page load (public, cache-friendly). Never rejects: [] on failure. */
export function getGamesCached() {
  gamesPromise ||= getGames().then((g) => (Array.isArray(g) ? g : [])).catch(() => {
    gamesPromise = null
    return []
  })
  return gamesPromise
}
