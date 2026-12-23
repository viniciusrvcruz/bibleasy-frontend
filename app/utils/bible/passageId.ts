import type { BookAbbreviationType } from '~/utils/bible/book'

/**
 * A passage id is a single verse or one range, so a selection with gaps becomes the range that covers it.
 * Null for an empty selection.
 */
export function buildPassageId(
  book: BookAbbreviationType,
  chapter: number,
  verses: readonly number[]
): string | null {
  const sorted = [...new Set(verses)].sort((a, b) => a - b)
  const start = sorted[0]
  const end = sorted[sorted.length - 1]

  if (start === undefined || end === undefined) return null

  const firstVerse = `${book.toUpperCase()}.${chapter}.${start}`

  return start === end ? firstVerse : `${firstVerse}-${end}`
}
