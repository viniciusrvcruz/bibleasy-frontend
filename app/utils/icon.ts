export const ICON_STROKE_WIDTH = 2.25

/** Icon sets ship with stroke-width="2"; bumping it here keeps every set at the same weight. */
export function thickenIconStroke(svg: string): string {
  return svg.replace(/stroke-width="2"/g, `stroke-width="${ICON_STROKE_WIDTH}"`)
}
