import type { ShallowRef } from 'vue'
import { clampSheetHeight, settleSheet } from '~/utils/bible/bottomSheet'

const DRAG_THRESHOLD_PX = 6
const VELOCITY_WINDOW_MS = 100

// Same heights as the panel's classes: min(21rem, 50dvh) collapsed, calc(100dvh - 4rem) expanded like Modal.vue on phones.
const sheetHeights = () => ({
  collapsed: Math.min(336, window.innerHeight * 0.5),
  expanded: window.innerHeight - 64,
})

interface BottomSheetExpansionOptions {
  enabled: () => boolean
  onDismiss: () => void
}

export function useBottomSheetExpansion(
  panel: Readonly<ShallowRef<HTMLElement | null>>,
  { enabled, onDismiss }: BottomSheetExpansionOptions,
) {
  const isExpanded = ref(false)
  const isDragging = ref(false)
  const dragHeight = ref<number | null>(null)

  let drag: { pointerId: number, startY: number, startHeight: number } | null = null
  let samples: Array<{ y: number, time: number }> = []
  let dragged = false

  const toggle = () => {
    isExpanded.value = !isExpanded.value
  }

  const track = (event: PointerEvent) => {
    samples = samples.filter(({ time }) => event.timeStamp - time <= VELOCITY_WINDOW_MS)
    samples.push({ y: event.clientY, time: event.timeStamp })
  }

  const releaseVelocity = () => {
    const first = samples[0]
    const last = samples.at(-1)
    if (!first || !last || last.time === first.time) return 0

    return (last.y - first.y) / (last.time - first.time)
  }

  const onPointerDown = (event: PointerEvent) => {
    if (!enabled() || !panel.value || !event.isPrimary || event.button !== 0) return

    dragged = false
    samples = []
    track(event)
    drag = {
      pointerId: event.pointerId,
      startY: event.clientY,
      startHeight: panel.value.getBoundingClientRect().height,
    }
    // Captured by the pressed element, not the drag area: the click goes to whoever holds the capture.
    ;(event.target as Element | null)?.setPointerCapture?.(event.pointerId)
  }

  const onPointerMove = (event: PointerEvent) => {
    if (!drag || event.pointerId !== drag.pointerId) return

    track(event)
    const delta = drag.startY - event.clientY

    if (!dragged && Math.abs(delta) < DRAG_THRESHOLD_PX) return

    dragged = true
    isDragging.value = true
    dragHeight.value = clampSheetHeight(drag.startHeight + delta, sheetHeights().expanded)
  }

  const onPointerUp = async (event: PointerEvent) => {
    if (!drag || event.pointerId !== drag.pointerId) return

    track(event)
    drag = null
    isDragging.value = false
    if (dragHeight.value === null) return

    const state = settleSheet({
      from: isExpanded.value ? 'expanded' : 'collapsed',
      height: dragHeight.value,
      velocity: releaseVelocity(),
    }, sheetHeights())

    if (state === 'dismissed') {
      // The sheet leaves from where it was released, once the drag no longer turns its transition off.
      await nextTick()
      onDismiss()
      return
    }

    isExpanded.value = state === 'expanded'
    dragHeight.value = null
  }

  const onPointerCancel = (event: PointerEvent) => {
    if (!drag || event.pointerId !== drag.pointerId) return

    drag = null
    isDragging.value = false
    dragHeight.value = null
  }

  /** For the capture phase: the click that ends a drag must not press the button under it. */
  const onClickCapture = (event: MouseEvent) => {
    // A touch drag ends without a click, so the flag can outlive it; keyboard clicks have no `detail`.
    if (!dragged || event.detail === 0) return

    dragged = false
    event.stopPropagation()
    event.preventDefault()
  }

  return {
    isExpanded,
    isDragging,
    dragHeight,
    toggle,
    onPointerDown,
    onPointerMove,
    onPointerUp,
    onPointerCancel,
    onClickCapture,
  }
}
