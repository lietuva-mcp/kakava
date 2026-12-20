import { readFileSync } from 'node:fs'

/** Answers saved from Kakava's API (organisers' e-mails, phones and people's names replaced), kept outside src/. */
export function fixture(name: string): Record<string, unknown> {
  return JSON.parse(readFileSync(new URL(`../../fixtures/${name}.json`, import.meta.url), 'utf8'))
}

/** A copy of value, as JSON round-trips it, for a test to change without changing the fixture. */
export function copy<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}
