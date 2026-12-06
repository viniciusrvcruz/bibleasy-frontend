import {
  FONT_SIZE_SCALE,
  LINE_HEIGHT_SCALE,
  baseLineHeightFor,
  fontSizeToRem,
  normalizeFontSize,
  normalizeLineHeight,
  snapToScale,
} from '~/utils/bible/readerTypography'

// 1 year in seconds
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365

export const FONT_SIZE_COOKIE = 'bible-font-size'
export const LINE_HEIGHT_COOKIE = 'bible-line-height'

/** Cookies (not localStorage) so SSR renders the chosen size. Must run in setup. */
export function useReaderTypography() {
  // `unknown`: the cookie may hold a legacy Tailwind class or a tampered value.
  const fontSizeCookie = useCookie<unknown>(FONT_SIZE_COOKIE, {
    default: () => FONT_SIZE_SCALE.default,
    maxAge: COOKIE_MAX_AGE,
  })
  const lineHeightCookie = useCookie<unknown>(LINE_HEIGHT_COOKIE, {
    default: () => LINE_HEIGHT_SCALE.default,
    maxAge: COOKIE_MAX_AGE,
  })

  const fontSize = computed<number>({
    get: () => normalizeFontSize(fontSizeCookie.value),
    set: (value) => {
      fontSizeCookie.value = snapToScale(value, FONT_SIZE_SCALE)
    },
  })

  const lineHeight = computed<number>({
    get: () => normalizeLineHeight(lineHeightCookie.value),
    set: (value) => {
      lineHeightCookie.value = snapToScale(value, LINE_HEIGHT_SCALE)
    },
  })

  // Two line heights: the block's sets titles and blank lines between paragraphs;
  // the user's only reaches verses, through the CSS variable.
  const textStyle = computed(() => ({
    fontSize: fontSizeToRem(fontSize.value),
    lineHeight: String(baseLineHeightFor(fontSize.value)),
    '--reader-line-height': String(lineHeight.value),
  }))

  return {
    fontSize,
    lineHeight,
    textStyle,
  }
}
