import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { shallowRef } from 'vue'
import { DOUBLE_TAP_MS, IMAGE_ZOOM_MAX, IMAGE_ZOOM_SCALE, useImageZoom } from '~/composables/bible/useImageZoom'

// Container of 1000×800 at the origin, so its center is (500, 400), with the image fitted at 400×800.
function createZoom() {
  const container = document.createElement('div')
  const image = document.createElement('img')
  vi.spyOn(container, 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0, width: 1000, height: 800 } as DOMRect)
  Object.defineProperty(image, 'offsetWidth', { value: 400 })
  Object.defineProperty(image, 'offsetHeight', { value: 800 })

  return useImageZoom(shallowRef(container), shallowRef(image))
}

type Zoom = ReturnType<typeof createZoom>

function pointer(type: string, clientX: number, clientY: number, { pointerType = 'mouse', pointerId = 1 } = {}) {
  return new PointerEvent(type, { clientX, clientY, pointerId, pointerType })
}

const touch = (type: string, clientX: number, clientY: number, pointerId = 1) =>
  pointer(type, clientX, clientY, { pointerType: 'touch', pointerId })

const click = (clientX: number, clientY: number) => new MouseEvent('click', { clientX, clientY })

const wheel = (deltaY: number, clientX = 500, clientY = 400, init: WheelEventInit = {}) => {
  const event = new WheelEvent('wheel', { deltaY, ...init })
  Object.defineProperties(event, { clientX: { value: clientX }, clientY: { value: clientY } })
  return event
}

function tap(zoom: Zoom, clientX: number, clientY: number) {
  zoom.onPointerDown(touch('pointerdown', clientX, clientY))
  zoom.onPointerUp(touch('pointerup', clientX, clientY))
  zoom.onImageClick(click(clientX, clientY))
}

function parse(zoom: Zoom) {
  const [x, y, scale] = zoom.transform.value!.match(/-?\d+(\.\d+)?(e-?\d+)?/g)!.map(Number)
  return { x: x!, y: y!, scale: scale! }
}

describe('useImageZoom', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  describe('with a mouse', () => {
    it('zooms with the wheel, keeping the point under the cursor in place', () => {
      const zoom = createZoom()

      zoom.onWheel(wheel(-300, 600, 300))

      const { x, y, scale } = parse(zoom)
      expect(scale).toBeGreaterThan(1)
      // The cursor is at (100, -100) from the center.
      expect(x + 100 * scale).toBeCloseTo(100)
      expect(y - 100 * scale).toBeCloseTo(-100)
    })

    it('stops at the maximum zoom and fits the image again on the way back', () => {
      const zoom = createZoom()

      zoom.onWheel(wheel(-100000))
      expect(parse(zoom).scale).toBe(IMAGE_ZOOM_MAX)

      zoom.onWheel(wheel(100000))
      expect(zoom.isZoomed.value).toBe(false)
      expect(zoom.transform.value).toBeUndefined()
    })

    it('reads wheels that count lines and trackpad pinches', () => {
      const byLine = createZoom()
      const byPinch = createZoom()

      byLine.onWheel(wheel(-3, 500, 400, { deltaMode: WheelEvent.DOM_DELTA_LINE }))
      const pinchEvent = wheel(-10)
      Object.defineProperty(pinchEvent, 'ctrlKey', { value: true })
      byPinch.onWheel(pinchEvent)

      expect(parse(byLine).scale).toBeCloseTo(Math.exp(3 * 16 * 0.002))
      expect(parse(byPinch).scale).toBeCloseTo(Math.exp(10 * 0.01))
    })

    it('looks around a zoomed image just by moving, up to its edges', () => {
      const zoom = createZoom()
      zoom.toggle()

      zoom.onPointerMove(pointer('pointermove', 600, 400))
      expect(parse(zoom).x).toBe(100 * (1 - IMAGE_ZOOM_SCALE))

      // Past the right edge of the fitted image (200px from the center).
      zoom.onPointerMove(pointer('pointermove', 990, 400))
      expect(parse(zoom).x).toBe(200 * (1 - IMAGE_ZOOM_SCALE))
    })

    it('does not move an image that is not zoomed', () => {
      const zoom = createZoom()

      zoom.onPointerMove(pointer('pointermove', 600, 300))

      expect(zoom.transform.value).toBeUndefined()
    })

    it('toggles the zoom with a click', () => {
      const zoom = createZoom()

      zoom.onImageClick(click(600, 400))
      expect(parse(zoom)).toEqual({ x: 100 * (1 - IMAGE_ZOOM_SCALE), y: 0, scale: IMAGE_ZOOM_SCALE })

      zoom.onImageClick(click(600, 400))
      expect(zoom.isZoomed.value).toBe(false)
    })

    it('ignores the click that ends a drag', () => {
      const zoom = createZoom()
      zoom.toggle()

      zoom.onPointerDown(pointer('pointerdown', 500, 400))
      zoom.onPointerMove(pointer('pointermove', 560, 400))
      zoom.onPointerUp(pointer('pointerup', 560, 400))
      zoom.onImageClick(click(560, 400))

      expect(zoom.hasMoved()).toBe(true)
      expect(zoom.isZoomed.value).toBe(true)
    })
  })

  describe('with touch', () => {
    it('zooms with a pinch, keeping the point between the fingers in place', () => {
      const zoom = createZoom()
      zoom.toggle()

      zoom.onPointerDown(touch('pointerdown', 500, 350, 1))
      zoom.onPointerDown(touch('pointerdown', 500, 450, 2))
      zoom.onPointerMove(touch('pointermove', 500, 300, 1))

      // The fingers go from 100px to 150px apart, and the point between them moves 25px up.
      expect(parse(zoom).scale).toBeCloseTo(IMAGE_ZOOM_SCALE * 1.5)
      expect(parse(zoom).y).toBeCloseTo(-25)
      expect(zoom.isTouching.value).toBe(true)
    })

    it('fits the image again when pinched closed', () => {
      const zoom = createZoom()
      zoom.toggle()

      zoom.onPointerDown(touch('pointerdown', 300, 400, 1))
      zoom.onPointerDown(touch('pointerdown', 700, 400, 2))
      zoom.onPointerMove(touch('pointermove', 690, 400, 1))

      expect(zoom.isZoomed.value).toBe(false)
    })

    it('drags a zoomed image with one finger, up to its edges', () => {
      const zoom = createZoom()
      zoom.toggle()

      zoom.onPointerDown(touch('pointerdown', 500, 400))
      zoom.onPointerMove(touch('pointermove', 500, 350))
      expect(parse(zoom).y).toBe(-50)

      // 800px tall at 2.5× in an 800px container leaves 600px on each side.
      zoom.onPointerMove(touch('pointermove', 500, -2000))
      expect(parse(zoom).y).toBe(-600)
    })

    it('toggles the zoom with a double tap, not with a single one', () => {
      const zoom = createZoom()

      tap(zoom, 500, 400)
      expect(zoom.isZoomed.value).toBe(false)

      tap(zoom, 505, 402)
      expect(zoom.isZoomed.value).toBe(true)
    })

    it('does not take two slow or distant taps for a double tap', () => {
      const zoom = createZoom()

      tap(zoom, 500, 400)
      vi.setSystemTime(Date.now() + DOUBLE_TAP_MS + 1)
      tap(zoom, 500, 400)
      expect(zoom.isZoomed.value).toBe(false)

      tap(zoom, 600, 400)
      expect(zoom.isZoomed.value).toBe(false)
    })

    it('forgets the fingers on reset', () => {
      const zoom = createZoom()
      zoom.toggle()
      zoom.onPointerDown(touch('pointerdown', 500, 400))

      zoom.reset()
      zoom.onPointerMove(touch('pointermove', 400, 400))

      expect(zoom.isTouching.value).toBe(false)
      expect(zoom.transform.value).toBeUndefined()
    })
  })
})
