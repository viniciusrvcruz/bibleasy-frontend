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
let animations: Array<{ finished: Promise<unknown> }> = []

async function mountExpansion(
  { height = COLLAPSED, enabled = () => true }: { height?: number, enabled?: () => boolean } = {},
) {
  const panel = document.createElement('div')
  vi.spyOn(panel, 'getBoundingClientRect').mockImplementation(() => ({ top: window.innerHeight - height }) as DOMRect)
  panel.getAnimations = () => animations as Animation[]
  const panelRef = shallowRef<HTMLElement | null>(panel)
  const content = document.createElement('div')
  panel.append(content)
  let result!: ReturnType<typeof useBottomSheetExpansion>

  const Host = defineComponent({
    setup() {
      result = useBottomSheetExpansion(panelRef, { scrollArea: shallowRef(content), enabled, onDismiss })
      return () => h('div')
    },
  })

  mounted.push(await mountSuspended(Host))
  if (height === EXPANDED) await result.toggle()

  return { ...result, panel, content }
}

function offset({ panel }: { panel: HTMLElement }) {
  const translate = panel.style.getPropertyValue('translate')
  return translate ? parseFloat(translate.split(' ')[1]!) : null
}

function pendingAnimation() {
  let finish!: () => void
  animations = [{ finished: new Promise<void>((resolve) => { finish = resolve }) }]
  return finish
}

function pointer(type: string, clientY: number, init: PointerEventInit = {}) {
  const event = new PointerEvent(type, { clientY, pointerId: 1, isPrimary: true, ...init })
  Object.defineProperty(event, 'timeStamp', { value: now })
  return event
}

function drag(sheet: Pick<ReturnType<typeof useBottomSheetExpansion>, 'onPointerDown' | 'onPointerMove' | 'onPointerUp'>, fromY: number, toY: number, duration = SLOW_MS) {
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
    animations = []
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

    await sheet.toggle()
    expect(sheet.isExpanded.value).toBe(true)

    await sheet.toggle()
    expect(sheet.isExpanded.value).toBe(false)
  })

  it('slides from where it is when toggled, and rests once the transition ends', async () => {
    const finish = pendingAnimation()
    const sheet = await mountExpansion()

    const toggled = sheet.toggle()
    expect(sheet.phase.value).toBe('dragging')
    expect(offset(sheet)).toBe(EXPANDED - COLLAPSED)

    await nextTick()
    await nextTick()
    expect(sheet.phase.value).toBe('settling')
    expect(offset(sheet)).toBe(0)

    finish()
    await toggled
    expect(sheet.phase.value).toBe('resting')
    expect(offset(sheet)).toBeNull()
  })

  it('stays in the last state when toggled again before the transition ends', async () => {
    const finishFirst = pendingAnimation()
    const sheet = await mountExpansion()
    const first = sheet.toggle()
    await nextTick()
    await nextTick()

    const finishSecond = pendingAnimation()
    const second = sheet.toggle()
    finishFirst()
    await first
    expect(sheet.phase.value).toBe('settling')
    expect(offset(sheet)).toBe(EXPANDED - COLLAPSED)

    finishSecond()
    await second
    expect(sheet.phase.value).toBe('resting')
    expect(sheet.isExpanded.value).toBe(false)
  })

  it('can be grabbed again before the transition ends', async () => {
    const finish = pendingAnimation()
    const sheet = await mountExpansion()
    const released = drag(sheet, 500, 380)
    await nextTick()

    sheet.onPointerDown(pointer('pointerdown', 500))
    sheet.onPointerMove(pointer('pointermove', 450))
    finish()
    await released

    expect(sheet.phase.value).toBe('dragging')
    expect(offset(sheet)).toBe(EXPANDED - COLLAPSED - 50)
  })

  it('follows the finger while dragging, down to nothing and up to the expanded height', async () => {
    const sheet = await mountExpansion()

    sheet.onPointerDown(pointer('pointerdown', 500))
    sheet.onPointerMove(pointer('pointermove', 400))
    expect(offset(sheet)).toBe(EXPANDED - 436)
    expect(sheet.phase.value).toBe('dragging')

    sheet.onPointerMove(pointer('pointermove', 0))
    expect(offset(sheet)).toBe(0)

    sheet.onPointerMove(pointer('pointermove', 600))
    expect(offset(sheet)).toBe(EXPANDED - 236)

    sheet.onPointerMove(pointer('pointermove', 900))
    expect(offset(sheet)).toBe(EXPANDED)
  })

  it('expands on a drag up', async () => {
    const sheet = await mountExpansion()

    await drag(sheet, 500, 380)

    expect(sheet.isExpanded.value).toBe(true)
    expect(sheet.phase.value).toBe('resting')
    expect(offset(sheet)).toBeNull()
    expect(onDismiss).not.toHaveBeenCalled()
  })

  it('goes back to the normal height on a drag down from expanded, without dismissing', async () => {
    const sheet = await mountExpansion({ height: EXPANDED })

    await drag(sheet, 100, 400)

    expect(sheet.isExpanded.value).toBe(false)
    expect(offset(sheet)).toBeNull()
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

  it('leaves from where it was released', async () => {
    const sheet = await mountExpansion()

    await drag(sheet, 500, 600)

    expect(onDismiss).toHaveBeenCalledOnce()
    expect(offset(sheet)).toBe(EXPANDED - 236)
    expect(sheet.phase.value).toBe('dragging')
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
    expect(offset(sheet)).toBe(0)
    sheet.onPointerMove(pointer('pointermove', 700))
    expect(offset(sheet)).toBe(704 - 400)
    await sheet.onPointerCancel(pointer('pointercancel', 700))

    // Released at 350px: below the real 400px, but above the 336px of a 16px root.
    now += SLOW_MS
    await drag(sheet, 500, 550, 80)

    expect(onDismiss).toHaveBeenCalledOnce()
  })

  it('goes back to where it was when the browser cancels the gesture', async () => {
    const sheet = await mountExpansion()

    sheet.onPointerDown(pointer('pointerdown', 500))
    sheet.onPointerMove(pointer('pointermove', 700))
    await sheet.onPointerCancel(pointer('pointercancel', 700))

    expect(offset(sheet)).toBeNull()
    expect(sheet.phase.value).toBe('resting')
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

    expect(offset(sheet)).toBeNull()
  })

  it('does not drag while disabled', async () => {
    const sheet = await mountExpansion({ enabled: () => false })

    await drag(sheet, 500, 300)

    expect(offset(sheet)).toBeNull()
    expect(sheet.isExpanded.value).toBe(false)
  })

  it('ignores another pointer while dragging', async () => {
    const sheet = await mountExpansion()

    sheet.onPointerDown(pointer('pointerdown', 500))
    sheet.onPointerMove(pointer('pointermove', 100, { pointerId: 2 }))
    await sheet.onPointerUp(pointer('pointerup', 100, { pointerId: 2 }))
    sheet.onPointerCancel(pointer('pointercancel', 100, { pointerId: 2 }))
    expect(offset(sheet)).toBeNull()

    sheet.onPointerMove(pointer('pointermove', 400))
    expect(offset(sheet)).toBe(EXPANDED - 436)
  })

  it.each([
    ['cancels the touch while dragging, so it does not end as a scroll fling', 400, true],
    ['leaves the touch of a tap alone', 497, false],
  ])('%s', async (_, toY, prevented) => {
    const sheet = await mountExpansion()
    sheet.onPointerDown(pointer('pointerdown', 500))
    sheet.onPointerMove(pointer('pointermove', toY))

    const touch = new Event('touchmove', { cancelable: true }) as TouchEvent
    sheet.onTouchMove(touch)

    expect(touch.defaultPrevented).toBe(prevented)
  })

  describe('touches on the scrolling content', () => {
    type Sheet = Awaited<ReturnType<typeof mountExpansion>>

    function press({ onPointerDown, content }: Sheet, init: PointerEventInit = {}, target: Element = content) {
      const event = pointer('pointerdown', 500, { clientX: 100, pointerType: 'touch', ...init })
      Object.defineProperty(event, 'target', { value: target })
      onPointerDown(event)
    }

    function move(sheet: Sheet, moveY: number, moveX = 0) {
      now += SLOW_MS
      sheet.onPointerMove(pointer('pointermove', 500 + moveY, { clientX: 100 + moveX, pointerType: 'touch' }))
      const touch = new Event('touchmove', { cancelable: true }) as TouchEvent
      sheet.onTouchMove(touch)
      return touch.defaultPrevented
    }

    it('leaves the touch of a slightly shaky tap alone, so its click still happens', async () => {
      const sheet = await mountExpansion()

      press(sheet)
      expect(move(sheet, 3)).toBe(false)
      await sheet.onPointerUp(pointer('pointerup', 503))

      const tap = click(1)
      sheet.onClickCapture(tap)
      expect(offset(sheet)).toBeNull()
      expect(tap.stopPropagation).not.toHaveBeenCalled()
    })

    it('dismisses on a drag down, without letting the browser reload the page', async () => {
      const sheet = await mountExpansion()

      press(sheet)
      expect(move(sheet, 100)).toBe(true)
      await sheet.onPointerUp(pointer('pointerup', 600))

      expect(onDismiss).toHaveBeenCalledOnce()
    })

    describe('from an image that a new list removes from the page', () => {
      function touch(target: Element) {
        const event = new Event('touchmove', { cancelable: true, bubbles: true })
        target.dispatchEvent(event)
        return event.defaultPrevented
      }

      async function pressImage() {
        const sheet = await mountExpansion()
        const image = document.createElement('img')
        sheet.content.append(image)
        press(sheet, {}, image)
        return { sheet, image }
      }

      it('keeps cancelling the touch until the finger lifts', async () => {
        const { sheet, image } = await pressImage()
        expect(touch(image)).toBe(false)

        move(sheet, 20)
        image.remove()
        expect(touch(image)).toBe(true)

        await sheet.onPointerUp(pointer('pointerup', 520))
        expect(touch(image)).toBe(false)
      })

      it.each<[string, (sheet: Sheet) => unknown]>([
        ['the drag ends', sheet => sheet.onPointerUp(pointer('pointerup', 520))],
        ['the browser cancels the gesture', sheet => sheet.onPointerCancel(pointer('pointercancel', 520))],
        ['the browser takes a sideways drag', sheet => move(sheet, 0, 60) || move(sheet, 10, 60)],
        ['a second finger lands', sheet => press(sheet, { pointerId: 2, isPrimary: false })],
        ['another press starts', sheet => press(sheet)],
        ['the panel unmounts', () => mounted.splice(0).forEach(wrapper => wrapper.unmount())],
      ])('stops listening to it when %s', async (_, end) => {
        const { sheet, image } = await pressImage()
        const removeListener = vi.spyOn(image, 'removeEventListener')

        await end(sheet)

        expect(removeListener).toHaveBeenCalledWith('touchmove', sheet.onTouchMove)
      })
    })

    it('expands on a drag up from the normal height', async () => {
      const sheet = await mountExpansion()

      press(sheet)
      expect(move(sheet, -120)).toBe(true)
      await sheet.onPointerUp(pointer('pointerup', 380))

      expect(sheet.isExpanded.value).toBe(true)
    })

    it('goes back to the normal height on a drag down from expanded, when scrolled to the top', async () => {
      const sheet = await mountExpansion({ height: EXPANDED })

      press(sheet)
      expect(move(sheet, 300)).toBe(true)
      await sheet.onPointerUp(pointer('pointerup', 800))

      expect(sheet.isExpanded.value).toBe(false)
      expect(onDismiss).not.toHaveBeenCalled()
    })

    it.each([
      ['a drag up while expanded', { height: EXPANDED, scrollTop: 0, moveY: -100, moveX: 0 }],
      ['a drag down while the content is scrolled', { height: EXPANDED, scrollTop: 50, moveY: 100, moveX: 0 }],
      ['a sideways drag', { height: COLLAPSED, scrollTop: 0, moveY: 20, moveX: 60 }],
    ])('leaves %s to the browser, until the finger lifts', async (_, { height, scrollTop, moveY, moveX }) => {
      const sheet = await mountExpansion({ height })
      sheet.content.scrollTop = scrollTop

      press(sheet)
      expect(move(sheet, moveY, moveX)).toBe(false)
      sheet.content.scrollTop = 0
      expect(move(sheet, 200)).toBe(false)

      expect(offset(sheet)).toBeNull()
    })

    it('leaves the mouse alone, which scrolls with the wheel and selects text', async () => {
      const sheet = await mountExpansion()

      press(sheet, { pointerType: 'mouse' })
      expect(move(sheet, 100)).toBe(false)

      expect(offset(sheet)).toBeNull()
    })

    it('ignores touches on a modal opened from the content', async () => {
      const sheet = await mountExpansion()
      const dialog = document.createElement('dialog')
      const image = document.createElement('img')
      dialog.append(image)
      sheet.content.append(dialog)

      press(sheet, {}, image)
      expect(move(sheet, 100)).toBe(false)

      expect(offset(sheet)).toBeNull()
    })

    it('lets another finger scroll after a drag has ended', async () => {
      const sheet = await mountExpansion()
      await drag(sheet, 500, 380)

      press(sheet, { pointerId: 2, isPrimary: false })

      expect(move(sheet, -100)).toBe(false)
    })

    it('gives up for a pinch, but not once the sheet is moving', async () => {
      const sheet = await mountExpansion()
      const secondFinger = { pointerId: 2, isPrimary: false }

      press(sheet)
      press(sheet, secondFinger)
      expect(move(sheet, 100)).toBe(false)
      expect(offset(sheet)).toBeNull()

      press(sheet)
      move(sheet, 50)
      press(sheet, secondFinger)
      expect(move(sheet, 100)).toBe(true)
      expect(offset(sheet)).toBe(EXPANDED - 236)
    })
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

      expect(sheet.phase.value).toBe('resting')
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
