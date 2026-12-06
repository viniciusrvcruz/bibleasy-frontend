import { afterEach, describe, expect, it } from 'vitest'
import { defineComponent, h, nextTick } from 'vue'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import {
  FONT_SIZE_COOKIE,
  LINE_HEIGHT_COOKIE,
  useReaderTypography,
} from '~/composables/bible/useReaderTypography'
import { FONT_SIZE_SCALE, LINE_HEIGHT_SCALE } from '~/utils/bible/readerTypography'

type Typography = ReturnType<typeof useReaderTypography>

function setRawCookie(name: string, value: string) {
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/`
}

function readRawCookie(name: string) {
  const entry = document.cookie.split('; ').find(cookie => cookie.startsWith(`${name}=`))

  return entry ? decodeURIComponent(entry.slice(name.length + 1)) : undefined
}

function clearCookie(name: string) {
  document.cookie = `${name}=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT`
}

async function mountTypography() {
  let typography = {} as Typography

  await mountSuspended(defineComponent({
    setup() {
      typography = useReaderTypography()

      return () => h('div')
    },
  }))

  return typography
}

describe('useReaderTypography', () => {
  afterEach(() => {
    clearCookie(FONT_SIZE_COOKIE)
    clearCookie(LINE_HEIGHT_COOKIE)
  })

  it('uses the defaults without cookies', async () => {
    const { fontSize, lineHeight, textStyle } = await mountTypography()

    expect(fontSize.value).toBe(FONT_SIZE_SCALE.default)
    expect(lineHeight.value).toBe(LINE_HEIGHT_SCALE.default)
    expect(textStyle.value).toEqual({
      'fontSize': '1.125rem',
      'lineHeight': String(1.75 / 1.125),
      '--reader-line-height': '1.9',
    })
  })

  it('renders the default block exactly like the old text-lg class', async () => {
    const { textStyle } = await mountTypography()

    // text-lg: 1.125rem with a 1.75rem line; verses use leading 1.9.
    expect(textStyle.value.fontSize).toBe('1.125rem')
    expect(Number(textStyle.value.lineHeight) * 1.125).toBeCloseTo(1.75, 10)
    expect(textStyle.value['--reader-line-height']).toBe('1.9')
  })

  it('reads numeric cookies', async () => {
    setRawCookie(FONT_SIZE_COOKIE, '26')
    setRawCookie(LINE_HEIGHT_COOKIE, '2.5')

    const { fontSize, lineHeight } = await mountTypography()

    expect(fontSize.value).toBe(26)
    expect(lineHeight.value).toBe(2.5)
  })

  it('keeps the size of readers who still have the legacy class cookie', async () => {
    setRawCookie(FONT_SIZE_COOKIE, 'text-2xl')

    const { fontSize } = await mountTypography()

    expect(fontSize.value).toBe(24)
  })

  it('falls back to the defaults for invalid cookies', async () => {
    setRawCookie(FONT_SIZE_COOKIE, 'garbage')
    setRawCookie(LINE_HEIGHT_COOKIE, 'garbage')

    const { fontSize, lineHeight } = await mountTypography()

    expect(fontSize.value).toBe(FONT_SIZE_SCALE.default)
    expect(lineHeight.value).toBe(LINE_HEIGHT_SCALE.default)
  })

  it('persists new values as plain numbers, snapped to the scale', async () => {
    setRawCookie(FONT_SIZE_COOKIE, 'text-lg')

    const { fontSize, lineHeight } = await mountTypography()

    fontSize.value = 21
    lineHeight.value = 2.3
    await nextTick()

    expect(fontSize.value).toBe(22)
    expect(lineHeight.value).toBe(2.3)
    expect(readRawCookie(FONT_SIZE_COOKIE)).toBe('22')
    expect(readRawCookie(LINE_HEIGHT_COOKIE)).toBe('2.3')
  })
})
