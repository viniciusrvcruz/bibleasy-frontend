import { describe, expect, it } from 'vitest'
import { getContrastTextColor, isColorTooDark, isValidHexColor } from '~/utils/color'

describe('isValidHexColor', () => {
  it.each(['#000000', '#FFFFFF', '#a1b2c3', '#AbCdEf'])('accepts %s', (color) => {
    expect(isValidHexColor(color)).toBe(true)
  })

  it.each([
    ['empty string', ''],
    ['missing #', 'ffffff'],
    ['short form', '#fff'],
    ['with alpha', '#ffffff80'],
    ['non-hex digit', '#gggggg'],
    ['surrounding whitespace', ' #ffffff'],
    ['trailing newline', '#ffffff\n'],
    ['named color', 'red'],
  ])('rejects %s', (_, color) => {
    expect(isValidHexColor(color)).toBe(false)
  })
})

describe('isColorTooDark', () => {
  it('treats black and saturated dark colors as dark', () => {
    expect(isColorTooDark('#000000')).toBe(true)
    expect(isColorTooDark('#0000FF')).toBe(true)
    expect(isColorTooDark('#FF0000')).toBe(true)
  })

  it('treats white and bright colors as light', () => {
    expect(isColorTooDark('#FFFFFF')).toBe(false)
    expect(isColorTooDark('#FFFF00')).toBe(false)
    expect(isColorTooDark('#00FF00')).toBe(false)
  })

  it('weights channels by luma, not by plain average', () => {
    // Same channel sum, opposite verdicts: green weighs far more than blue.
    expect(isColorTooDark('#00E000')).toBe(false)
    expect(isColorTooDark('#0000E0')).toBe(true)
  })

  it('splits grays around the 0.5 luma threshold', () => {
    // 0x7F = 127 -> 0.498 luma; 0x80 = 128 -> 0.502 luma.
    expect(isColorTooDark('#7F7F7F')).toBe(true)
    expect(isColorTooDark('#808080')).toBe(false)
  })

  it('parses lowercase hex the same as uppercase', () => {
    expect(isColorTooDark('#7f7f7f')).toBe(true)
    expect(isColorTooDark('#ffffff')).toBe(false)
  })

  it('returns false for invalid colors', () => {
    expect(isColorTooDark('#000')).toBe(false)
    expect(isColorTooDark('black')).toBe(false)
    expect(isColorTooDark('')).toBe(false)
  })
})

describe('getContrastTextColor', () => {
  it('uses white text on dark backgrounds', () => {
    expect(getContrastTextColor('#000000')).toBe('text-white')
    expect(getContrastTextColor('#7F7F7F')).toBe('text-white')
  })

  it('uses black text on light backgrounds', () => {
    expect(getContrastTextColor('#FFFFFF')).toBe('text-black')
    expect(getContrastTextColor('#808080')).toBe('text-black')
  })

  it('falls back to the theme text color for invalid colors', () => {
    expect(getContrastTextColor('#000')).toBe('text-base-content')
    expect(getContrastTextColor('not-a-color')).toBe('text-base-content')
    expect(getContrastTextColor('')).toBe('text-base-content')
  })
})
