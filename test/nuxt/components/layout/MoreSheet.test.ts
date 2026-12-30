import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { h, nextTick, type Ref } from 'vue'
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

const togglePopover = vi.hoisted(() => vi.fn())

mockComponent('Popover', {
  props: ['appendTo'],
  setup(props, { expose }) {
    expose({ toggle: togglePopover, hide: () => {} })

    return () => h('div', { 'class': 'popover-stub', 'data-append-to': props.appendTo })
  },
})

async function mountSheet() {
  const wrapper = await mountSuspended(LayoutMoreSheet, { attachTo: document.body })
  const sheet = wrapper.vm as unknown as { open: () => void, isOpen: boolean }
  const dialog = wrapper.find('dialog')

  sheet.open()
  await nextTick()

  return { wrapper, sheet, dialog }
}

describe('LayoutMoreSheet', () => {
  beforeEach(() => {
    vi.spyOn(HTMLDialogElement.prototype, 'showModal').mockImplementation(function (this: HTMLDialogElement) {
      this.setAttribute('open', '')
    })
    vi.spyOn(HTMLDialogElement.prototype, 'close').mockImplementation(function (this: HTMLDialogElement) {
      this.removeAttribute('open')
      this.dispatchEvent(new Event('close'))
    })
  })

  afterEach(() => {
    media.isLargeScreen!.value = false
    togglePopover.mockReset()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
    document.body.innerHTML = ''
  })

  it('opens as a modal dialog, which blocks the page and the global shortcuts', async () => {
    const { wrapper, sheet } = await mountSheet()

    expect(HTMLDialogElement.prototype.showModal).toHaveBeenCalledOnce()
    expect(sheet.isOpen).toBe(true)

    wrapper.unmount()
  })

  it('closes with its close button', async () => {
    const { wrapper, sheet, dialog } = await mountSheet()

    await wrapper.find('button[aria-label="Fechar menu"]').trigger('click')

    expect(dialog.attributes('open')).toBeUndefined()
    expect(sheet.isOpen).toBe(false)

    wrapper.unmount()
  })

  it('knows it was closed by the browser (Escape, back button or backdrop)', async () => {
    const { wrapper, sheet, dialog } = await mountSheet()

    await dialog.trigger('close')

    expect(sheet.isOpen).toBe(false)

    wrapper.unmount()
  })

  it('closes when the screen grows to lg, where the sheet is hidden', async () => {
    const { wrapper, sheet, dialog } = await mountSheet()

    media.isLargeScreen!.value = true
    await nextTick()

    expect(dialog.attributes('open')).toBeUndefined()
    expect(sheet.isOpen).toBe(false)

    wrapper.unmount()
  })

  it.each(['Tema', 'Conta'])('opens the %s popover', async (label) => {
    const { wrapper } = await mountSheet()

    await wrapper.findAll('button').find(button => button.text().startsWith(label))!.trigger('click')

    expect(togglePopover).toHaveBeenCalledOnce()
    wrapper.unmount()
  })

  it('renders the popovers inside the dialog, out of the page scroll', async () => {
    vi.stubGlobal('scrollY', 250)
    const { wrapper, dialog } = await mountSheet()

    const popovers = dialog.findAll('.popover-stub')
    expect(popovers.map(popover => popover.attributes('data-append-to'))).toEqual(['self', 'self'])
    expect(popovers[0]!.element.parentElement!.style.top).toBe('-250px')

    wrapper.unmount()
  })

  it('takes an open popover down with it', async () => {
    const { wrapper, dialog } = await mountSheet()

    await dialog.trigger('close')

    expect(dialog.find('.popover-stub').exists()).toBe(false)
    wrapper.unmount()
  })
})
