import { describe, expect, it } from 'vitest'
import { buildPassageId } from '~/utils/bible/passageId'

describe('buildPassageId', () => {
  it('builds the id of a single verse with the book in uppercase', () => {
    expect(buildPassageId('jhn', 3, [16])).toBe('JHN.3.16')
  })

  it('builds the id of a contiguous range', () => {
    expect(buildPassageId('psa', 23, [1, 2, 3])).toBe('PSA.23.1-3')
  })

  it('does not depend on the selection order or repeated verses', () => {
    expect(buildPassageId('1co', 13, [7, 4, 6, 5, 5])).toBe('1CO.13.4-7')
  })

  it('returns null for an empty selection', () => {
    expect(buildPassageId('psa', 23, [])).toBeNull()
  })

  it.each([
    [[3, 7, 12], 'PSA.23.3-12'],
    [[1, 2, 4], 'PSA.23.1-4'],
    [[5, 1], 'PSA.23.1-5'],
  ])('covers a selection with gaps with one range (%j)', (verses, expected) => {
    expect(buildPassageId('psa', 23, verses)).toBe(expected)
  })
})
