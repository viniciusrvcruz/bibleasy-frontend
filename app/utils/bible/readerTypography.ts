export type TypographyScale = {
  min: number
  max: number
  step: number
  default: number
}

/** Reader font size in px (rendered as rem so the browser's base size still applies). */
export const FONT_SIZE_SCALE: TypographyScale = {
  min: 12,
  max: 40,
  step: 2,
  default: 18,
}

/** Unitless line height, relative to the font size. */
export const LINE_HEIGHT_SCALE: TypographyScale = {
  min: 1.5,
  max: 3.1,
  step: 0.2,
  default: 1.9,
}

/** Old `bible-font-size` values; mapped so existing readers keep their size. */
const LEGACY_FONT_SIZE_CLASSES: Record<string, number> = {
  'text-sm': 14,
  'text-base': 16,
  'text-lg': 18,
  'text-xl': 20,
  'text-2xl': 24,
  'text-3xl': 30,
}

// Rounding avoids float drift (1.5 + 0.2 * 2 = 1.9000000000000001) leaking into cookies.
const round = (value: number) => Math.round(value * 100) / 100

export function snapToScale(value: number, scale: TypographyScale): number {
  const clamped = Math.min(scale.max, Math.max(scale.min, value))
  const steps = Math.round((clamped - scale.min) / scale.step)

  return round(scale.min + steps * scale.step)
}

export function stepOnScale(value: number, scale: TypographyScale, direction: 1 | -1): number {
  return snapToScale(value + direction * scale.step, scale)
}

export function isAtScaleMin(value: number, scale: TypographyScale): boolean {
  return value <= scale.min
}

export function isAtScaleMax(value: number, scale: TypographyScale): boolean {
  return value >= scale.max
}

function normalizeOnScale(value: unknown, scale: TypographyScale): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return scale.default

  return snapToScale(value, scale)
}

export function normalizeFontSize(value: unknown): number {
  if (typeof value === 'string' && value in LEGACY_FONT_SIZE_CLASSES) {
    return LEGACY_FONT_SIZE_CLASSES[value]!
  }

  return normalizeOnScale(value, FONT_SIZE_SCALE)
}

export function normalizeLineHeight(value: unknown): number {
  return normalizeOnScale(value, LINE_HEIGHT_SCALE)
}

export function fontSizeToRem(px: number): string {
  return `${px / 16}rem`
}

/**
 * Tailwind's text-xs … text-5xl as [font size, line height] in px. The reader used
 * these classes; following them keeps the default and legacy sizes pixel-identical.
 */
const TAILWIND_TEXT_LINE_HEIGHTS: ReadonlyArray<readonly [number, number]> = [
  [12, 16],
  [14, 20],
  [16, 24],
  [18, 28],
  [20, 28],
  [24, 32],
  [30, 36],
  [36, 40],
  [48, 48],
]

export function baseLineHeightFor(px: number): number {
  const first = TAILWIND_TEXT_LINE_HEIGHTS[0]!
  const last = TAILWIND_TEXT_LINE_HEIGHTS[TAILWIND_TEXT_LINE_HEIGHTS.length - 1]!

  if (px <= first[0]) return first[1] / first[0]
  if (px >= last[0]) return last[1] / last[0]

  const upperIndex = TAILWIND_TEXT_LINE_HEIGHTS.findIndex(([size]) => size >= px)
  const [upperSize, upperLineHeight] = TAILWIND_TEXT_LINE_HEIGHTS[upperIndex]!
  const [lowerSize, lowerLineHeight] = TAILWIND_TEXT_LINE_HEIGHTS[upperIndex - 1]!

  const ratio = (px - lowerSize) / (upperSize - lowerSize)
  const lineHeightPx = lowerLineHeight + ratio * (upperLineHeight - lowerLineHeight)

  return lineHeightPx / px
}

export function isDefaultTypography(fontSize: number, lineHeight: number): boolean {
  return fontSize === FONT_SIZE_SCALE.default && lineHeight === LINE_HEIGHT_SCALE.default
}
