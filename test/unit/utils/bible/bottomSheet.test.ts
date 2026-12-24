import { describe, expect, it } from 'vitest'
import { clampSheetHeight, nearestSheetState } from '~/utils/bible/bottomSheet'

describe('clampSheetHeight', () => {
  it.each([
    [300, 400],
    [500, 500],
    [900, 780],
  ])('keeps %i between the collapsed and expanded heights', (height, expected) => {
    expect(clampSheetHeight(height, 400, 780)).toBe(expected)
  })
})

describe('nearestSheetState', () => {
  it.each([
    [400, 'collapsed'],
    [589, 'collapsed'],
    [590, 'collapsed'],
    [591, 'expanded'],
    [780, 'expanded'],
  ] as const)('settles a release at %i on %s', (height, expected) => {
    expect(nearestSheetState(height, 400, 780)).toBe(expected)
  })
})
