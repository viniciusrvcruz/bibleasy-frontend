import { describe, expect, it } from 'vitest'
import { clampSheetHeight, settleSheet } from '~/utils/bible/bottomSheet'

describe('clampSheetHeight', () => {
  it.each([
    [-50, 0],
    [300, 300],
    [900, 780],
  ])('keeps %i between nothing and the expanded height', (height, expected) => {
    expect(clampSheetHeight(height, 780)).toBe(expected)
  })
})

describe('settleSheet', () => {
  const heights = { collapsed: 400, expanded: 800 }

  it.each([
    ['a short pull up springs back', 499, 0, 'collapsed'],
    ['a long enough pull up expands', 500, 0, 'expanded'],
    ['a flick up expands however short', 410, -0.5, 'expanded'],
    ['a short pull down springs back', 301, 0, 'collapsed'],
    ['a long enough pull down dismisses', 300, 0, 'dismissed'],
    ['a flick down dismisses however short', 390, 0.5, 'dismissed'],
    ['a pull up flicked back down only gives up expanding', 600, 0.5, 'collapsed'],
    ['a pull down flicked back up only gives up dismissing', 250, -0.5, 'collapsed'],
  ] as const)('from collapsed, %s', (_, height, velocity, expected) => {
    expect(settleSheet({ from: 'collapsed', height, velocity }, heights)).toBe(expected)
  })

  it.each([
    ['a short pull down springs back', 701, 0, 'expanded'],
    ['a long enough pull down collapses', 700, 0, 'collapsed'],
    ['an ordinary flick down collapses', 780, 1.9, 'collapsed'],
    ['a hard flick down dismisses', 780, 2, 'dismissed'],
    ['a pull just below the collapsed height collapses', 350, 0, 'collapsed'],
    ['a pull far below the collapsed height dismisses', 300, 0, 'dismissed'],
    ['a pull down flicked back up stays expanded', 600, -0.5, 'expanded'],
  ] as const)('from expanded, %s', (_, height, velocity, expected) => {
    expect(settleSheet({ from: 'expanded', height, velocity }, heights)).toBe(expected)
  })
})
