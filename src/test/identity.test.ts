import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { afterEach, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { configFrom } from '#config'
import { ConfigError } from '#errors/config-error'
import { closeWorlds, world } from '#test/world'

afterEach(closeWorlds)

const MALFORMED = ['', 'a b', '-example.com', 'x) Mozilla/5.0 (', 'x'.repeat(101)]

test('the site is told who is asking, never as a browser', async () => {
  const { client, site } = await world()
  await client.call('kakava_search', { query: 'nothing' })
  assert.match(
    site.agents[0] ?? '',
    /^lietuva-mcp-kakava\/\d+\.\d+\.\d+ \(\+https:\/\/github\.com\/lietuva-mcp\/kakava\)$/,
  )
})

test('the site is told who runs the server when someone hosts it', async () => {
  const { client, site } = await world({ LIETUVA_MCP_OPERATOR: 'example.org' })
  await client.call('kakava_search', { query: 'nothing' })
  assert.match(
    site.agents[0] ?? '',
    /^lietuva-mcp-kakava\/\d+\.\d+\.\d+ \(\+https:\/\/github\.com\/lietuva-mcp\/kakava; operated by example\.org\)$/,
  )
})

test('an operator name that could forge the user agent is refused', () => {
  for (const operator of MALFORMED) {
    assert.throws(() => configFrom({ LIETUVA_MCP_OPERATOR: operator }), ConfigError, operator)
  }
})

test('a malformed operator stops the server at start, saying why', () => {
  const started = spawnSync(
    process.execPath,
    [fileURLToPath(new URL('../main.ts', import.meta.url))],
    {
      env: { ...process.env, LIETUVA_MCP_OPERATOR: 'a b' },
      input: '{"jsonrpc":"2.0","id":1,"method":"ping"}\n',
      encoding: 'utf8',
      timeout: 10_000,
    },
  )
  assert.equal(started.status, 1)
  assert.equal(started.stdout, '')
  assert.match(
    started.stderr,
    /^kakava-mcp: LIETUVA_MCP_OPERATOR must be a name such as example\.com/,
  )
})

test('every request asks for Lithuanian, which the API needs, as kakava.lt itself does', async () => {
  const { client, site } = await world()
  await client.call('kakava_search', { query: 'cirk' })
  await client.call('kakava_event', { event: 11395 })
  assert.deepEqual(site.languages, ['lt', 'lt', 'lt'])
})
