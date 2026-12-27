import type { ShallowRef } from 'vue'
import {
  clampSheetHeight,
  settleSheet,
  type BottomSheetHeights,
  type BottomSheetState,
} from '~/utils/bible/bottomSheet'

export type BottomSheetPhase = 'resting' | 'dragging' | 'settling'

const DRAG_THRESHOLD_PX = 6
const VELOCITY_WINDOW_MS = 100

// Keep in sync with the height classes in SelectedVerses.vue.
const sheetHeights = () => {
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize)

  return {
    collapsed: Math.min(21 * rem, window.innerHeight * 0.5),
    expanded: window.innerHeight - 4 * rem,
  }
}

interface BottomSheetExpansionOptions {
  scrollArea: Readonly<ShallowRef<HTMLElement | null>>
  enabled: () => boolean
  onDismiss: () => void
}

export function useBottomSheetExpansion(
  panel: Readonly<ShallowRef<HTMLElement | null>>,
  { scrollArea, enabled, onDismiss }: BottomSheetExpansionOptions,
) {
  const isExpanded = ref(false)
  const phase = ref<BottomSheetPhase>('resting')

  let drag: {
    pointerId: number
    startX: number
    startY: number
    startHeight: number
    heights: BottomSheetHeights
    inScrollArea: boolean
    isMoving: boolean
    target: Element | null
  } | null = null
  let samples: Array<{ y: number, time: number }> = []
  let blocksNextClick = false
  let dragHeight = 0
  let lastMove = 0

  const visibleHeight = (sheet: HTMLElement) => window.innerHeight - sheet.getBoundingClientRect().top

  // Written to the element, not bound in the template: a drag would re-render the whole panel on every move.
  const place = (sheet: HTMLElement, height: number, { expanded }: BottomSheetHeights) => {
    sheet.style.setProperty('translate', `0 ${expanded - height}px`)
  }

  const settle = async (state: BottomSheetState) => {
    isExpanded.value = state === 'expanded'

    const sheet = panel.value
    if (!sheet) return

    const move = ++lastMove
    const heights = sheetHeights()

    if (phase.value === 'resting') {
      place(sheet, visibleHeight(sheet), heights)
      phase.value = 'dragging'
      await nextTick()
      if (move !== lastMove) return

      // Forces the starting position to be applied; without it there is nothing to transition from.
      sheet.getBoundingClientRect()
    }

    phase.value = 'settling'
    place(sheet, heights[state], heights)
    await nextTick()
    // Unlike `transitionend`, also resolves when there is no transition, as with reduced motion.
    await Promise.allSettled(sheet.getAnimations().map(({ finished }) => finished))
    if (move !== lastMove) return

    phase.value = 'resting'
    sheet.style.removeProperty('translate')
  }

  const toggle = () => settle(isExpanded.value ? 'collapsed' : 'expanded')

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

  const endDrag = () => {
    drag?.target?.removeEventListener('touchmove', onTouchMove)
    drag = null
  }

  const wouldMoveSheet = (moveX: number, moveY: number) => {
    if (Math.abs(moveX) > Math.abs(moveY)) return false
    if (moveY > 0) return (scrollArea.value?.scrollTop ?? 0) <= 0

    return moveY < 0 && !isExpanded.value
  }

  const onPointerDown = (event: PointerEvent) => {
    if (!event.isPrimary) {
      if (!drag?.isMoving) endDrag()
      return
    }
    if (event.button !== 0) return

    blocksNextClick = false
    if (!enabled() || !panel.value) return

    const target = event.target as Element | null
    const inScrollArea = Boolean(target && scrollArea.value?.contains(target))

    // The modals are rendered inside the panel, so their touches bubble up to it.
    if (target?.closest?.('dialog')) return
    if (inScrollArea && event.pointerType === 'mouse') return

    endDrag()
    samples = []
    track(event)
    drag = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startHeight: visibleHeight(panel.value),
      heights: sheetHeights(),
      inScrollArea,
      isMoving: false,
      target,
    }
    // Touches stop bubbling to the panel if the pressed element leaves the page mid-drag.
    target?.addEventListener('touchmove', onTouchMove, { passive: false })
    target?.setPointerCapture?.(event.pointerId)
  }

  const onPointerMove = (event: PointerEvent) => {
    if (!drag || !panel.value || event.pointerId !== drag.pointerId) return

    track(event)
    const delta = drag.startY - event.clientY

    if (!drag.isMoving) {
      if (Math.abs(delta) < DRAG_THRESHOLD_PX) return

      if (drag.inScrollArea && !wouldMoveSheet(event.clientX - drag.startX, -delta)) {
        endDrag()
        return
      }

      drag.isMoving = true
      blocksNextClick = true
    }

    lastMove++
    phase.value = 'dragging'
    dragHeight = clampSheetHeight(drag.startHeight + delta, drag.heights.expanded)
    place(panel.value, dragHeight, drag.heights)
  }

  const onTouchMove = (event: Event) => {
    // Otherwise Chrome takes a fast release for a scroll fling and swallows the next tap, anywhere on the page.
    // Not before the threshold: Safari may drop the click of a tap whose slight move was cancelled.
    if (drag?.isMoving) event.preventDefault()
  }

  const onPointerUp = (event: PointerEvent) => {
    if (!drag || event.pointerId !== drag.pointerId) return

    track(event)
    const { heights, isMoving } = drag
    endDrag()
    if (!isMoving) return

    const state = settleSheet({
      from: isExpanded.value ? 'expanded' : 'collapsed',
      height: dragHeight,
      velocity: releaseVelocity(),
    }, heights)

    if (state === 'dismissed') return onDismiss()

    return settle(state)
  }

  const onPointerCancel = (event: PointerEvent) => {
    if (!drag || event.pointerId !== drag.pointerId) return

    const { isMoving } = drag
    endDrag()
    if (isMoving) return settle(isExpanded.value ? 'expanded' : 'collapsed')
  }

  const onClickCapture = (event: MouseEvent) => {
    // A touch drag ends without a click, so the flag can outlive it; keyboard clicks have no `detail`.
    if (!blocksNextClick || event.detail === 0) return

    blocksNextClick = false
    event.stopPropagation()
    event.preventDefault()
  }

  onBeforeUnmount(endDrag)

  return {
    isExpanded,
    phase,
    toggle,
    onPointerDown,
    onPointerMove,
    onTouchMove,
    onPointerUp,
    onPointerCancel,
    onClickCapture,
  }
}
