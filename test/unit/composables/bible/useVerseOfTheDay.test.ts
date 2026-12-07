import { afterEach, describe, expect, it, vi } from 'vitest'
import { useVerseOfTheDay } from '~/composables/bible/useVerseOfTheDay'
import { verses } from '~/data/verseOfTheDay'
import { getDefaultBookChapterCount } from '~/utils/bible/book'

describe('useVerseOfTheDay', () => {
  describe('getTodayVerse', () => {
    afterEach(() => {
      vi.useRealTimers()
      vi.unstubAllEnvs()
    })

    function verseOn(isoDate: string) {
      vi.useFakeTimers()
      vi.setSystemTime(new Date(isoDate))

      return useVerseOfTheDay().getTodayVerse()
    }

    it('returns the verse of day 1 on January 1st', () => {
      expect(verseOn('2026-01-01T12:00:00Z')).toEqual({ day: 1, passage_id: 'ISA.43.18-19' })
    })

    it('returns the verse matching the day of the year', () => {
      expect(verseOn('2026-02-01T12:00:00Z').day).toBe(32)
    })

    it('reaches day 365 on December 31st of a common year', () => {
      expect(verseOn('2025-12-31T12:00:00Z').day).toBe(365)
    })

    it('reaches day 366 on December 31st of a leap year', () => {
      expect(verseOn('2024-12-31T12:00:00Z').day).toBe(366)
    })

    it('follows the UTC date, not the local one', () => {
      // Run in a timezone behind UTC, where 23:30 on Jan 1st is already Jan 2nd in UTC.
      vi.stubEnv('TZ', 'America/Sao_Paulo')

      expect(verseOn('2026-01-01T23:30:00-03:00').day).toBe(2)
    })
  })

  describe('parsePassageId', () => {
    const { parsePassageId } = useVerseOfTheDay()

    it('parses a single verse', () => {
      expect(parsePassageId('2CO.4.16')).toEqual({
        book: '2co',
        chapter: 4,
        startVerse: 16,
        endVerse: 16,
      })
    })

    it('parses a verse range', () => {
      expect(parsePassageId('ISA.43.18-19')).toEqual({
        book: 'isa',
        chapter: 43,
        startVerse: 18,
        endVerse: 19,
      })
    })
  })

  describe('verse list', () => {
    it('has exactly one verse for every day of a leap year', () => {
      expect(verses.map(verse => verse.day)).toEqual(
        Array.from({ length: 366 }, (_, index) => index + 1),
      )
    })

    it('points every day to an existing passage', () => {
      const { parsePassageId } = useVerseOfTheDay()

      const invalid = verses.filter(({ passage_id }) => {
        const { book, chapter, startVerse, endVerse } = parsePassageId(passage_id)

        return !book
          || !(chapter >= 1 && chapter <= getDefaultBookChapterCount(book))
          || !(startVerse >= 1 && endVerse >= startVerse)
      })

      expect(invalid).toEqual([])
    })
  })
})
