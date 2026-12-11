import { describe, expect, it } from 'vitest'
import { ICON_STROKE_WIDTH, thickenIconStroke } from '~/utils/icon'

describe('thickenIconStroke', () => {
  it('raises every default stroke-width to the brand width', () => {
    const svg = '<g stroke-width="2"><path stroke-width="2" d="M4 7h16"/></g>'

    expect(thickenIconStroke(svg)).toBe(
      `<g stroke-width="${ICON_STROKE_WIDTH}"><path stroke-width="${ICON_STROKE_WIDTH}" d="M4 7h16"/></g>`,
    )
  })

  it('keeps strokes that were drawn on purpose with another width', () => {
    const svg = '<path stroke-width="1.5" d="M0 0"/><path stroke-width="2.5" d="M0 0"/>'

    expect(thickenIconStroke(svg)).toBe(svg)
  })

  it('leaves fill-only icons untouched', () => {
    const svg = '<path fill="currentColor" d="M12 .3a12 12 0 0 0-3.8 23.4"/>'

    expect(thickenIconStroke(svg)).toBe(svg)
  })
})
