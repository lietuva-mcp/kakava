import { ChallengedError } from '#errors/challenged-error'
import { NotFoundError } from '#errors/not-found-error'
import { RedirectedError } from '#errors/redirected-error'
import { RefusedError } from '#errors/refused-error'
import { TooLargeError } from '#errors/too-large-error'
import { TooManyRedirectsError } from '#errors/too-many-redirects-error'
import type { ToolError } from '#errors/tool-error'
import { UnreachableError } from '#errors/unreachable-error'
import { UnreadableError } from '#errors/unreadable-error'
import { messageOf } from '#mcp/server'
import { PACE_MS, Pacer } from '#site/pacer'

/** Well past any answer a tool needs, so one cannot fill this process's memory. */
const BODY_LIMIT = 12 * 1024 * 1024
const MAX_REDIRECTS = 3
const TIMEOUT_MS = 20_000

/**
 * Reads Kakava's API as its own pages do for an anonymous visitor, paced: no cookie, no session and no login, a
 * redirect followed only within the origin asked, in its own turn, and nothing ever retried.
 */
export class Reader {
  private readonly pacer = new Pacer(PACE_MS)
  private readonly userAgent: string

  constructor(userAgent: string) {
    this.userAgent = userAgent
  }

  /** The JSON the API answers target with; anything but JSON is unreadable. */
  async json(target: URL, signal: AbortSignal): Promise<unknown> {
    let at = target
    for (let redirects = 0; ; redirects++) {
      await this.pacer.wait(signal)
      const response = await this.fetch(at, signal)
      if (response.status >= 300 && response.status < 400) {
        await response.body?.cancel()
        const next = redirected(response.headers.get('location'), at)
        if (next === null || next.origin !== target.origin) throw new RedirectedError()
        if (redirects === MAX_REDIRECTS) throw new TooManyRedirectsError(MAX_REDIRECTS)
        at = next
        continue
      }
      if (response.status !== 200) {
        await response.body?.cancel()
        throw refusal(response)
      }
      return parsed(await limited(response))
    }
  }

  private async fetch(at: URL, signal: AbortSignal): Promise<Response> {
    try {
      return await fetch(at, {
        // The API answers 400 to a request without a language; Lithuanian is what kakava.lt itself asks for.
        headers: {
          'user-agent': this.userAgent,
          accept: 'application/json',
          'accept-language': 'lt',
        },
        redirect: 'manual',
        signal: AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)]),
      })
    } catch (error) {
      if (signal.aborted) throw error
      const cause = error instanceof Error && error.cause instanceof Error ? error.cause : error
      throw new UnreachableError(messageOf(cause))
    }
  }
}

function redirected(location: string | null, from: URL): URL | null {
  if (location === null) return null
  try {
    return new URL(location, from)
  } catch {
    return null
  }
}

/** Why the API did not answer: a bot check, nothing at the address, or a plain refusal. */
function refusal(response: Response): ToolError {
  if (response.headers.get('cf-mitigated') === 'challenge')
    return new ChallengedError(response.status)
  if (response.status === 404) return new NotFoundError()
  return new RefusedError(response.status)
}

function parsed(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    throw new UnreadableError()
  }
}

async function limited(response: Response): Promise<string> {
  const chunks: Uint8Array[] = []
  let size = 0
  if (response.body === null) return ''
  for await (const chunk of response.body) {
    size += chunk.byteLength
    // Leaving the loop cancels the stream; a cancel() of our own here throws, the stream being locked to the loop.
    if (size > BODY_LIMIT) throw new TooLargeError(BODY_LIMIT)
    chunks.push(chunk)
  }
  return Buffer.concat(chunks).toString('utf8')
}
