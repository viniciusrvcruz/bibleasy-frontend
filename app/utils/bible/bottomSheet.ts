export type BottomSheetState = 'collapsed' | 'expanded'

export function clampSheetHeight(height: number, collapsed: number, expanded: number): number {
  return Math.min(Math.max(height, collapsed), expanded)
}

export function nearestSheetState(height: number, collapsed: number, expanded: number): BottomSheetState {
  return height - collapsed > expanded - height ? 'expanded' : 'collapsed'
}
