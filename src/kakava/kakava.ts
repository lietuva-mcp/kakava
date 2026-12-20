import { SITE } from '#config'
import { UnreadableError } from '#errors/unreadable-error'
import { type Fields, fields, optionalText } from '#site/fields'

/** Whose data an answer is, as its source line says. */
export const SOURCE = 'kakava.lt, public pages'

/** The API's own word for an answer it found. */
const OK = 'OK'

/** A date and time as the API writes them, in Lithuania's time: 2026-12-30T18:30:00.0000000. */
const DATE_TIME = /^(\d{4}-\d{2}-\d{2})(?:T(\d{2}:\d{2}))?/

/** An answer as an object the API says it found: any other resultStatus is not one these tools read. */
export function found(answer: unknown): Fields {
  const body = fields(answer)
  if (optionalText(body, 'resultStatus') !== OK) throw new UnreadableError()
  return body
}

/** An event's page on kakava.lt, where a person reads it and buys tickets. */
export function eventPage(slug: string, id: number): string {
  return `${SITE}/renginys/${encodeURIComponent(slug)}/${id}`
}

/** The API's date and time as YYYY-MM-DD HH:MM, or YYYY-MM-DD for a date alone. */
export function dateTime(value: string): string {
  const parts = DATE_TIME.exec(value)
  if (parts === null) throw new UnreadableError()
  return parts[2] === undefined ? (parts[1] ?? '') : `${parts[1]} ${parts[2]}`
}

/** The API's date, with or without a time, as YYYY-MM-DD. */
export function day(value: string): string {
  return dateTime(value).slice(0, 10)
}

/** A price the API gives in cents, as euros. */
export function euros(cents: number): string {
  return `${(cents / 100).toFixed(2)} €`
}
