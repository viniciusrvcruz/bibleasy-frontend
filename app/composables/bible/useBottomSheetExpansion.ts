import type { ShallowRef } from 'vue'
import { clampSheetHeight, nearestSheetState } from '~/utils/bible/bottomSheet'

const DRAG_THRESHOLD_PX = 6

// Same heights as the panel's classes: min(23rem, 50dvh) collapsed, calc(100dvh - 4rem) expanded like Modal.vue on phones.
const collapsedHeight = () => Math.min(368, window.innerHeight * 0.5)
const expandedHeight = () => window.innerHeight - 64

export function useBottomSheetExpansion(panel: Readonly<ShallowRef<HTMLElement | null>>) {
  const isExpanded = ref(false)
  const dragHeight = ref<number | null>(null)

  let drag: { pointerId: number, startY: number, startHeight: number } | null = null
  let dragged = false

  const toggle = () => {
    // The click that ends a drag isn't a tap.
    if (dragged) {
      dragged = false
      return
    }

    isExpanded.value = !isExpanded.value
  }

  const onPointerDown = (event: PointerEvent) => {
    if (!panel.value) return

    dragged = false
    drag = {
      pointerId: event.pointerId,
      startY: event.clientY,
      startHeight: panel.value.getBoundingClientRect().height,
    }
    ;(event.currentTarget as HTMLElement | null)?.setPointerCapture?.(event.pointerId)
  }

  const onPointerMove = (event: PointerEvent) => {
    if (!drag || event.pointerId !== drag.pointerId) return

    const delta = drag.startY - event.clientY

    if (!dragged && Math.abs(delta) < DRAG_THRESHOLD_PX) return

    dragged = true
    dragHeight.value = clampSheetHeight(drag.startHeight + delta, collapsedHeight(), expandedHeight())
  }

  const onPointerUp = (event: PointerEvent) => {
    if (!drag || event.pointerId !== drag.pointerId) return

    if (dragged && dragHeight.value !== null) {
      isExpanded.value = nearestSheetState(dragHeight.value, collapsedHeight(), expandedHeight()) === 'expanded'
    }

    drag = null
    dragHeight.value = null
  }

  return {
    isExpanded,
    dragHeight,
    toggle,
    onPointerDown,
    onPointerMove,
    onPointerUp,
  }
}
