import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, shallowRef } from 'vue'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { useBottomSheetExpansion } from '~/composables/bible/useBottomSheetExpansion'

// 800px viewport: 368px collapsed (23rem), 736px expanded (100dvh - 4rem).
const VIEWPORT_HEIGHT = 800

const mounted: Array<{ unmount: () => void }> = []

async function mountExpansion(panelHeight = 368) {
  const panel = document.createElement('div')
  vi.spyOn(panel, 'getBoundingClientRect').mockReturnValue({ height: panelHeight } as DOMRect)
  const panelRef = shallowRef<HTMLElement | null>(panel)
  let result!: ReturnType<typeof useBottomSheetExpansion>

  const Host = defineComponent({
    setup() {
      result = useBottomSheetExpansion(panelRef)
      return () => h('div')
    },
  })

  mounted.push(await mountSuspended(Host))

  return result
}

function pointer(type: string, clientY: number, pointerId = 1) {
  return new PointerEvent(type, { clientY, pointerId })
}

function dragHandle(sheet: ReturnType<typeof useBottomSheetExpansion>, fromY: number, toY: number) {
  sheet.onPointerDown(pointer('pointerdown', fromY))
  sheet.onPointerMove(pointer('pointermove', toY))
  sheet.onPointerUp(pointer('pointerup', toY))
  // The browser still fires a click at the end of a drag.
  sheet.toggle()
}

describe('useBottomSheetExpansion', () => {
  beforeEach(() => {
    vi.spyOn(window, 'innerHeight', 'get').mockReturnValue(VIEWPORT_HEIGHT)
  })

  afterEach(() => {
    mounted.splice(0).forEach(wrapper => wrapper.unmount())
    vi.restoreAllMocks()
  })

  it('starts collapsed', async () => {
    const sheet = await mountExpansion()

    expect(sheet.isExpanded.value).toBe(false)
  })

  it('expands and collapses on tap', async () => {
    const sheet = await mountExpansion()

    sheet.toggle()
    expect(sheet.isExpanded.value).toBe(true)

    sheet.toggle()
    expect(sheet.isExpanded.value).toBe(false)
  })

  it('treats a press that barely moves as a tap', async () => {
    const sheet = await mountExpansion()

    sheet.onPointerDown(pointer('pointerdown', 500))
    sheet.onPointerMove(pointer('pointermove', 497))
    sheet.onPointerUp(pointer('pointerup', 497))
    sheet.toggle()

    expect(sheet.dragHeight.value).toBeNull()
    expect(sheet.isExpanded.value).toBe(true)
  })

  it('follows the finger while dragging, within the two heights', async () => {
    const sheet = await mountExpansion()

    sheet.onPointerDown(pointer('pointerdown', 500))
    sheet.onPointerMove(pointer('pointermove', 400))
    expect(sheet.dragHeight.value).toBe(468)

    sheet.onPointerMove(pointer('pointermove', 0))
    expect(sheet.dragHeight.value).toBe(736)

    sheet.onPointerMove(pointer('pointermove', 700))
    expect(sheet.dragHeight.value).toBe(368)
  })

  it('collapses to half the screen when the screen is short', async () => {
    vi.spyOn(window, 'innerHeight', 'get').mockReturnValue(600)
    const sheet = await mountExpansion(300)

    sheet.onPointerDown(pointer('pointerdown', 300))
    sheet.onPointerMove(pointer('pointermove', 500))

    expect(sheet.dragHeight.value).toBe(300)
  })

  it('expands when released closer to the expanded height', async () => {
    const sheet = await mountExpansion()

    dragHandle(sheet, 500, 300)

    expect(sheet.isExpanded.value).toBe(true)
    expect(sheet.dragHeight.value).toBeNull()
  })

  it('collapses back when released closer to the collapsed height', async () => {
    const sheet = await mountExpansion()

    dragHandle(sheet, 500, 400)

    expect(sheet.isExpanded.value).toBe(false)
  })

  it('collapses when dragged down from expanded', async () => {
    const sheet = await mountExpansion(736)
    sheet.toggle()

    dragHandle(sheet, 100, 400)

    expect(sheet.isExpanded.value).toBe(false)
  })

  it('takes the next tap after a drag as a tap again', async () => {
    const sheet = await mountExpansion()
    dragHandle(sheet, 500, 300)

    sheet.toggle()

    expect(sheet.isExpanded.value).toBe(false)
  })

  it('ignores another pointer while dragging', async () => {
    const sheet = await mountExpansion()

    sheet.onPointerDown(pointer('pointerdown', 500, 1))
    sheet.onPointerMove(pointer('pointermove', 100, 2))
    sheet.onPointerUp(pointer('pointerup', 100, 2))

    expect(sheet.dragHeight.value).toBeNull()
    expect(sheet.isExpanded.value).toBe(false)
  })
})
