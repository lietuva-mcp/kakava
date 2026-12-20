import { ConfigError } from '#errors/config-error'
import { VERSION } from '#version'

/** The API kakava.lt's own pages read their events from. */
export const API = 'https://api.kakava.lt'

/** The site a person opens: every link an answer gives is to it. */
export const SITE = 'https://kakava.lt'

const HOME = 'https://github.com/lietuva-mcp/kakava'

/** A name such as example.com: nothing that could close the comment and forge the rest of the header. */
const OPERATOR = /^[A-Za-z0-9][A-Za-z0-9.-]{0,99}$/

export type Config = {
  /** Where the API answers: API, or a test's in its place. */
  api: URL
  /** Who is asking, sent with every request rather than passing for a browser. */
  userAgent: string
}

/**
 * The config this process's environment describes. LIETUVA_MCP_OPERATOR is for whoever hosts the server for others:
 * their name goes into the user agent, so Kakava, seeing many people's requests from one address, knows whose they are.
 */
export function configFrom(env: Record<string, string | undefined>): Config {
  return { api: new URL(API), userAgent: userAgent(env.LIETUVA_MCP_OPERATOR) }
}

function userAgent(operator: string | undefined): string {
  if (operator === undefined) return `lietuva-mcp-kakava/${VERSION} (+${HOME})`
  if (!OPERATOR.test(operator)) {
    throw new ConfigError(
      'LIETUVA_MCP_OPERATOR must be a name such as example.com: letters, digits, dots and hyphens, at most 100.',
    )
  }
  return `lietuva-mcp-kakava/${VERSION} (+${HOME}; operated by ${operator})`
}
