import type { Verse } from '~/types/verse/Verse.type'

type VerseRange = Pick<Verse, 'number' | 'number_end'>

/**
 * Some versions (e.g. NTLH) group several verses into one block: number 5 and number_end 16.
 */
const getLastNumber = (verse: VerseRange) => verse.number_end ?? verse.number

export function getVerseNumbers(verse: VerseRange): number[] {
  return Array.from({ length: getLastNumber(verse) - verse.number + 1 }, (_, index) => verse.number + index)
}

/** "5" for a single verse, "5-16" for a block. */
export function formatVerseNumber(verse: VerseRange): string {
  const last = getLastNumber(verse)

  return last === verse.number ? String(verse.number) : `${verse.number}-${last}`
}

/** Includes blocks that only partly overlap the range. */
export function filterVersesInRange<T extends VerseRange>(verses: T[], start: number, end: number): T[] {
  return verses.filter(verse => verse.number <= end && getLastNumber(verse) >= start)
}

export function findVerseByNumber<T extends VerseRange>(verses: T[], number: number): T | undefined {
  return filterVersesInRange(verses, number, number)[0]
}
