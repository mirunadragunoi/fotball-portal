/** Error thrown by every Arena REST call (real and mock alike). */
export class ArenaApiError extends Error {
  constructor(message, { status = 0, code = null, data = null } = {}) {
    super(message)
    this.name = 'ArenaApiError'
    this.status = status
    this.code = code
    this.data = data
  }
}

export const ARENA_ERR = {
  BAD_PARAM: 4600,
  BAD_ACCESS_CODE: 4601,
  BAD_TOKEN: 4602,
  BANNED: 4603,
  NOT_FOUND: 4604,
  NAME_FORMAT: 4610,
  NAME_OFFENSIVE: 4611,
  NAME_RESERVED: 4612,
  NAME_TAKEN: 4613,
  NAME_RENAME_TOO_SOON: 4614,
  NAME_REQUIRED: 4620,
  RUN_NOT_OPEN: 4621,
  ANSWER_REJECTED: 4622,
  REPORT_REJECTED: 4630,
  RATE_LIMITED: 4690,
  INTERNAL: 4699,
}

/** i18n key (under arena.errors) for an error code; generic fallback. */
export function errorKey(err) {
  const code = err?.code
  const map = {
    4601: 'session',
    4603: 'banned',
    4610: 'nameFormat',
    4611: 'nameOffensive',
    4612: 'nameReserved',
    4613: 'nameTaken',
    4614: 'nameTooSoon',
    4620: 'nameRequired',
    4621: 'runClosed',
    4630: 'reportRejected',
    4690: 'rateLimited',
  }
  if (map[code]) return map[code]
  if (err && err.status === 0) return 'network'
  return 'generic'
}
