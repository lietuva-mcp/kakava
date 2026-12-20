import { EventNotFoundError } from '#errors/event-not-found-error'
import { dateTime, day, euros, found } from '#kakava/kakava'
import { withoutContacts } from '#site/contacts'
import {
  type Fields,
  fields,
  flag,
  list,
  optionalFields,
  optionalList,
  optionalText,
  optionalWhole,
  text,
  whole,
} from '#site/fields'
import { plain } from '#site/html'

/** The API's word for an event it does not have, which it may answer with HTTP 200. */
const NOT_FOUND = 'NOT FOUND'

/** One date of an event; '' is a value Kakava leaves out. */
export type EventShow = {
  starts: string
  venue: string
  city: string
  price: string
  status: string
}

/** An event as kakava.lt's page shows it; '' is a value Kakava leaves out. */
export type Event = {
  id: number
  title: string
  slug: string
  dates: string
  cities: string
  venues: string
  price: string
  organiser: string
  description: string
  shows: EventShow[]
  /** Kakava has more shows than it listed. */
  more: boolean
}

/** The event the API answered for id; one it says it does not have is an error naming id. */
export function readEvent(id: number, answer: unknown): Omit<Event, 'shows' | 'more'> {
  const event = fields(answer)
  if (optionalText(event, 'resultStatus') === NOT_FOUND) throw new EventNotFoundError(id)
  found(event)
  const organiser = optionalFields(event, 'promoter')
  const price = optionalWhole(event, 'priceFromWithTaxes')
  return {
    id: whole(event, 'shortId'),
    title: withoutContacts(text(event, 'title')),
    slug: text(event, 'titleSlug'),
    dates: flag(event, 'showDate') ? datesOf(event) : '',
    cities: unique(optionalList(event, 'cities').map((city) => text(city, 'name'))),
    venues: unique(optionalList(event, 'locations').map(venueOf)),
    price: price === null ? '' : euros(price),
    organiser: organiser === null ? '' : optionalText(organiser, 'name'),
    description: withoutContacts(plain(optionalText(event, 'eventDescription'))),
  }
}

/** The shows the API listed for an event, and whether it has more than it listed. */
export function readShows(answer: unknown): Pick<Event, 'shows' | 'more'> {
  const body = found(answer)
  return {
    shows: list(body, 'shows').map(showOf),
    more: body.hasNextPage === undefined ? false : flag(body, 'hasNextPage'),
  }
}

function showOf(show: Fields): EventShow {
  const location = optionalFields(show, 'location')
  const city = optionalFields(show, 'city')
  const price = optionalWhole(show, 'priceFromWithTaxes')
  return {
    starts: flag(show, 'showDate') ? dateTime(text(show, 'startDateTime')) : '',
    venue: location === null ? '' : optionalText(location, 'name'),
    city: city === null ? '' : optionalText(city, 'name'),
    price: price === null ? '' : euros(price),
    status: optionalText(show, 'state'),
  }
}

/** The first and last day of an event, one day when they are the same. */
function datesOf(event: Fields): string {
  const first = optionalText(event, 'date')
  const last = optionalText(event, 'endDate')
  return [...new Set([first, last].filter((date) => date !== '').map(day))].join(' to ')
}

function venueOf(location: Fields): string {
  return [text(location, 'name'), optionalText(location, 'address')]
    .filter((part) => part !== '')
    .join(', ')
}

function unique(values: string[]): string {
  return [...new Set(values)].join('; ')
}
