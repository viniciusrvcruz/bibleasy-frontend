import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { useDocumentFullscreenSync, useFullscreen } from '~/composables/bible/useBibleFullscreen'

const root = document.documentElement
/** Writable view of the API, so a test can remove it like a browser without support. */
const rootApi = root as unknown as { requestFullscreen?: unknown }
const originalRequest = root.requestFullscreen
const originalExit = document.exitFullscreen

let fullscreenElement: Element | null = null
let requestFullscreen: ReturnType<typeof vi.fn>
let exitFullscreen: ReturnType<typeof vi.fn>

/** What the browser does when fullscreen starts or ends. */
function browserSetsFullscreen(element: Element | null) {
  fullscreenElement = element
  document.dispatchEvent(new Event('fullscreenchange'))
}

beforeEach(() => {
  fullscreenElement = null
  Object.defineProperty(document, 'fullscreenElement', {
    configurable: true,
    get: () => fullscreenElement,
  })
  requestFullscreen = vi.fn(() => Promise.resolve())
  exitFullscreen = vi.fn(() => Promise.resolve())
  root.requestFullscreen = requestFullscreen as unknown as () => Promise<void>
  document.exitFullscreen = exitFullscreen as unknown as () => Promise<void>
})

afterEach(() => {
  fullscreenElement = null
  useFullscreen().disable()
  root.requestFullscreen = originalRequest
  document.exitFullscreen = originalExit
  vi.restoreAllMocks()
})

describe('useFullscreen', () => {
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

describe('useFullscreen with the browser Fullscreen API', () => {
  it('puts the whole page in browser fullscreen when enabled', () => {
    useFullscreen().enable()

    expect(requestFullscreen).toHaveBeenCalledOnce()
  })

  it('does not request again when the page is already fullscreen', () => {
    fullscreenElement = root

    useFullscreen().enable()

    expect(requestFullscreen).not.toHaveBeenCalled()
  })

  it('keeps the in-app fullscreen when the browser has no Fullscreen API', () => {
    rootApi.requestFullscreen = undefined
    const { isFullscreen, enable } = useFullscreen()

    enable()

    expect(isFullscreen.value).toBe(true)
  })

  it('keeps the in-app fullscreen when the browser denies the request', async () => {
    requestFullscreen.mockReturnValue(Promise.reject(new Error('denied')))
    const { isFullscreen, enable } = useFullscreen()

    enable()
    await Promise.resolve()

    expect(isFullscreen.value).toBe(true)
  })

  it('leaves browser fullscreen when disabled', () => {
    const { enable, disable } = useFullscreen()
    enable()
    fullscreenElement = root

    disable()

    expect(exitFullscreen).toHaveBeenCalledOnce()
  })

  it('does not call exit when the page is not in browser fullscreen', () => {
    useFullscreen().disable()

    expect(exitFullscreen).not.toHaveBeenCalled()
  })

  it('toggle enters and then leaves browser fullscreen', () => {
    const { toggle } = useFullscreen()

    toggle()
    expect(requestFullscreen).toHaveBeenCalledOnce()

    fullscreenElement = root
    toggle()
    expect(exitFullscreen).toHaveBeenCalledOnce()
  })
})

describe('useDocumentFullscreenSync', () => {
  async function mountSync() {
    const TestComponent = defineComponent({
      setup() {
        useDocumentFullscreenSync()
        return () => h('div')
      },
    })

    return mountSuspended(TestComponent)
  }

  it('turns the reader fullscreen off when the browser leaves it (Esc, F11)', async () => {
    const wrapper = await mountSync()
    const { isFullscreen, enable } = useFullscreen()
    enable()
    browserSetsFullscreen(root)

    browserSetsFullscreen(null)

    expect(isFullscreen.value).toBe(false)
    wrapper.unmount()
  })

  it('keeps the reader fullscreen when the browser enters it', async () => {
    const wrapper = await mountSync()
    const { isFullscreen, enable } = useFullscreen()
    enable()

    browserSetsFullscreen(root)

    expect(isFullscreen.value).toBe(true)
    wrapper.unmount()
  })

  it('stops following the browser after unmount', async () => {
    const wrapper = await mountSync()
    const { isFullscreen, enable } = useFullscreen()
    wrapper.unmount()
    enable()

    browserSetsFullscreen(null)

    expect(isFullscreen.value).toBe(true)
  })
})
