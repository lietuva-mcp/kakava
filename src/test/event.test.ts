import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { withoutDate } from '#test/markdown'
import { closeWorlds, world } from '#test/world'

afterEach(closeWorlds)

const SOURCE = '_Source: kakava.lt, public pages, read DATE._'
const SHOWS_HEADER = [
  '| Date | Venue | City | Price from | Status |',
  '| --- | --- | --- | --- | --- |',
]
const SHOW_ROWS = [
  '| 2026-12-30 18:30 | Kamerinis cirkas - muziejus | Kaunas | 12.00 € | Selling |',
  '| 2027-01-09 16:00 | Kamerinis cirkas - muziejus | Kaunas | 12.00 € | Selling |',
]

test('an event answers its dates, city, venue, price, organiser, ticket link and every show', async () => {
  const { client, site } = await world()
  const answer = await client.call('kakava_event', { event: 11395 })
  assert.equal(answer.isError, false, answer.text)
  assert.equal(
    withoutDate(answer.text),
    [
      '## Žiemos pasaka cirke (11395)',
      '',
      '**Dates:** 2026-12-30 to 2027-01-09',
      '**City:** Kaunas',
      '**Venue:** Kamerinis cirkas - muziejus, Drobės g. 31, Kaunas, Lietuva',
      '**Price from:** 12.00 €',
      '**Organiser:** Baltijos cirkas, VŠĮ',
      '**Tickets:** [open](https://kakava.lt/renginys/ziemos-pasaka-cirke/11395)',
      '',
      '### Shows',
      '',
      ...SHOWS_HEADER,
      ...SHOW_ROWS,
      '',
      '### Description',
      '',
      'Spalvinga ir jauki šventinė cirko pasaka skirta visai šeimai.',
      '',
      SOURCE,
    ].join('\n'),
  )
  assert.deepEqual(
    site.seen.map((url) => `${url.pathname}${url.search}`),
    [
      '/api/v1/event/11395?boxOffice=false',
      '/api/v1/event/show?eventShortId=11395&boxOffice=false',
    ],
  )
})

test('an event is found by its id as text or by its kakava.lt link, in either language', async () => {
  const { client, site } = await world()
  for (const event of [
    '11395',
    'https://kakava.lt/renginys/ziemos-pasaka-cirke/11395',
    'https://kakava.lt/renginys/ziemos-pasaka-cirke/11395/29520?utm_source=x',
    'https://www.kakava.lt/en/event/winter-s-tale-at-tne-circus/11395',
  ]) {
    const answer = await client.call('kakava_event', { event })
    assert.equal(answer.isError, false, `${event} answered ${answer.text}`)
    assert.match(answer.text, /^## Žiemos pasaka cirke \(11395\)/, event)
  }
  assert.equal(site.seen.length, 8)
})

test('bad arguments are refused before Kakava is asked', async () => {
  const { client, site } = await world()
  for (const args of [
    {},
    { event: '' },
    { event: 0 },
    { event: -5 },
    { event: 1.5 },
    { event: 2 ** 31 },
    { event: 'abc' },
    { event: 'https://example.com/renginys/ziemos-pasaka-cirke/11395' },
    { event: 'https://kakava.lt/pirkti-bilietus/11395' },
    { event: 'http://kakava.lt.example.com/renginys/x/11395' },
  ]) {
    const answer = await client.call('kakava_event', args)
    assert.equal(answer.isError, true, `${JSON.stringify(args)} answered ${answer.text}`)
  }
  assert.equal(site.seen.length, 0)
})

test('an event Kakava does not have is an error naming it, and its shows are not asked for', async () => {
  const { client, site } = await world()
  for (const event of [99999999, 99999998]) {
    const answer = await client.call('kakava_event', { event })
    assert.equal(answer.isError, true, answer.text)
    assert.equal(
      answer.text,
      `kakava.lt has no event ${event}: it was removed, or the id or link is wrong`,
    )
  }
  assert.equal(site.seen.length, 2)
})

test('what the organiser wrote loses its phones and e-mails, and more shows than Kakava listed are said', async () => {
  const { client } = await world()
  const answer = await client.call('kakava_event', { event: 777 })
  assert.equal(answer.isError, false, answer.text)
  assert.match(
    answer.text,
    /\n### Description\n\nBilietai kasoje\. Skambinkite \[phone removed\] arba rašykite \[email removed\]\.\n/,
  )
  assert.match(answer.text, /\| Selling \|\n\nThe first 2 shows; kakava\.lt has more\.\n/)
  assert.doesNotMatch(answer.text, /example\.org|37060000000/)
})

test('what an event leaves out is —, and an event without shows says so', async () => {
  const { client } = await world()
  const answer = await client.call('kakava_event', { event: 779 })
  assert.equal(answer.isError, false, answer.text)
  assert.equal(
    withoutDate(answer.text),
    [
      '## Žiemos pasaka cirke (779)',
      '',
      '**Dates:** —',
      '**City:** —',
      '**Venue:** —',
      '**Price from:** —',
      '**Organiser:** —',
      '**Tickets:** [open](https://kakava.lt/renginys/ziemos-pasaka-cirke/779)',
      '',
      '### Shows',
      '',
      'Kakava lists no shows for this event.',
      '',
      '### Description',
      '',
      '—',
      '',
      SOURCE,
    ].join('\n'),
  )
})

test('an event or show list that is not what kakava.lt reads is an error, not a gap', async () => {
  const { client } = await world()
  for (const event of [778, 780]) {
    const answer = await client.call('kakava_event', { event })
    assert.equal(answer.isError, true, `${event} answered ${answer.text}`)
    assert.match(answer.text, /cannot read; Kakava may have changed its API/, String(event))
  }
})
