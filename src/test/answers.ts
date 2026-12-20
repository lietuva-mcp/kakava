import { copy, fixture } from '#test/fixtures'

/** What the fake API answers: a body to send as JSON (or as it is, for a string) and its status. */
export type Answer = { body: unknown; status: number }

type Records = Record<string, unknown>[]

const ok = (body: unknown): Answer => ({ body, status: 200 })

const CIRK = fixture('search-cirk')
const EVENT = fixture('event-11395')
const SHOWS = fixture('shows-11395')
const MISSING_EVENT = fixture('event-missing')

/** The search fixture with its first show changed by change. */
function cirkWith(change: (show: Record<string, unknown>) => void): Answer {
  const body = copy(CIRK)
  change((body.items as Records)[0] ?? {})
  return ok(body)
}

export const CONTACTS_TITLE =
  'Koncertas 2027: skambinkite +370 612 34567 arba 8 612 34567, rašykite ona@example.org'

/** How the fake API answers its search, by the fragment searched. */
export const SEARCHES: Record<string, Answer> = {
  cirk: ok(CIRK),
  mixed: ok(fixture('search-mixed')),
  nothing: ok(fixture('search-empty')),
  changed: ok({ message: 'moved' }),
  failed: ok({ items: [], resultStatus: 'ERROR' }),
  untitled: cirkWith((show) => {
    show.title = '  '
  }),
  undated: cirkWith((show) => {
    delete show.startDateTime
  }),
  unnumbered: cirkWith((show) => {
    show.eventShortId = '11395'
  }),
  contacts: cirkWith((show) => {
    show.title = CONTACTS_TITLE
  }),
  html: ok('<!doctype html><html><head><title>kakava.lt</title></head><body></body></html>'),
  huge: ok('x'.repeat(13 * 1024 * 1024)),
  403: { body: '', status: 403 },
  429: { body: '', status: 429 },
  503: { body: '', status: 503 },
}

/** An event and its shows, as the fake API answers /event/{id} and /event/show?eventShortId={id}. */
export type EventAnswers = { event: Answer; shows: Answer }

function eventWith(id: number, change: (event: Record<string, unknown>) => void): Records[0] {
  const event = copy(EVENT)
  event.shortId = id
  change(event)
  return event
}

function showsWith(change: (shows: Record<string, unknown>) => void): Records[0] {
  const shows = copy(SHOWS)
  change(shows)
  return shows
}

export const CONTACTS_DESCRIPTION =
  '<p>Bilietai kasoje.<br>Skambinkite <b>+370 612 34567</b> arba rašykite ona@example.org.</p>'

/** How the fake API answers an event and its shows, by the event's id. */
export const EVENTS: Record<string, EventAnswers> = {
  11395: { event: ok(EVENT), shows: ok(SHOWS) },
  99999999: { event: { body: MISSING_EVENT, status: 404 }, shows: ok({}) },
  99999998: { event: ok(MISSING_EVENT), shows: ok({}) },
  777: {
    event: ok(
      eventWith(777, (event) => {
        event.eventDescription = CONTACTS_DESCRIPTION
      }),
    ),
    shows: ok(
      showsWith((shows) => {
        shows.hasNextPage = true
      }),
    ),
  },
  778: { event: ok(eventWith(778, () => undefined)), shows: ok({ message: 'moved' }) },
  779: {
    event: ok(
      eventWith(779, (event) => {
        event.showDate = false
        event.eventDescription = ''
        event.cities = []
        event.locations = []
        delete event.date
        delete event.endDate
        delete event.priceFromWithTaxes
        delete event.promoter
      }),
    ),
    shows: ok(
      showsWith((shows) => {
        shows.shows = []
      }),
    ),
  },
  780: {
    event: ok(eventWith(780, (event) => delete event.titleSlug)),
    shows: ok(SHOWS),
  },
}
