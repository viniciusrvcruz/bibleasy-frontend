export type BottomSheetState = 'collapsed' | 'expanded'

export interface BottomSheetHeights {
  collapsed: number
  expanded: number
}

export interface BottomSheetRelease {
  from: BottomSheetState
  height: number
  /** Finger speed in px/ms, positive downwards. */
  velocity: number
}

// Share of the way a slow drag has to cover to change the state.
const DRAG_SHARE = 0.25
const FLICK_VELOCITY = 0.5
// Ordinary swipes reach about 1.5px/ms; only a clearly stronger one skips the collapsed state.
const HARD_FLICK_VELOCITY = 2

export function clampSheetHeight(height: number, expanded: number): number {
  return Math.min(Math.max(height, 0), expanded)
}

export function settleSheet(
  { from, height, velocity }: BottomSheetRelease,
  { collapsed, expanded }: BottomSheetHeights,
): BottomSheetState | 'dismissed' {
  const step = (expanded - collapsed) * DRAG_SHARE

  if (velocity <= -FLICK_VELOCITY) return height < collapsed ? 'collapsed' : 'expanded'
  if (height <= collapsed * (1 - DRAG_SHARE)) return 'dismissed'

  if (from === 'expanded') {
    if (velocity >= HARD_FLICK_VELOCITY) return 'dismissed'

    return velocity >= FLICK_VELOCITY || height <= expanded - step ? 'collapsed' : 'expanded'
  }

  if (velocity >= FLICK_VELOCITY) return height < collapsed ? 'dismissed' : 'collapsed'

  return height >= collapsed + step ? 'expanded' : 'collapsed'
}
