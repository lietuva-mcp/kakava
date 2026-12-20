const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g

/**
 * A phone as Lithuanians write one: a "+" and 8 to 15 digits, or a leading 8 and 8 more, spaces, dots, hyphens or
 * brackets between them. A year, a price or a company code reads otherwise and stays.
 */
const PHONE = /\+\d(?:[\s.()-]{0,2}\d){7,14}\b|\(?\b8(?:[\s.()-]{0,2}\d){8}\b/g

/** Text people wrote on the site, with the phones and e-mail addresses they put in it removed. */
export function withoutContacts(text: string): string {
  return text.replace(EMAIL, '[email removed]').replace(PHONE, '[phone removed]')
}
