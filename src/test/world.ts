import type { ServerResponse } from 'node:http'
import { configFrom } from '#config'
import { serverFor } from '#serve'
import { type Answer, EVENTS, SEARCHES } from '#test/answers'
import { Client } from '#test/client'
import { FakeSite, json, redirect } from '#test/fake-site'

export const SEARCH_PATH = '/api/v2/event/show/searchbyfragmentsimple'

/** A promise and the function that settles it. */
type Latch = { done: Promise<void>; open: () => void }

function latch(): Latch {
  let open: () => void = () => undefined
  const done = new Promise<void>((resolve) => {
    open = resolve
  })
  return { done, open }
}

export type World = {
  client: Client
  site: FakeSite
  /** Another origin, which a redirect must never reach. */
  elsewhere: FakeSite
  /** The slow search reached the API, and the API saw it dropped. */
  slow: { asked: Promise<void>; dropped: Promise<void> }
}

const worlds: World[] = []

/** Closes every world a test made; each test file runs it after each test. */
export async function closeWorlds(): Promise<void> {
  for (const world of worlds.splice(0)) {
    await world.client.close()
    await world.site.close()
    await world.elsewhere.close()
  }
}

function send(response: ServerResponse, answer: Answer | undefined): void {
  if (answer === undefined) json(response, { resultStatus: 'NOT FOUND' }, 404)
  else json(response, answer.body, answer.status)
}

/** The fragments that test the reader itself, by what the fake API answers to each. */
const READER: Record<string, (response: ServerResponse, elsewhere: string) => void> = {
  challenge: (response) => {
    response.writeHead(403, { 'content-type': 'text/html', 'cf-mitigated': 'challenge' })
    response.end('<!doctype html><title>Just a moment...</title>')
  },
  moved: (response) => redirect(response, `${SEARCH_PATH}?fragment=cirk`),
  away: (response, elsewhere) => redirect(response, `${elsewhere}${SEARCH_PATH}?fragment=cirk`),
  loop: (response) => redirect(response, `${SEARCH_PATH}?fragment=loop`),
}

/** Answers a search by its fragment. */
function search(response: ServerResponse, url: URL, elsewhere: string): void {
  const fragment = url.searchParams.get('fragment') ?? ''
  const special = READER[fragment]
  if (special === undefined) send(response, SEARCHES[fragment])
  else special(response, elsewhere)
}

/** The server under test, initialized, over a fake of Kakava's API; env is the whole environment it starts with. */
export async function world(env: Record<string, string> = {}): Promise<World> {
  const elsewhere = await FakeSite.start((_request, response) =>
    json(response, SEARCHES.cirk?.body),
  )
  const asked = latch()
  const dropped = latch()
  const site = await FakeSite.start((_request, response, url) => {
    if (url.searchParams.get('fragment') === 'slow') {
      // Never answered: the request stays open until the server drops it.
      response.on('close', dropped.open)
      return asked.open()
    }
    if (url.pathname === SEARCH_PATH) return search(response, url, elsewhere.origin)
    if (url.pathname === '/api/v1/event/show') {
      return send(response, EVENTS[url.searchParams.get('eventShortId') ?? '']?.shows)
    }
    const event = /^\/api\/v1\/event\/(\d+)$/.exec(url.pathname)
    send(response, event === null ? undefined : EVENTS[event[1] ?? '']?.event)
  })
  const client = new Client(serverFor({ ...configFrom(env), api: new URL(site.origin) }))
  await client.request('initialize', { protocolVersion: '2025-06-18', capabilities: {} })
  const made = { client, site, elsewhere, slow: { asked: asked.done, dropped: dropped.done } }
  worlds.push(made)
  return made
}
