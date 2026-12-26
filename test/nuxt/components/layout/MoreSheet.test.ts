import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick, type Ref } from 'vue'
import { mockComponent, mountSuspended } from '@nuxt/test-utils/runtime'
import LayoutMoreSheet from '~/components/layout/MoreSheet.vue'

const media = vi.hoisted(() => ({ isLargeScreen: null as Ref<boolean> | null }))

vi.mock('@vueuse/core', async (importOriginal) => {
  const original = await importOriginal<typeof import('@vueuse/core')>()
  const { ref } = await import('vue')
  media.isLargeScreen = ref(false)
  return { ...original, useMediaQuery: () => media.isLargeScreen }
})

mockComponent('Icon', {
  props: ['icon'],
  template: '<span />',
})

const closeSelector = 'button[aria-label="Fechar menu"]'

async function mountSheet() {
  const trigger = document.createElement('button')
  document.body.appendChild(trigger)
  trigger.focus()

  const wrapper = await mountSuspended(LayoutMoreSheet, { attachTo: document.body })
  const sheet = wrapper.vm as unknown as { open: () => void, isOpen: boolean }

  sheet.open()
  await nextTick()
  await nextTick()

  return { wrapper, sheet, trigger }
}

describe('LayoutMoreSheet', () => {
  afterEach(() => {
    media.isLargeScreen!.value = false
    document.body.innerHTML = ''
  })

  it('moves focus into the sheet when it opens', async () => {
    const { wrapper } = await mountSheet()

    expect(document.activeElement).toBe(wrapper.find(closeSelector).element)

    wrapper.unmount()
  })

  it('closes on Escape and gives focus back to the trigger', async () => {
    const { wrapper, sheet, trigger } = await mountSheet()

    await wrapper.find(closeSelector).trigger('keydown', { key: 'Escape' })

    expect(sheet.isOpen).toBe(false)
    expect(document.activeElement).toBe(trigger)

    wrapper.unmount()
  })

  it('keeps Escape from also closing what is behind the sheet', async () => {
    const { wrapper } = await mountSheet()

    const escape = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
    wrapper.find(closeSelector).element.dispatchEvent(escape)

    expect(escape.defaultPrevented).toBe(true)
    wrapper.unmount()
  })

  it('closes when the screen grows to lg, where the sheet is hidden', async () => {
    const { wrapper, sheet } = await mountSheet()

    media.isLargeScreen!.value = true
    await nextTick()

    expect(sheet.isOpen).toBe(false)

    wrapper.unmount()
  })

  it('gives focus back to the trigger when closed by the backdrop', async () => {
    const { wrapper, sheet, trigger } = await mountSheet()

    await wrapper.find('input.modal-toggle').setValue(false)

    expect(sheet.isOpen).toBe(false)
    expect(document.activeElement).toBe(trigger)

    wrapper.unmount()
  })
})
