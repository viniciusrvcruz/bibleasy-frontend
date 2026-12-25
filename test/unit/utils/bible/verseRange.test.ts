import { describe, expect, it } from 'vitest'
import { filterVersesInRange, findVerseByNumber, formatVerseNumber, getVerseNumbers } from '~/utils/bible/verseRange'

const single = { number: 4, number_end: null }
const block = { number: 5, number_end: 8 }
const next = { number: 9 }
const verses = [single, block, next]

describe('verseRange', () => {
  it('lists the numbers of a verse or block', () => {
    expect(getVerseNumbers(single)).toEqual([4])
    expect(getVerseNumbers(next)).toEqual([9])
    expect(getVerseNumbers(block)).toEqual([5, 6, 7, 8])
  })

  it('formats the number of a verse or block', () => {
    expect(formatVerseNumber(single)).toBe('4')
    expect(formatVerseNumber(next)).toBe('9')
    expect(formatVerseNumber(block)).toBe('5-8')
  })

  it.each([
    [4, single],
    [5, block],
    [7, block],
    [8, block],
    [9, next],
    [10, undefined],
  ])('finds the verse that contains %i', (number, expected) => {
    expect(findVerseByNumber(verses, number)).toBe(expected)
  })

  it('includes blocks that partly overlap the range', () => {
    expect(filterVersesInRange(verses, 7, 9)).toEqual([block, next])
    expect(filterVersesInRange(verses, 1, 5)).toEqual([single, block])
    expect(filterVersesInRange(verses, 10, 12)).toEqual([])
  })
})
