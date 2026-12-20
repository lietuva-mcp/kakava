/** A value the source leaves out. */
export const MISSING = '—'

/** A Markdown table: the header, its rule, then a row per entry. A cell's pipe or line break would end its row early. */
export function table(header: string[], rows: string[][]): string {
  const line = (cells: string[]) => `| ${cells.map(cell).join(' | ')} |`
  return [line(header), line(header.map(() => '---')), ...rows.map(line)].join('\n')
}

/** One `**Label:** value` line of a record; an empty value is missing. */
export function labelled(label: string, value: string): string {
  return `**${label}:** ${oneLine(value)}`
}

/** A link to url, its parentheses and spaces encoded so they cannot end it early. */
export function link(url: string): string {
  return `[open](${url.replaceAll(' ', '%20').replaceAll('(', '%28').replaceAll(')', '%29')})`
}

/** An answer's last line: whose data it is, under what terms, and the day it was read. */
export function sourceLine(source: string, read: Date): string {
  return `_Source: ${source}, read ${read.toISOString().slice(0, 10)}._`
}

function oneLine(text: string): string {
  const line = text.replace(/\s*\n\s*/g, ' ').trim()
  return line === '' ? MISSING : line
}

function cell(text: string): string {
  return oneLine(text).replaceAll('|', '\\|')
}
