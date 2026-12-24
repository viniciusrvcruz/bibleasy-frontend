import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, shallowRef } from 'vue'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { useBottomSheetExpansion } from '~/composables/bible/useBottomSheetExpansion'

// 800px viewport: 336px collapsed (21rem), 736px expanded (100dvh - 4rem).
const VIEWPORT_HEIGHT = 800
const COLLAPSED = 336
const EXPANDED = 736
const SLOW_MS = 1000

const mounted: Array<{ unmount: () => void }> = []
const onDismiss = vi.fn()

let now = 0

async function mountExpansion(
  { height = COLLAPSED, enabled = () => true }: { height?: number, enabled?: () => boolean } = {},
) {
  const panel = document.createElement('div')
  vi.spyOn(panel, 'getBoundingClientRect').mockReturnValue({ height } as DOMRect)
  const panelRef = shallowRef<HTMLElement | null>(panel)
  let result!: ReturnType<typeof useBottomSheetExpansion>

  const Host = defineComponent({
    setup() {
      result = useBottomSheetExpansion(panelRef, { enabled, onDismiss })
      return () => h('div')
    },
  })

  mounted.push(await mountSuspended(Host))
  if (height === EXPANDED) result.toggle()

  return result
}

function pointer(type: string, clientY: number, init: PointerEventInit = {}) {
  const event = new PointerEvent(type, { clientY, pointerId: 1, isPrimary: true, ...init })
  Object.defineProperty(event, 'timeStamp', { value: now })
  return event
}

function drag(sheet: ReturnType<typeof useBottomSheetExpansion>, fromY: number, toY: number, duration = SLOW_MS) {
  sheet.onPointerDown(pointer('pointerdown', fromY))
  now += duration
  sheet.onPointerMove(pointer('pointermove', toY))
  return sheet.onPointerUp(pointer('pointerup', toY))
}

function click(detail: number) {
  const event = new MouseEvent('click', { detail, cancelable: true })
  vi.spyOn(event, 'stopPropagation')
  return event
}

describe('useBottomSheetExpansion', () => {
  beforeEach(() => {
    now = 1000
    onDismiss.mockReset()
    vi.spyOn(window, 'innerHeight', 'get').mockReturnValue(VIEWPORT_HEIGHT)
  })

  afterEach(() => {
    mounted.splice(0).forEach(wrapper => wrapper.unmount())
    vi.restoreAllMocks()
    document.documentElement.style.fontSize = ''
  })

  it('starts collapsed and toggles', async () => {
    const sheet = await mountExpansion()
    expect(sheet.isExpanded.value).toBe(false)

    sheet.toggle()
    expect(sheet.isExpanded.value).toBe(true)

    sheet.toggle()
    expect(sheet.isExpanded.value).toBe(false)
  })

  it('follows the finger while dragging, down to nothing and up to the expanded height', async () => {
    const sheet = await mountExpansion()

    sheet.onPointerDown(pointer('pointerdown', 500))
    sheet.onPointerMove(pointer('pointermove', 400))
    expect(sheet.dragHeight.value).toBe(436)
    expect(sheet.isDragging.value).toBe(true)

    sheet.onPointerMove(pointer('pointermove', 0))
    expect(sheet.dragHeight.value).toBe(EXPANDED)

    sheet.onPointerMove(pointer('pointermove', 600))
    expect(sheet.dragHeight.value).toBe(236)

    sheet.onPointerMove(pointer('pointermove', 900))
    expect(sheet.dragHeight.value).toBe(0)
  })

  it('expands on a drag up', async () => {
    const sheet = await mountExpansion()

    await drag(sheet, 500, 380)

    expect(sheet.isExpanded.value).toBe(true)
    expect(sheet.isDragging.value).toBe(false)
    expect(sheet.dragHeight.value).toBeNull()
    expect(onDismiss).not.toHaveBeenCalled()
  })

  it('goes back to the normal height on a drag down from expanded, without dismissing', async () => {
    const sheet = await mountExpansion({ height: EXPANDED })

    await drag(sheet, 100, 400)

    expect(sheet.isExpanded.value).toBe(false)
    expect(sheet.dragHeight.value).toBeNull()
    expect(onDismiss).not.toHaveBeenCalled()
  })

  it('dismisses on a drag down from the normal height', async () => {
    const sheet = await mountExpansion()

    await drag(sheet, 500, 600)

    expect(onDismiss).toHaveBeenCalledOnce()
  })

  it('dismisses on a hard flick down from expanded', async () => {
    const sheet = await mountExpansion({ height: EXPANDED })

    await drag(sheet, 100, 340, 80)

    expect(onDismiss).toHaveBeenCalledOnce()
  })

  it('does not take a fast drag that stops before the release for a flick', async () => {
    const sheet = await mountExpansion({ height: EXPANDED })

    sheet.onPointerDown(pointer('pointerdown', 100))
    now += 80
    sheet.onPointerMove(pointer('pointermove', 340))
    now += 300
    await sheet.onPointerUp(pointer('pointerup', 340))

    expect(onDismiss).not.toHaveBeenCalled()
    expect(sheet.isExpanded.value).toBe(false)
  })

  it('leaves from the height it was released at, with its transition back on', async () => {
    const sheet = await mountExpansion()
    onDismiss.mockImplementation(() => {
      expect(sheet.dragHeight.value).toBe(236)
      expect(sheet.isDragging.value).toBe(false)
    })

    const released = drag(sheet, 500, 600)
    expect(onDismiss).not.toHaveBeenCalled()
    await released

    expect(onDismiss).toHaveBeenCalledOnce()
  })

  it('uses half the screen as the normal height when the screen is short', async () => {
    vi.spyOn(window, 'innerHeight', 'get').mockReturnValue(600)
    const sheet = await mountExpansion({ height: 300 })

    // 80px is over a quarter of 300, but not of 336.
    await drag(sheet, 300, 380)

    expect(onDismiss).toHaveBeenCalledOnce()
  })

  it('scales the heights with the root font size, like the rem in the panel classes', async () => {
    document.documentElement.style.fontSize = '24px'
    const sheet = await mountExpansion({ height: 400 })

    sheet.onPointerDown(pointer('pointerdown', 700))
    sheet.onPointerMove(pointer('pointermove', 0))
    expect(sheet.dragHeight.value).toBe(704)
    sheet.onPointerCancel(pointer('pointercancel', 0))

    // Released at 350px: below the real 400px, but above the 336px of a 16px root.
    now += SLOW_MS
    await drag(sheet, 500, 550, 80)

    expect(onDismiss).toHaveBeenCalledOnce()
  })

  it('goes back to where it was when the browser cancels the gesture', async () => {
    const sheet = await mountExpansion()

    sheet.onPointerDown(pointer('pointerdown', 500))
    sheet.onPointerMove(pointer('pointermove', 700))
    sheet.onPointerCancel(pointer('pointercancel', 700))
    await nextTick()

    expect(sheet.dragHeight.value).toBeNull()
    expect(sheet.isDragging.value).toBe(false)
    expect(sheet.isExpanded.value).toBe(false)
    expect(onDismiss).not.toHaveBeenCalled()
  })

  it.each([
    ['a second finger', { isPrimary: false }],
    ['another mouse button', { button: 2 }],
  ])('does not start a drag with %s', async (_, init) => {
    const sheet = await mountExpansion()

    sheet.onPointerDown(pointer('pointerdown', 500, init))
    sheet.onPointerMove(pointer('pointermove', 300, init))

    expect(sheet.dragHeight.value).toBeNull()
  })

  it('does not drag while disabled', async () => {
    const sheet = await mountExpansion({ enabled: () => false })

    await drag(sheet, 500, 300)

    expect(sheet.dragHeight.value).toBeNull()
    expect(sheet.isExpanded.value).toBe(false)
  })

  it('ignores another pointer while dragging', async () => {
    const sheet = await mountExpansion()

    sheet.onPointerDown(pointer('pointerdown', 500))
    sheet.onPointerMove(pointer('pointermove', 100, { pointerId: 2 }))
    await sheet.onPointerUp(pointer('pointerup', 100, { pointerId: 2 }))
    sheet.onPointerCancel(pointer('pointercancel', 100, { pointerId: 2 }))
    expect(sheet.dragHeight.value).toBeNull()

    sheet.onPointerMove(pointer('pointermove', 400))
    expect(sheet.dragHeight.value).toBe(436)
  })

  describe('clicks', () => {
    it('stops the click that ends a drag, and only that one', async () => {
      const sheet = await mountExpansion()
      await drag(sheet, 500, 300)

      const dragEnd = click(1)
      sheet.onClickCapture(dragEnd)
      expect(dragEnd.stopPropagation).toHaveBeenCalledOnce()

      const next = click(1)
      sheet.onClickCapture(next)
      expect(next.stopPropagation).not.toHaveBeenCalled()
    })

    it('lets a press that barely moves through as a tap', async () => {
      const sheet = await mountExpansion()
      await drag(sheet, 500, 497)

      const tap = click(1)
      sheet.onClickCapture(tap)

      expect(sheet.isDragging.value).toBe(false)
      expect(tap.stopPropagation).not.toHaveBeenCalled()
    })

    it('lets a tap through after a touch drag when the sheet was disabled in between', async () => {
      let enabled = true
      const sheet = await mountExpansion({ enabled: () => enabled })
      await drag(sheet, 500, 300)

      enabled = false
      sheet.onPointerDown(pointer('pointerdown', 500))
      const tap = click(1)
      sheet.onClickCapture(tap)

      expect(tap.stopPropagation).not.toHaveBeenCalled()
    })

    it('lets a keyboard click through after a touch drag, which ends without a click', async () => {
      const sheet = await mountExpansion()
      await drag(sheet, 500, 300)

      const enter = click(0)
      sheet.onClickCapture(enter)

      expect(enter.stopPropagation).not.toHaveBeenCalled()
    })
  })
})
