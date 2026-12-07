import { afterEach, describe, expect, it, vi } from 'vitest'
import { useFullscreen } from '~/composables/bible/useBibleFullscreen'

describe('useFullscreen', () => {
  afterEach(() => {
    useFullscreen().disable()
    vi.restoreAllMocks()
  })

  it('starts disabled', () => {
    expect(useFullscreen().isFullscreen.value).toBe(false)
  })

  it('toggle flips the state each time', () => {
    const { isFullscreen, toggle } = useFullscreen()

    toggle()
    expect(isFullscreen.value).toBe(true)

    toggle()
    expect(isFullscreen.value).toBe(false)
  })

  it('enable and disable set the state and are idempotent', () => {
    const { isFullscreen, enable, disable } = useFullscreen()

    enable()
    enable()
    expect(isFullscreen.value).toBe(true)

    disable()
    disable()
    expect(isFullscreen.value).toBe(false)
  })

  it('shares the state between every caller', () => {
    const header = useFullscreen()
    const chapter = useFullscreen()

    header.enable()

    expect(chapter.isFullscreen.value).toBe(true)
  })

  it('exposes the state as read-only', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const { isFullscreen } = useFullscreen()

    ;(isFullscreen as { value: boolean }).value = true

    expect(isFullscreen.value).toBe(false)
    expect(warn).toHaveBeenCalled()
  })
})
