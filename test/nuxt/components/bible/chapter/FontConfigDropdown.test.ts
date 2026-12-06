import { describe, expect, it } from 'vitest'
import { mockComponent, mountSuspended } from '@nuxt/test-utils/runtime'
import BibleChapterFontConfigDropdown from '~/components/bible/chapter/FontConfigDropdown.vue'
import { FONT_SIZE_SCALE, LINE_HEIGHT_SCALE } from '~/utils/bible/readerTypography'

mockComponent('Icon', {
  props: ['icon'],
  template: '<span />',
})

const selectors = {
  decreaseFontSize: 'button[aria-label="Diminuir tamanho da fonte"]',
  increaseFontSize: 'button[aria-label="Aumentar tamanho da fonte"]',
  decreaseLineHeight: 'button[aria-label="Diminuir espaçamento entre linhas"]',
  increaseLineHeight: 'button[aria-label="Aumentar espaçamento entre linhas"]',
  fontSizeRange: '#font-size-range',
  lineHeightRange: '#line-height-range',
  reset: 'button[aria-label="Restaurar tamanho e espaçamento padrão"]',
  resetWrapper: '[data-testid="reset-typography"]',
}

function mountDropdown(props: { fontSize?: number, lineHeight?: number } = {}) {
  return mountSuspended(BibleChapterFontConfigDropdown, {
    props: {
      fontSize: props.fontSize ?? FONT_SIZE_SCALE.default,
      lineHeight: props.lineHeight ?? LINE_HEIGHT_SCALE.default,
      fontFamily: 'font-sans',
    },
  })
}

describe('BibleChapterFontConfigDropdown', () => {
  it('does not show raw values to the user', async () => {
    const wrapper = await mountDropdown({ fontSize: 22, lineHeight: 2.3 })

    expect(wrapper.text()).not.toMatch(/\d/)
  })

  it('labels the sliders and reflects the current values in them', async () => {
    const wrapper = await mountDropdown({ fontSize: 22, lineHeight: 2.3 })

    const fontSizeRange = wrapper.find(selectors.fontSizeRange)
    const lineHeightRange = wrapper.find(selectors.lineHeightRange)

    expect(wrapper.find('label[for="font-size-range"]').text()).toBe('Tamanho da Fonte')
    expect(wrapper.find('label[for="line-height-range"]').text()).toBe('Espaçamento entre Linhas')
    expect((fontSizeRange.element as HTMLInputElement).value).toBe('22')
    expect((lineHeightRange.element as HTMLInputElement).value).toBe('2.3')
    expect(fontSizeRange.attributes()).toMatchObject({ min: '12', max: '40', step: '2' })
    expect(lineHeightRange.attributes()).toMatchObject({ min: '1.5', max: '3.1', step: '0.2' })
  })

  it('updates the values from the sliders, snapped to the scale', async () => {
    const wrapper = await mountDropdown()

    await wrapper.find(selectors.fontSizeRange).setValue('26')
    await wrapper.find(selectors.lineHeightRange).setValue('2.5000000000000004')

    expect(wrapper.emitted('update:fontSize')).toEqual([[26]])
    expect(wrapper.emitted('update:lineHeight')).toEqual([[2.5]])
  })

  it('steps the font size up and down with the buttons', async () => {
    const wrapper = await mountDropdown({ fontSize: 18 })

    await wrapper.find(selectors.increaseFontSize).trigger('click')
    await wrapper.find(selectors.decreaseFontSize).trigger('click')

    expect(wrapper.emitted('update:fontSize')).toEqual([[20], [18]])
  })

  it('steps the line height up and down with the buttons', async () => {
    const wrapper = await mountDropdown({ lineHeight: 1.9 })

    await wrapper.find(selectors.increaseLineHeight).trigger('click')
    await wrapper.find(selectors.decreaseLineHeight).trigger('click')

    expect(wrapper.emitted('update:lineHeight')).toEqual([[2.1], [1.9]])
  })

  it('does not go below the minimums', async () => {
    const wrapper = await mountDropdown({
      fontSize: FONT_SIZE_SCALE.min,
      lineHeight: LINE_HEIGHT_SCALE.min,
    })

    const decreaseFontSize = wrapper.find(selectors.decreaseFontSize)
    const decreaseLineHeight = wrapper.find(selectors.decreaseLineHeight)

    expect(decreaseFontSize.attributes('aria-disabled')).toBe('true')
    expect(decreaseLineHeight.attributes('aria-disabled')).toBe('true')

    await decreaseFontSize.trigger('click')
    await decreaseLineHeight.trigger('click')

    expect(wrapper.emitted('update:fontSize')).toBeUndefined()
    expect(wrapper.emitted('update:lineHeight')).toBeUndefined()
  })

  it('does not go above the maximums', async () => {
    const wrapper = await mountDropdown({
      fontSize: FONT_SIZE_SCALE.max,
      lineHeight: LINE_HEIGHT_SCALE.max,
    })

    const increaseFontSize = wrapper.find(selectors.increaseFontSize)
    const increaseLineHeight = wrapper.find(selectors.increaseLineHeight)

    expect(increaseFontSize.attributes('aria-disabled')).toBe('true')
    expect(increaseLineHeight.attributes('aria-disabled')).toBe('true')

    await increaseFontSize.trigger('click')
    await increaseLineHeight.trigger('click')

    expect(wrapper.emitted('update:fontSize')).toBeUndefined()
    expect(wrapper.emitted('update:lineHeight')).toBeUndefined()
  })

  it('enables both directions in the middle of the scale', async () => {
    const wrapper = await mountDropdown()

    for (const selector of [
      selectors.decreaseFontSize,
      selectors.increaseFontSize,
      selectors.decreaseLineHeight,
      selectors.increaseLineHeight,
    ]) {
      expect(wrapper.find(selector).attributes('aria-disabled')).toBe('false')
    }
  })

  it('hides the reset button while everything is at the default', async () => {
    const wrapper = await mountDropdown()

    // The tooltip lives inside the popover (not v-tooltip on <body>) and hides with the button.
    expect(wrapper.find(selectors.resetWrapper).attributes('data-tip')).toBe('Restaurar padrão')
    expect(wrapper.find(selectors.reset).attributes()).not.toHaveProperty('data-pd-tooltip')

    expect(wrapper.find(selectors.resetWrapper).classes()).toContain('invisible')
  })

  it.each([
    ['font size', { fontSize: 24 }],
    ['line height', { lineHeight: 2.5 }],
  ])('restores the defaults after changing the %s', async (_label, props) => {
    const wrapper = await mountDropdown(props)
    const reset = wrapper.find(selectors.reset)

    expect(wrapper.find(selectors.resetWrapper).classes()).not.toContain('invisible')

    await reset.trigger('click')

    expect(wrapper.emitted('update:fontSize')?.at(-1) ?? [FONT_SIZE_SCALE.default]).toEqual([FONT_SIZE_SCALE.default])
    expect(wrapper.emitted('update:lineHeight')?.at(-1) ?? [LINE_HEIGHT_SCALE.default]).toEqual([LINE_HEIGHT_SCALE.default])
    expect(wrapper.find(selectors.resetWrapper).classes()).toContain('invisible')
  })
})
