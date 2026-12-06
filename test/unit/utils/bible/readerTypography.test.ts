import { describe, expect, it } from 'vitest'
import {
  FONT_SIZE_SCALE,
  LINE_HEIGHT_SCALE,
  baseLineHeightFor,
  fontSizeToRem,
  isAtScaleMax,
  isAtScaleMin,
  isDefaultTypography,
  normalizeFontSize,
  normalizeLineHeight,
  snapToScale,
  stepOnScale,
} from '~/utils/bible/readerTypography'

describe('snapToScale', () => {
  it('keeps a value that is already on the scale', () => {
    expect(snapToScale(18, FONT_SIZE_SCALE)).toBe(18)
  })

  it('snaps an off-step value to the nearest step', () => {
    expect(snapToScale(19.2, FONT_SIZE_SCALE)).toBe(20)
    expect(snapToScale(2.04, LINE_HEIGHT_SCALE)).toBe(2.1)
  })

  it('clamps values outside the range', () => {
    expect(snapToScale(4, FONT_SIZE_SCALE)).toBe(FONT_SIZE_SCALE.min)
    expect(snapToScale(100, FONT_SIZE_SCALE)).toBe(FONT_SIZE_SCALE.max)
  })

  it('does not leak float noise', () => {
    expect(snapToScale(1.5 + 0.2 * 2, LINE_HEIGHT_SCALE)).toBe(1.9)
  })
})

describe('stepOnScale', () => {
  it('moves one step in each direction', () => {
    expect(stepOnScale(18, FONT_SIZE_SCALE, 1)).toBe(20)
    expect(stepOnScale(18, FONT_SIZE_SCALE, -1)).toBe(16)
    expect(stepOnScale(1.9, LINE_HEIGHT_SCALE, 1)).toBe(2.1)
    expect(stepOnScale(1.9, LINE_HEIGHT_SCALE, -1)).toBe(1.7)
  })

  it('stays at the edges', () => {
    expect(stepOnScale(FONT_SIZE_SCALE.max, FONT_SIZE_SCALE, 1)).toBe(FONT_SIZE_SCALE.max)
    expect(stepOnScale(FONT_SIZE_SCALE.min, FONT_SIZE_SCALE, -1)).toBe(FONT_SIZE_SCALE.min)
  })

  it('walks the whole line height scale without drifting off the steps', () => {
    let value = LINE_HEIGHT_SCALE.min
    const visited = [value]

    while (!isAtScaleMax(value, LINE_HEIGHT_SCALE)) {
      value = stepOnScale(value, LINE_HEIGHT_SCALE, 1)
      visited.push(value)
    }

    expect(visited).toEqual([1.5, 1.7, 1.9, 2.1, 2.3, 2.5, 2.7, 2.9, 3.1])
  })
})

describe('isAtScaleMin / isAtScaleMax', () => {
  it('detects the edges only', () => {
    expect(isAtScaleMin(FONT_SIZE_SCALE.min, FONT_SIZE_SCALE)).toBe(true)
    expect(isAtScaleMin(FONT_SIZE_SCALE.default, FONT_SIZE_SCALE)).toBe(false)
    expect(isAtScaleMax(FONT_SIZE_SCALE.max, FONT_SIZE_SCALE)).toBe(true)
    expect(isAtScaleMax(FONT_SIZE_SCALE.default, FONT_SIZE_SCALE)).toBe(false)
  })
})

describe('normalizeFontSize', () => {
  it('accepts numbers on the scale', () => {
    expect(normalizeFontSize(24)).toBe(24)
  })

  it('snaps and clamps numbers off the scale', () => {
    expect(normalizeFontSize(17)).toBe(18)
    expect(normalizeFontSize(999)).toBe(FONT_SIZE_SCALE.max)
  })

  it.each([
    ['text-sm', 14],
    ['text-base', 16],
    ['text-lg', 18],
    ['text-xl', 20],
    ['text-2xl', 24],
    ['text-3xl', 30],
  ])('migrates the legacy class %s to %ipx', (legacy, expected) => {
    expect(normalizeFontSize(legacy)).toBe(expected)
  })

  it.each([undefined, null, '', 'abc', 'text-9xl', Number.NaN, Infinity, {}, '18'])(
    'falls back to the default for %s',
    (value) => {
      expect(normalizeFontSize(value)).toBe(FONT_SIZE_SCALE.default)
    },
  )
})

describe('normalizeLineHeight', () => {
  it('accepts numbers on the scale', () => {
    expect(normalizeLineHeight(2.5)).toBe(2.5)
  })

  it('snaps and clamps numbers off the scale', () => {
    expect(normalizeLineHeight(2.02)).toBe(2.1)
    expect(normalizeLineHeight(0)).toBe(LINE_HEIGHT_SCALE.min)
  })

  it.each([undefined, null, 'text-lg', Number.NaN, {}])('falls back to the default for %s', (value) => {
    expect(normalizeLineHeight(value)).toBe(LINE_HEIGHT_SCALE.default)
  })
})

describe('fontSizeToRem', () => {
  it('converts px to rem over a 16px base', () => {
    expect(fontSizeToRem(16)).toBe('1rem')
    expect(fontSizeToRem(18)).toBe('1.125rem')
  })
})

describe('defaults', () => {
  it('match the reader before the settings existed (text-lg, leading 1.9)', () => {
    expect(fontSizeToRem(FONT_SIZE_SCALE.default)).toBe('1.125rem')
    expect(LINE_HEIGHT_SCALE.default).toBe(1.9)
  })
})

describe('baseLineHeightFor', () => {
  // Tailwind v4: --text-*--line-height for each legacy class.
  it.each([
    [14, 1.25 / 0.875],
    [16, 1.5],
    [18, 1.75 / 1.125],
    [20, 1.75 / 1.25],
    [24, 2 / 1.5],
    [30, 2.25 / 1.875],
  ])('matches the Tailwind line height of the legacy %ipx class', (px, tailwindLineHeight) => {
    expect(baseLineHeightFor(px)).toBeCloseTo(tailwindLineHeight, 10)
  })

  it('interpolates the line height in px between Tailwind sizes', () => {
    // Between text-xl (20 → 28px) and text-2xl (24 → 32px).
    expect(baseLineHeightFor(22) * 22).toBeCloseTo(30, 10)
    // Between text-3xl (30 → 36px) and text-4xl (36 → 40px).
    expect(baseLineHeightFor(33) * 33).toBeCloseTo(38, 10)
  })

  it('covers both ends of the font size scale', () => {
    expect(baseLineHeightFor(FONT_SIZE_SCALE.min) * FONT_SIZE_SCALE.min).toBeCloseTo(16, 10)
    expect(baseLineHeightFor(FONT_SIZE_SCALE.max) * FONT_SIZE_SCALE.max).toBeCloseTo(40 + (4 / 12) * 8, 10)
  })

  it('clamps outside the known sizes', () => {
    expect(baseLineHeightFor(8)).toBe(16 / 12)
    expect(baseLineHeightFor(60)).toBe(1)
  })
})

describe('isDefaultTypography', () => {
  it('is true only when both settings are at their defaults', () => {
    expect(isDefaultTypography(FONT_SIZE_SCALE.default, LINE_HEIGHT_SCALE.default)).toBe(true)
    expect(isDefaultTypography(20, LINE_HEIGHT_SCALE.default)).toBe(false)
    expect(isDefaultTypography(FONT_SIZE_SCALE.default, 2.1)).toBe(false)
  })
})
