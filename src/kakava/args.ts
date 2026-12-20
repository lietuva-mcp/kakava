import { ArgumentError } from '#errors/argument-error'

export const MIN_QUERY = 3
export const MAX_QUERY = 100
export const DEFAULT_LIMIT = 10
export const MAX_LIMIT = 20

/** The largest id the API's numbers hold. */
const MAX_ID = 2 ** 31 - 1

/** An event's page on kakava.lt, in Lithuanian or English, with or without a show after its id. */
const EVENT_PATH = /^\/(?:en\/)?(?:renginys|event)\/[^/]+\/(\d+)(?:\/\d+)?\/?$/

const HOSTS = new Set(['kakava.lt', 'www.kakava.lt'])

export type Search = { query: string; limit: number }

/** A search's arguments, checked against what the tool lists: a client does not hold a call to the schema. */
export function searchFrom(args: Record<string, unknown>): Search {
  const query = typeof args.query === 'string' ? args.query.trim() : ''
  const limit = args.limit ?? DEFAULT_LIMIT
  const length = [...query].length
  if (length < MIN_QUERY || length > MAX_QUERY) {
    throw new ArgumentError(`query must be text of ${MIN_QUERY} to ${MAX_QUERY} characters`)
  }
  if (typeof limit !== 'number' || !Number.isInteger(limit) || limit < 1 || limit > MAX_LIMIT) {
    throw new ArgumentError(`limit must be a whole number from 1 to ${MAX_LIMIT}`)
  }
  return { query, limit }
}

/** The event asked for: its id as a number or as text, or its page's link on kakava.lt. */
export function eventFrom(args: Record<string, unknown>): number {
  const id = idOf(args.event)
  if (id === null || !Number.isInteger(id) || id < 1 || id > MAX_ID) {
    throw new ArgumentError(
      'event must be an event id, such as 11395, or its kakava.lt link, such as ' +
        'https://kakava.lt/renginys/ziemos-pasaka-cirke/11395',
    )
  }
  return id
}

function idOf(event: unknown): number | null {
  if (typeof event === 'number') return event
  if (typeof event !== 'string') return null
  const given = event.trim()
  if (/^\d{1,10}$/.test(given)) return Number(given)
  const id = EVENT_PATH.exec(pageOf(given)?.pathname ?? '')?.[1]
  return id === undefined ? null : Number(id)
}

/** given as a kakava.lt address, or null for anything else. */
function pageOf(given: string): URL | null {
  try {
    const url = new URL(given)
    return (url.protocol === 'https:' || url.protocol === 'http:') && HOSTS.has(url.hostname)
      ? url
      : null
  } catch {
    return null
  }
}
