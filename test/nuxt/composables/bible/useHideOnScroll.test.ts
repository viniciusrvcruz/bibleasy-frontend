import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref, type Ref } from 'vue'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import {
  HIDE_ON_SCROLL_A11Y_SELECTOR,
  MORE_MENU_TOGGLE_ID,
  READER_CHROME_HIDDEN_CLASS,
  READER_LAYOUT_EXPANDED_CLASS,
  resetHideOnScrollState,
  useHideOnScroll,
} from '~/composables/bible/useHideOnScroll'
import { HIDE_ON_SCROLL_DOWN_DELTA, HIDE_ON_SCROLL_TOP_THRESHOLD } from '~/utils/bible/hideOnScroll'
import { useFullscreen } from '~/composables/bible/useBibleFullscreen'

type MountedState = {
  areHeadersVisible: Ref<boolean>
  reset: () => void
  container: HTMLElement
}

let fakeNow = 1_000

function createScrollContainer() {
  const container = document.createElement('div')
  Object.defineProperty(container, 'scrollHeight', { value: 2000, configurable: true })
  Object.defineProperty(container, 'clientHeight', { value: 400, configurable: true })
  container.scrollTop = 0
  document.body.appendChild(container)
  return container
}

function nextFrame() {
  return new Promise<void>(resolve => requestAnimationFrame(() => resolve()))
}

/** Raw scroll event: what the browser fires, user-driven or from scroll anchoring. */
function fireScroll(container: HTMLElement, scrollTop: number) {
  container.scrollTop = scrollTop
  container.dispatchEvent(new Event('scroll'))
}

/** A user scroll, then the frames a real browser takes to settle the layout. */
async function dispatchScroll(container: HTMLElement, scrollTop: number) {
  fireScroll(container, scrollTop)
  await nextFrame()
  await nextFrame()
}

async function mountHideOnScroll(container = createScrollContainer()) {
  const state = {} as MountedState
  let wrapper: Awaited<ReturnType<typeof mountSuspended>> | undefined

  const TestComponent = defineComponent({
    setup() {
      const containerRef = ref(container)
      const { areHeadersVisible, reset } = useHideOnScroll(containerRef)

      state.areHeadersVisible = areHeadersVisible
      state.reset = reset
      state.container = container

      return () => h('div')
    },
  })

  wrapper = await mountSuspended(TestComponent)
  await nextTick()

  return {
    ...state,
    unmount: () => {
      wrapper?.unmount()
      container.remove()
    },
  }
}

describe('useHideOnScroll', () => {
  beforeEach(() => {
    fakeNow = 1_000
    vi.spyOn(performance, 'now').mockImplementation(() => fakeNow)
  })

  afterEach(() => {
    vi.restoreAllMocks()
    resetHideOnScrollState()
    useFullscreen().disable()
    document.documentElement.classList.remove(READER_CHROME_HIDDEN_CLASS)
    document.documentElement.classList.remove(READER_LAYOUT_EXPANDED_CLASS)
    document.getElementById(MORE_MENU_TOGGLE_ID)?.remove()
    document.querySelectorAll(HIDE_ON_SCROLL_A11Y_SELECTOR).forEach(node => node.remove())
  })

  function mountChromeElements() {
    const appHeader = document.createElement('div')
    appHeader.className = 'hide-on-scroll-app-header'
    const chapterHeader = document.createElement('div')
    chapterHeader.className = 'hide-on-scroll-chapter-header'
    document.body.append(appHeader, chapterHeader)
    return { appHeader, chapterHeader }
  }

  it('hides headers when the chapter container scrolls down past the tolerance', async () => {
    const mounted = await mountHideOnScroll()

    fakeNow += 16
    await dispatchScroll(
      mounted.container,
      HIDE_ON_SCROLL_TOP_THRESHOLD + 1 + HIDE_ON_SCROLL_DOWN_DELTA,
    )

    expect(mounted.areHeadersVisible.value).toBe(false)
    expect(document.documentElement.classList.contains(READER_CHROME_HIDDEN_CLASS)).toBe(true)
    expect(document.documentElement.classList.contains(READER_LAYOUT_EXPANDED_CLASS)).toBe(true)

    mounted.unmount()
  })

  it('marks slid-away headers as aria-hidden and inert', async () => {
    const { appHeader, chapterHeader } = mountChromeElements()
    const mounted = await mountHideOnScroll()

    fakeNow += 16
    await dispatchScroll(
      mounted.container,
      HIDE_ON_SCROLL_TOP_THRESHOLD + 1 + HIDE_ON_SCROLL_DOWN_DELTA,
    )

    expect(appHeader.getAttribute('aria-hidden')).toBe('true')
    expect(chapterHeader.getAttribute('aria-hidden')).toBe('true')
    expect(appHeader.inert).toBe(true)
    expect(chapterHeader.inert).toBe(true)

    fakeNow += 16
    await dispatchScroll(mounted.container, 0)

    expect(appHeader.hasAttribute('aria-hidden')).toBe(false)
    expect(chapterHeader.hasAttribute('aria-hidden')).toBe(false)
    expect(appHeader.inert).toBe(false)
    expect(chapterHeader.inert).toBe(false)

    mounted.unmount()
  })

  it('shows headers when scrolling back to the top', async () => {
    const mounted = await mountHideOnScroll()

    fakeNow += 16
    await dispatchScroll(
      mounted.container,
      HIDE_ON_SCROLL_TOP_THRESHOLD + 1 + HIDE_ON_SCROLL_DOWN_DELTA,
    )
    expect(mounted.areHeadersVisible.value).toBe(false)

    fakeNow += 16
    await dispatchScroll(mounted.container, 0)

    expect(mounted.areHeadersVisible.value).toBe(true)
    expect(document.documentElement.classList.contains(READER_CHROME_HIDDEN_CLASS)).toBe(false)

    mounted.unmount()
  })

  it('reset forces headers visible without unbinding', async () => {
    const mounted = await mountHideOnScroll()

    fakeNow += 16
    await dispatchScroll(
      mounted.container,
      HIDE_ON_SCROLL_TOP_THRESHOLD + 1 + HIDE_ON_SCROLL_DOWN_DELTA,
    )
    expect(mounted.areHeadersVisible.value).toBe(false)

    mounted.reset()

    expect(mounted.areHeadersVisible.value).toBe(true)

    fakeNow += 16
    await dispatchScroll(
      mounted.container,
      HIDE_ON_SCROLL_TOP_THRESHOLD + 1 + HIDE_ON_SCROLL_DOWN_DELTA + 40,
    )
    expect(mounted.areHeadersVisible.value).toBe(false)

    mounted.unmount()
  })

  it('restores visibility when the reader unmounts', async () => {
    const mounted = await mountHideOnScroll()

    fakeNow += 16
    await dispatchScroll(
      mounted.container,
      HIDE_ON_SCROLL_TOP_THRESHOLD + 1 + HIDE_ON_SCROLL_DOWN_DELTA,
    )
    expect(mounted.areHeadersVisible.value).toBe(false)

    mounted.unmount()
    await nextTick()

    expect(document.documentElement.classList.contains(READER_CHROME_HIDDEN_CLASS)).toBe(false)
  })

  it('does not hide while the "Mais" menu sheet is open', async () => {
    const moreMenu = document.createElement('input')
    moreMenu.type = 'checkbox'
    moreMenu.id = MORE_MENU_TOGGLE_ID
    moreMenu.checked = true
    document.body.appendChild(moreMenu)

    const mounted = await mountHideOnScroll()

    fakeNow += 16
    await dispatchScroll(
      mounted.container,
      HIDE_ON_SCROLL_TOP_THRESHOLD + 1 + HIDE_ON_SCROLL_DOWN_DELTA,
    )

    expect(mounted.areHeadersVisible.value).toBe(true)

    mounted.unmount()
  })

  // happy-dom has no Popover API, so the open state is simulated through `matches`.
  function mountPopover(parent: HTMLElement, state: 'open' | 'closed' | 'unsupported') {
    const popover = document.createElement('div')
    popover.setAttribute('popover', 'auto')
    vi.spyOn(popover, 'matches').mockImplementation((selector: string) => {
      if (selector !== ':popover-open') return false
      if (state === 'unsupported') throw new SyntaxError(`'${selector}' is not a valid selector`)
      return state === 'open'
    })
    parent.appendChild(popover)
    return popover
  }

  const scrollDownPastTolerance = async (container: HTMLElement, from = 0) => {
    fakeNow += 16
    await dispatchScroll(container, from + HIDE_ON_SCROLL_TOP_THRESHOLD + 1 + HIDE_ON_SCROLL_DOWN_DELTA)
  }

  it('does not hide while a popover in the chrome is open', async () => {
    const { chapterHeader } = mountChromeElements()
    mountPopover(chapterHeader, 'open')
    const mounted = await mountHideOnScroll()

    await scrollDownPastTolerance(mounted.container)

    expect(mounted.areHeadersVisible.value).toBe(true)
    expect(chapterHeader.inert).toBe(false)

    mounted.unmount()
  })

  it('tracks the scroll while the chrome popover is open, so closing it does not hide on the next nudge', async () => {
    const { chapterHeader } = mountChromeElements()
    const popover = mountPopover(chapterHeader, 'open')
    const mounted = await mountHideOnScroll()

    // Reflow from a font change: scroll anchoring jumps the container down.
    await scrollDownPastTolerance(mounted.container, 200)
    const anchoredTop = mounted.container.scrollTop

    popover.remove()
    mountPopover(chapterHeader, 'closed')

    fakeNow += 16
    await dispatchScroll(mounted.container, anchoredTop + HIDE_ON_SCROLL_DOWN_DELTA - 1)

    expect(mounted.areHeadersVisible.value).toBe(true)

    mounted.unmount()
  })

  it('only looks for open popovers when about to hide, not on every scroll', async () => {
    const { chapterHeader } = mountChromeElements()
    mountPopover(chapterHeader, 'closed')
    const mounted = await mountHideOnScroll()
    const querySpy = vi.spyOn(document, 'querySelectorAll')
    const popoverQueries = () =>
      querySpy.mock.calls.filter(([selector]) => String(selector).includes('[popover]')).length

    // Near the top, then a small move past it: neither is a hide decision.
    fakeNow += 16
    await dispatchScroll(mounted.container, HIDE_ON_SCROLL_TOP_THRESHOLD - 6)
    fakeNow += 16
    await dispatchScroll(mounted.container, HIDE_ON_SCROLL_TOP_THRESHOLD + 4)

    expect(mounted.areHeadersVisible.value).toBe(true)

    expect(popoverQueries()).toBe(0)

    await scrollDownPastTolerance(mounted.container)

    expect(popoverQueries()).toBe(1)

    mounted.unmount()
  })

  it('still hides when the chrome popover is closed', async () => {
    const { chapterHeader } = mountChromeElements()
    mountPopover(chapterHeader, 'closed')
    const mounted = await mountHideOnScroll()

    await scrollDownPastTolerance(mounted.container)

    expect(mounted.areHeadersVisible.value).toBe(false)

    mounted.unmount()
  })

  it('ignores open popovers outside the chrome', async () => {
    mountChromeElements()
    const outside = document.createElement('div')
    document.body.appendChild(outside)
    mountPopover(outside, 'open')
    const mounted = await mountHideOnScroll()

    await scrollDownPastTolerance(mounted.container)

    expect(mounted.areHeadersVisible.value).toBe(false)

    outside.remove()
    mounted.unmount()
  })

  it('keeps hiding on browsers without :popover-open', async () => {
    const { chapterHeader } = mountChromeElements()
    mountPopover(chapterHeader, 'unsupported')
    const mounted = await mountHideOnScroll()

    await scrollDownPastTolerance(mounted.container)

    expect(mounted.areHeadersVisible.value).toBe(false)

    mounted.unmount()
  })

  it('keeps headers visible after closing the "Mais" menu sheet without a new scroll', async () => {
    const moreMenu = document.createElement('input')
    moreMenu.type = 'checkbox'
    moreMenu.id = MORE_MENU_TOGGLE_ID
    moreMenu.checked = true
    document.body.appendChild(moreMenu)

    const mounted = await mountHideOnScroll()

    fakeNow += 16
    await dispatchScroll(
      mounted.container,
      HIDE_ON_SCROLL_TOP_THRESHOLD + 1 + HIDE_ON_SCROLL_DOWN_DELTA,
    )
    expect(mounted.areHeadersVisible.value).toBe(true)

    // Current behavior: closing the sheet does not re-evaluate scroll position.
    moreMenu.checked = false
    moreMenu.dispatchEvent(new Event('change'))

    expect(mounted.areHeadersVisible.value).toBe(true)
    expect(document.documentElement.classList.contains(READER_CHROME_HIDDEN_CLASS)).toBe(false)

    mounted.unmount()
  })

  it('keeps headers visible while fullscreen even if the container scrolls', async () => {
    const mounted = await mountHideOnScroll()
    useFullscreen().enable()

    fakeNow += 16
    await dispatchScroll(
      mounted.container,
      HIDE_ON_SCROLL_TOP_THRESHOLD + 1 + HIDE_ON_SCROLL_DOWN_DELTA,
    )

    expect(mounted.areHeadersVisible.value).toBe(true)

    mounted.unmount()
  })

  it('keeps headers visible after leaving fullscreen even if layout reflow scrolls down', async () => {
    const mounted = await mountHideOnScroll()
    useFullscreen().enable()
    await nextTick()

    fakeNow += 16
    await dispatchScroll(mounted.container, 400)
    expect(mounted.areHeadersVisible.value).toBe(true)

    useFullscreen().disable()
    await nextTick()

    // Simulate the scroll event layout reflow often fires when exiting fullscreen
    // (clientHeight shrinks). Baseline was reset, so a small down delta must not hide.
    fakeNow += 16
    await dispatchScroll(
      mounted.container,
      400 + HIDE_ON_SCROLL_DOWN_DELTA - 1,
    )

    expect(mounted.areHeadersVisible.value).toBe(true)
    expect(document.documentElement.classList.contains(READER_CHROME_HIDDEN_CLASS)).toBe(false)

    mounted.unmount()
  })

  it('keeps headers visible when hide-on-scroll is disabled even if the container scrolls', async () => {
    const mounted = await mountHideOnScroll()
    const { enabled } = useHideOnScroll()
    enabled.value = false

    await dispatchScroll(
      mounted.container,
      HIDE_ON_SCROLL_TOP_THRESHOLD + 1 + HIDE_ON_SCROLL_DOWN_DELTA,
    )

    expect(mounted.areHeadersVisible.value).toBe(true)
    expect(document.documentElement.classList.contains(READER_CHROME_HIDDEN_CLASS)).toBe(false)

    mounted.unmount()
  })

  it('forces headers visible when hide-on-scroll is turned off after they were hidden', async () => {
    const mounted = await mountHideOnScroll()

    await dispatchScroll(
      mounted.container,
      HIDE_ON_SCROLL_TOP_THRESHOLD + 1 + HIDE_ON_SCROLL_DOWN_DELTA,
    )
    expect(mounted.areHeadersVisible.value).toBe(false)

    const { enabled } = useHideOnScroll()
    enabled.value = false
    await nextTick()

    expect(mounted.areHeadersVisible.value).toBe(true)
    expect(document.documentElement.classList.contains(READER_CHROME_HIDDEN_CLASS)).toBe(false)

    mounted.unmount()
  })

  it('resumes hide-on-scroll after it is turned back on', async () => {
    const mounted = await mountHideOnScroll()
    const { enabled } = useHideOnScroll()
    enabled.value = false

    await dispatchScroll(
      mounted.container,
      HIDE_ON_SCROLL_TOP_THRESHOLD + 1 + HIDE_ON_SCROLL_DOWN_DELTA,
    )
    expect(mounted.areHeadersVisible.value).toBe(true)

    enabled.value = true
    await nextTick()

    await dispatchScroll(
      mounted.container,
      HIDE_ON_SCROLL_TOP_THRESHOLD + 1 + HIDE_ON_SCROLL_DOWN_DELTA + 40,
    )

    expect(mounted.areHeadersVisible.value).toBe(false)

    mounted.unmount()
  })

  it('defaults to hide-on-scroll enabled', async () => {
    const mounted = await mountHideOnScroll()
    const { enabled } = useHideOnScroll()

    expect(enabled.value).toBe(true)

    mounted.unmount()
  })

  it('shows chrome when the chapter container reaches the bottom', async () => {
    const mounted = await mountHideOnScroll()

    fakeNow += 16
    await dispatchScroll(
      mounted.container,
      HIDE_ON_SCROLL_TOP_THRESHOLD + 1 + HIDE_ON_SCROLL_DOWN_DELTA,
    )
    expect(mounted.areHeadersVisible.value).toBe(false)
    expect(document.documentElement.classList.contains(READER_LAYOUT_EXPANDED_CLASS)).toBe(true)

    // scrollHeight 2000, clientHeight 400 → maxScroll 1600
    fakeNow += 16
    await dispatchScroll(mounted.container, 1600)

    expect(mounted.areHeadersVisible.value).toBe(true)
    expect(document.documentElement.classList.contains(READER_CHROME_HIDDEN_CLASS)).toBe(false)
    // Restore header offset at the bottom so the scroller only covers chapter text.
    expect(document.documentElement.classList.contains(READER_LAYOUT_EXPANDED_CLASS)).toBe(false)

    mounted.unmount()
  })

  it('restores layout on a fast upward flick', async () => {
    const mounted = await mountHideOnScroll()

    fakeNow += 16
    await dispatchScroll(mounted.container, 200)
    expect(mounted.areHeadersVisible.value).toBe(false)
    expect(document.documentElement.classList.contains(READER_LAYOUT_EXPANDED_CLASS)).toBe(true)

    // 40px / 16ms = 2.5 px/ms → above velocity threshold
    fakeNow += 16
    await dispatchScroll(mounted.container, 160)

    expect(mounted.areHeadersVisible.value).toBe(true)
    expect(document.documentElement.classList.contains(READER_LAYOUT_EXPANDED_CLASS)).toBe(false)

    mounted.unmount()
  })

  it('ignores the scroll anchoring echo of its own toggle, so the chrome does not shake', async () => {
    const mounted = await mountHideOnScroll()

    fakeNow += 16
    fireScroll(mounted.container, 200)
    expect(mounted.areHeadersVisible.value).toBe(false)

    // A layout change above the text makes the browser pull scrollTop back:
    // 28px in 16ms would read as a fast flick.
    fakeNow += 16
    fireScroll(mounted.container, 172)

    expect(mounted.areHeadersVisible.value).toBe(false)

    mounted.unmount()
  })

  it('measures the next scroll from where the layout settled, not from before the echo', async () => {
    const mounted = await mountHideOnScroll()

    fakeNow += 16
    fireScroll(mounted.container, 200)
    fireScroll(mounted.container, 172)
    await nextFrame()
    await nextFrame()

    // From the settled 172 this is an 8px nudge down; measured from the stale
    // 200 it would be a 20px flick up and bring the chrome back.
    fakeNow += 16
    await dispatchScroll(mounted.container, 180)

    expect(mounted.areHeadersVisible.value).toBe(false)

    mounted.unmount()
  })

  it('does not restore layout on a slow upward reading adjustment', async () => {
    const mounted = await mountHideOnScroll()

    fakeNow += 16
    await dispatchScroll(mounted.container, 300)
    expect(mounted.areHeadersVisible.value).toBe(false)

    // 100px / 200ms = 0.5 px/ms → below velocity threshold
    fakeNow += 200
    await dispatchScroll(mounted.container, 200)

    expect(mounted.areHeadersVisible.value).toBe(false)
    expect(document.documentElement.classList.contains(READER_LAYOUT_EXPANDED_CLASS)).toBe(true)

    mounted.unmount()
  })

  it('does not show chrome when only near the bottom', async () => {
    const mounted = await mountHideOnScroll()

    fakeNow += 16
    await dispatchScroll(
      mounted.container,
      HIDE_ON_SCROLL_TOP_THRESHOLD + 1 + HIDE_ON_SCROLL_DOWN_DELTA,
    )
    expect(mounted.areHeadersVisible.value).toBe(false)

    // maxScroll 1600 — 48px away is "near" but not at the end
    fakeNow += 16
    await dispatchScroll(mounted.container, 1552)

    expect(mounted.areHeadersVisible.value).toBe(false)

    mounted.unmount()
  })
})
