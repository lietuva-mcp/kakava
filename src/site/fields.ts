import { UnreadableError } from '#errors/unreadable-error'
import { isRecord } from '#mcp/server'

/** A JSON object the API answered, read field by field: a field every entry has is required, missing it is an error. */
export type Fields = Record<string, unknown>

/** value as an object; anything else is unreadable. */
export function fields(value: unknown): Fields {
  if (!isRecord(value)) throw new UnreadableError()
  return value
}

/** A required text field, trimmed; missing or blank, the answer is unreadable. */
export function text(from: Fields, key: string): string {
  const value = optionalText(from, key)
  if (value === '') throw new UnreadableError()
  return value
}

/** A text field the API may leave out, trimmed: '' for absent, null or blank. */
export function optionalText(from: Fields, key: string): string {
  const value = from[key]
  if (value === undefined || value === null) return ''
  if (typeof value !== 'string') throw new UnreadableError()
  return value.trim()
}

/** A required whole number. */
export function whole(from: Fields, key: string): number {
  const value = optionalWhole(from, key)
  if (value === null) throw new UnreadableError()
  return value
}

/** A whole number the API may leave out: null for absent or null. */
export function optionalWhole(from: Fields, key: string): number | null {
  const value = from[key]
  if (value === undefined || value === null) return null
  if (typeof value !== 'number' || !Number.isInteger(value)) throw new UnreadableError()
  return value
}

/** A required true or false. */
export function flag(from: Fields, key: string): boolean {
  const value = from[key]
  if (typeof value !== 'boolean') throw new UnreadableError()
  return value
}

/** A required list of objects. */
export function list(from: Fields, key: string): Fields[] {
  const value = from[key]
  if (!Array.isArray(value)) throw new UnreadableError()
  return value.map(fields)
}

/** A list of objects the API may leave out: [] for absent or null. */
export function optionalList(from: Fields, key: string): Fields[] {
  return from[key] === undefined || from[key] === null ? [] : list(from, key)
}

/** An object the API may leave out: null for absent or null. */
export function optionalFields(from: Fields, key: string): Fields | null {
  const value = from[key]
  return value === undefined || value === null ? null : fields(value)
}
