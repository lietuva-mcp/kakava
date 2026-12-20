import { dateTime, found } from '#kakava/kakava'
import { withoutContacts } from '#site/contacts'
import { type Fields, flag, list, optionalText, text, whole } from '#site/fields'

/** One show a search found, in Kakava's words; '' is a value Kakava leaves out. */
export type Show = {
  eventId: number
  title: string
  slug: string
  /** YYYY-MM-DD HH:MM, or '' where kakava.lt does not show the date. */
  starts: string
  venue: string
  city: string
  organiser: string
}

/** The shows a search answered, in its order; gift vouchers and event groups are not shows and are left out. */
export function readShows(answer: unknown): Show[] {
  return list(found(answer), 'items')
    .filter((item) => !flag(item, 'isGiftVoucher') && !flag(item, 'isEventGroup'))
    .map(showFrom)
}

function showFrom(item: Fields): Show {
  return {
    eventId: whole(item, 'eventShortId'),
    title: withoutContacts(text(item, 'title')),
    slug: text(item, 'titleSlug'),
    starts: flag(item, 'showDate') ? dateTime(text(item, 'startDateTime')) : '',
    venue: optionalText(item, 'venueName'),
    city: optionalText(item, 'city'),
    organiser: optionalText(item, 'promoterName'),
  }
}
