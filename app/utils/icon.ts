/** Stroke width every outline icon is drawn with; part of the brand's sturdy look. */
export const ICON_STROKE_WIDTH = 2.25

/**
 * Lucide, Tabler and our own icons ship with `stroke-width="2"`. Bumping it here
 * keeps every icon family at the same weight without forking their SVGs.
 * Fill-based icons (brand logos) have no stroke and pass through untouched.
 */
export function thickenIconStroke(svg: string): string {
  return svg.replace(/stroke-width="2"/g, `stroke-width="${ICON_STROKE_WIDTH}"`)
}
