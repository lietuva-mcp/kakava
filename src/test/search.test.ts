import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { tableRows, withoutDate } from '#test/markdown'
import { closeWorlds, SEARCH_PATH, world } from '#test/world'

afterEach(closeWorlds)

const SOURCE = '_Source: kakava.lt, public pages, read DATE._'
const HEADER = '| Event | ID | Date | Venue | City | Organiser | Link |'
const RULE = '| --- | --- | --- | --- | --- | --- | --- |'
const CIRCUS = 'https://kakava.lt/renginys/ziemos-pasaka-cirke/11395'

test("a search answers Kakava's shows in its order: event, id, date, venue, city, organiser, link", async () => {
  const { client, site } = await world()
  const answer = await client.call('kakava_search', { query: '  cirk ' })
  assert.equal(answer.isError, false, answer.text)
  assert.equal(
    withoutDate(answer.text),
    [
      '## Kakava: "cirk", 2 shows',
      '',
      HEADER,
      RULE,
      `| Žiemos pasaka cirke | 11395 | 2026-12-30 18:30 | Kamerinis cirkas - muziejus | Kaunas | Baltijos cirkas, VŠĮ | [open](${CIRCUS}) |`,
      `| Žiemos pasaka cirke | 11395 | 2027-01-09 16:00 | Kamerinis cirkas - muziejus | Kaunas | Baltijos cirkas, VŠĮ | [open](${CIRCUS}) |`,
      '',
      SOURCE,
    ].join('\n'),
  )
  const asked = site.seen[0]
  assert.equal(asked?.pathname, SEARCH_PATH)
  assert.deepEqual(Object.fromEntries(asked?.searchParams ?? []), {
    fragment: 'cirk',
    take: '10',
    skip: '0',
    boxOffice: 'false',
  })
})

test('a show whose date Kakava hides has none, and a gift voucher is left out', async () => {
  const { client } = await world()
  const answer = await client.call('kakava_search', { query: 'mixed' })
  assert.equal(answer.isError, false, answer.text)
  assert.equal(
    withoutDate(answer.text),
    [
      '## Kakava: "mixed", 2 shows',
      '',
      HEADER,
      RULE,
      '| „Lumina“ parkas: Kino magija \\| DOVANŲ KUPONAS | 13138 | — | Vilniaus universiteto botanikos sodas | Vilnius | Expo Vox, UAB | [open](https://kakava.lt/renginys/lumina-parkas-kino-magija-dovanu-kuponas/13138) |',
      '| Stebuklų parkas: švytinčių dinozaurų festivalis | 13463 | 2026-12-12 15:00 | Dinozaurų parkas Dino.lt Radailiai | Klaipėda | Ona Pavyzdienė, Asmuo | [open](https://kakava.lt/renginys/stebuklu-parkas-svytinciu-dinozauru-festivalis/13463) |',
      '',
      SOURCE,
    ].join('\n'),
  )
})

test('limit is how many shows Kakava is asked for', async () => {
  const { client, site } = await world()
  const answer = await client.call('kakava_search', { query: 'cirk', limit: 20 })
  assert.equal(answer.isError, false, answer.text)
  assert.equal(site.seen[0]?.searchParams.get('take'), '20')
})

test('bad arguments are refused before Kakava is asked', async () => {
  const { client, site } = await world()
  for (const args of [
    {},
    { query: '  ' },
    { query: 'ab' },
    { query: 5 },
    { query: 'a'.repeat(101) },
    { query: 'cirk', limit: 0 },
    { query: 'cirk', limit: 21 },
    { query: 'cirk', limit: 2.5 },
    { query: 'cirk', limit: '2' },
  ]) {
    const answer = await client.call('kakava_search', args)
    assert.equal(answer.isError, true, `${JSON.stringify(args)} answered ${answer.text}`)
  }
  assert.equal(site.seen.length, 0)
})

test('nothing found is one sentence saying what was searched, not an error', async () => {
  const { client } = await world()
  const answer = await client.call('kakava_search', { query: 'nothing' })
  assert.equal(answer.isError, false, answer.text)
  assert.equal(withoutDate(answer.text), `No events on kakava.lt for "nothing".\n\n${SOURCE}`)
})

test('an answer is Markdown, never JSON', async () => {
  const { client } = await world()
  for (const query of ['cirk', 'nothing']) {
    const answer = await client.call('kakava_search', { query })
    assert.throws(() => JSON.parse(answer.text), SyntaxError, query)
  }
})

test('an answer that is not search results is an error, not an empty list', async () => {
  const { client } = await world()
  for (const query of ['changed', 'failed', 'untitled', 'undated', 'unnumbered', 'html']) {
    const answer = await client.call('kakava_search', { query })
    assert.equal(answer.isError, true, `${query} answered ${answer.text}`)
    assert.match(answer.text, /cannot read; Kakava may have changed its API/, query)
  }
})

test('a phone number or e-mail address in a title is removed, and the other numbers kept', async () => {
  const { client } = await world()
  const answer = await client.call('kakava_search', { query: 'contacts' })
  assert.equal(answer.isError, false, answer.text)
  assert.equal(
    tableRows(answer.text)[0]?.[0],
    'Koncertas 2027: skambinkite [phone removed] arba [phone removed], rašykite [email removed]',
  )
})
