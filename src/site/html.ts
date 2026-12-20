const NAMED: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
}

const ENTITY = /&(#[0-9]{1,7}|#[xX][0-9a-fA-F]{1,6}|[a-zA-Z]+);/g
/** A tag that ends a line or a block, read as a space so the words either side stay apart. */
const BREAK = /<\/?(?:br|p|div|li|ul|ol|h[1-6]|tr|td|th|table|blockquote)\b[^>]*>/gi
const TAG = /<[^>]*>/g

/** Text as an HTML attribute or element holds it, its entities read: what a page escapes, not any HTML. */
export function unescaped(text: string): string {
  return text.replace(ENTITY, (whole, name: string) => {
    if (!name.startsWith('#')) return NAMED[name] ?? whole
    const code =
      name[1] === 'x' || name[1] === 'X'
        ? Number.parseInt(name.slice(2), 16)
        : Number(name.slice(1))
    return code > 0 && code <= 0x10ffff && (code < 0xd800 || code > 0xdfff)
      ? String.fromCodePoint(code)
      : whole
  })
}

/** Markup's text as one line: its tags dropped, its entities read, runs of space one. */
export function plain(markup: string): string {
  return unescaped(markup.replace(BREAK, ' ').replace(TAG, '')).replace(/\s+/g, ' ').trim()
}
