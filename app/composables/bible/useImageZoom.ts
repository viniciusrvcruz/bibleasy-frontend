import type { ShallowRef } from 'vue'

export const IMAGE_ZOOM_SCALE = 2.5
export const IMAGE_ZOOM_MAX = 5
export const DOUBLE_TAP_MS = 300

const DOUBLE_TAP_DISTANCE_PX = 30
const MOVE_THRESHOLD_PX = 8
const WHEEL_LINE_PX = 16
const WHEEL_SPEED = 0.002
const TRACKPAD_PINCH_SPEED = 0.01

type Point = { x: number, y: number }

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
const middle = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })

/**
 * Zoom of an image centered in its container. Points and offsets are measured from that center.
 * A mouse zooms with the wheel or a click and looks around by moving; touch pinches, double-taps and drags.
 */
export function useImageZoom(
  container: Readonly<ShallowRef<HTMLElement | null>>,
  image: Readonly<ShallowRef<HTMLElement | null>>
) {
  const scale = ref(1)
  const offset = ref<Point>({ x: 0, y: 0 })
  const isTouching = ref(false)
  const isZoomed = computed(() => scale.value > 1)
  const transform = computed(() =>
    isZoomed.value
      ? `translate(${offset.value.x}px, ${offset.value.y}px) scale(${scale.value})`
      : undefined
  )

  const touches = new Map<number, Point>()
  let pressStart: Point | null = null
  let moved = false
  let lastTap: (Point & { at: number }) | null = null
  let lastPointerType = 'mouse'

  const reset = () => {
    scale.value = 1
    offset.value = { x: 0, y: 0 }
    touches.clear()
    isTouching.value = false
    pressStart = null
    lastTap = null
  }

  const toPoint = (event: MouseEvent): Point => {
    const rect = container.value?.getBoundingClientRect()
    if (!rect) return { x: 0, y: 0 }

    return {
      x: event.clientX - rect.left - rect.width / 2,
      y: event.clientY - rect.top - rect.height / 2,
    }
  }

  // The spot under the cursor is the one the fitted image shows there, so moving the mouse reaches every corner.
  const zoomTo = (nextScale: number, point: Point = { x: 0, y: 0 }) => {
    const halfWidth = (image.value?.offsetWidth ?? 0) / 2
    const halfHeight = (image.value?.offsetHeight ?? 0) / 2
    const next = clamp(nextScale, 1, IMAGE_ZOOM_MAX)

    scale.value = next
    offset.value = {
      x: clamp(point.x, -halfWidth, halfWidth) * (1 - next),
      y: clamp(point.y, -halfHeight, halfHeight) * (1 - next),
    }
  }

  const toggle = (point?: Point) => {
    zoomTo(isZoomed.value ? 1 : IMAGE_ZOOM_SCALE, point)
  }

  const clampToEdges = (point: Point, atScale: number): Point => {
    const box = container.value?.getBoundingClientRect()
    const limitX = Math.max(0, ((image.value?.offsetWidth ?? 0) * atScale - (box?.width ?? 0)) / 2)
    const limitY = Math.max(0, ((image.value?.offsetHeight ?? 0) * atScale - (box?.height ?? 0)) / 2)

    return { x: clamp(point.x, -limitX, limitX), y: clamp(point.y, -limitY, limitY) }
  }

  const pan = (from: Point, to: Point) => {
    offset.value = clampToEdges(
      { x: offset.value.x + to.x - from.x, y: offset.value.y + to.y - from.y },
      scale.value
    )
  }

  const pinch = (from: [Point, Point], to: [Point, Point]) => {
    const before = distance(...from)
    if (before === 0) return

    const next = clamp(scale.value * distance(...to) / before, 1, IMAGE_ZOOM_MAX)
    const ratio = next / scale.value
    const start = middle(...from)
    const end = middle(...to)

    scale.value = next
    offset.value = clampToEdges({
      x: end.x - (start.x - offset.value.x) * ratio,
      y: end.y - (start.y - offset.value.y) * ratio,
    }, next)
  }

  const onWheel = (event: WheelEvent) => {
    const delta = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? event.deltaY * WHEEL_LINE_PX : event.deltaY
    // A trackpad pinch arrives as a wheel with ctrlKey and much smaller deltas.
    const speed = event.ctrlKey ? TRACKPAD_PINCH_SPEED : WHEEL_SPEED

    zoomTo(scale.value * Math.exp(-delta * speed), toPoint(event))
  }

  const onPointerDown = (event: PointerEvent) => {
    const point = toPoint(event)
    lastPointerType = event.pointerType

    if (touches.size === 0) {
      pressStart = point
      moved = false
    }

    if (event.pointerType !== 'touch') return

    touches.set(event.pointerId, point)
    isTouching.value = true
    if (touches.size > 1) moved = true
  }

  const onPointerMove = (event: PointerEvent) => {
    const point = toPoint(event)

    if (pressStart && distance(pressStart, point) > MOVE_THRESHOLD_PX) moved = true

    if (event.pointerType !== 'touch') {
      if (isZoomed.value) zoomTo(scale.value, point)
      return
    }

    const previous = touches.get(event.pointerId)
    if (!previous) return

    const other = [...touches].find(([id]) => id !== event.pointerId)?.[1]

    if (other) pinch([previous, other], [point, other])
    else if (isZoomed.value) pan(previous, point)

    touches.set(event.pointerId, point)
  }

  const onPointerUp = (event: PointerEvent) => {
    touches.delete(event.pointerId)
    isTouching.value = touches.size > 0
    if (isTouching.value) return

    pressStart = null

    if (event.pointerType !== 'touch' || event.type === 'pointercancel' || moved) return

    const tap = { ...toPoint(event), at: Date.now() }

    if (lastTap && tap.at - lastTap.at <= DOUBLE_TAP_MS && distance(lastTap, tap) <= DOUBLE_TAP_DISTANCE_PX) {
      lastTap = null
      toggle(tap)
    } else {
      lastTap = tap
    }
  }

  const onImageClick = (event: MouseEvent) => {
    if (moved || lastPointerType === 'touch') return

    toggle(toPoint(event))
  }

  return {
    isZoomed,
    isTouching,
    transform,
    toggle,
    reset,
    hasMoved: () => moved,
    onWheel,
    onPointerDown,
    onPointerMove,
    onPointerUp,
    onImageClick,
  }
}
