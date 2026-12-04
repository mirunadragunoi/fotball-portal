import { getArenaApiBase } from '../config'
import { ArenaApiError } from './errors'

/**
 * Real transport: fetch against /football/arena/*.
 * Deliberately NOT footballApi.request — that one logs the user out on any
 * 401, while an Arena 401/4602 only means "refresh the arena token".
 */
export async function httpCall(method, path, { query, body, token } = {}) {
  const base = getArenaApiBase()
  const url = new URL(`${base}${path}`, window.location.origin)
  Object.entries(query || {}).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, String(v))
  })
  const headers = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`

  let res
  try {
    res = await fetch(url.toString(), {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch (e) {
    throw new ArenaApiError('network', { status: 0 })
  }
  const text = await res.text()
  let data = {}
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      data = { error: text }
    }
  }
  if (!res.ok) {
    throw new ArenaApiError(data?.error || `HTTP ${res.status}`, {
      status: res.status,
      code: data?.error_code ?? null,
      data,
    })
  }
  return data
}
