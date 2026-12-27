import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mockComponent, mountSuspended } from '@nuxt/test-utils/runtime'
import { flushPromises } from '@vue/test-utils'
import SelectedVerses from '~/components/bible/SelectedVerses.vue'

const screen = vi.hoisted(() => ({ isLarge: true }))

vi.mock('@vueuse/core', async (importOriginal) => {
  const { ref } = await import('vue')
  return {
    ...await importOriginal<typeof import('@vueuse/core')>(),
    useMediaQuery: () => ref(screen.isLarge),
  }
})

// Each mounted instance of the comparison fetches every version, so the test counts instances.
vi.mock('~/components/bible/SelectedVersesCompareVersions.vue', async () => {
  const { defineComponent, h } = await import('vue')
  return {
    default: defineComponent({
      name: 'CompareVersionsStub',
      setup: () => () => h('div', { 'data-testid': 'compare-versions' }),
    }),
  }
})

vi.mock('~/components/bible/verse_images/VerseImageGrid.vue', async () => {
  const { defineComponent, h } = await import('vue')
  return {
    default: defineComponent({
      name: 'VerseImageGridStub',
      setup: () => () => h('div', { 'data-testid': 'verse-image-grid' }),
    }),
  }
})

mockComponent('Icon', {
  props: ['icon'],
  template: '<span />',
})

async function openCompareVersions() {
  const wrapper = await mountSuspended(SelectedVerses, {
    props: {
      referenceLabel: 'João 3:16',
      copyFn: async () => true,
    },
  })

  const compareButton = wrapper.findAll('button').find(button => button.text() === 'Comparar versões')
  await compareButton!.trigger('click')
  await flushPromises()

  return wrapper
}

describe('SelectedVerses', () => {
  beforeEach(() => {
    vi.spyOn(HTMLDialogElement.prototype, 'showModal').mockImplementation(function (this: HTMLDialogElement) {
      this.setAttribute('open', '')
    })
    vi.spyOn(HTMLDialogElement.prototype, 'close').mockImplementation(function (this: HTMLDialogElement) {
      this.removeAttribute('open')
    })
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('mounts the comparison only once, in the panel, on large screens', async () => {
    screen.isLarge = true

    const wrapper = await openCompareVersions()

    expect(wrapper.findAll('[data-testid="compare-versions"]')).toHaveLength(1)
    expect(wrapper.find('dialog [data-testid="compare-versions"]').exists()).toBe(false)
    wrapper.unmount()
  })

  it('mounts the comparison only once, in the modal, on small screens', async () => {
    screen.isLarge = false

    const wrapper = await openCompareVersions()

    expect(wrapper.findAll('[data-testid="compare-versions"]')).toHaveLength(1)
    expect(wrapper.find('dialog [data-testid="compare-versions"]').exists()).toBe(true)
    wrapper.unmount()
  })

  it('shows the image grid below the action buttons', async () => {
    const wrapper = await mountSuspended(SelectedVerses, {
      props: { referenceLabel: 'Salmos 23:1-3', copyFn: async () => true },
    })

    expect(wrapper.find('[data-testid="verse-image-grid"]').exists()).toBe(true)
    wrapper.unmount()
  })

  describe('bottom sheet (below lg)', () => {
    beforeEach(() => {
      screen.isLarge = false
      HTMLElement.prototype.getAnimations = () => []
    })

    afterEach(() => {
      Reflect.deleteProperty(HTMLElement.prototype, 'getAnimations')
    })

    it('expands the panel to the modal height and collapses it again', async () => {
      const wrapper = await mountSuspended(SelectedVerses, {
        props: { referenceLabel: 'Salmos 23:1-3', copyFn: async () => true },
      })
      const handle = wrapper.find('[data-testid="panel-handle"]')
      const panel = wrapper.find('.selected-verses-panel')

      expect(handle.attributes('aria-expanded')).toBe('false')
      expect(handle.attributes('aria-label')).toBe('Expandir painel')
      expect(panel.classes()).toContain('h-[min(21rem,50dvh)]')

      await handle.trigger('click')

      expect(handle.attributes('aria-expanded')).toBe('true')
      expect(handle.attributes('aria-label')).toBe('Recolher painel')
      expect(panel.classes()).toContain('h-[calc(100dvh-4rem)]')
      expect(panel.classes()).not.toContain('h-[min(21rem,50dvh)]')

      await handle.trigger('click')

      expect(handle.attributes('aria-expanded')).toBe('false')
      wrapper.unmount()
    })

    it('keeps the reference and the close button out of the scrolling area', async () => {
      const wrapper = await mountSuspended(SelectedVerses, {
        props: { referenceLabel: 'Salmos 23:1-3', copyFn: async () => true },
      })
      const content = wrapper.find('[data-testid="panel-content"]')
      const header = wrapper.find('[data-testid="panel-header"]')

      expect(content.classes()).toContain('overflow-y-auto')
      expect(content.find('[data-testid="verse-image-grid"]').exists()).toBe(true)
      expect(content.text()).not.toContain('Salmos 23:1-3')
      expect(content.find('[aria-label="Fechar seleção"]').exists()).toBe(false)
      expect(header.text()).toContain('Salmos 23:1-3')
      expect(header.find('[aria-label="Fechar seleção"]').exists()).toBe(true)
      expect(header.find('[data-testid="panel-handle"]').exists()).toBe(true)
      wrapper.unmount()
    })

    it('limits the lines of a long reference, so the fixed header leaves room for the actions', async () => {
      const referenceLabel = `Salmos 119:${Array.from({ length: 88 }, (_, i) => i * 2 + 1).join(',')}`
      const wrapper = await mountSuspended(SelectedVerses, {
        props: { referenceLabel, copyFn: async () => true },
      })
      const label = wrapper.find('[data-testid="panel-reference"]')

      expect(label.text()).toBe(referenceLabel)
      expect(label.classes()).toContain('line-clamp-2')
      wrapper.unmount()
    })

    async function dragHeader(toY: number) {
      vi.spyOn(window, 'innerHeight', 'get').mockReturnValue(800)
      const wrapper = await mountSuspended(SelectedVerses, {
        props: { referenceLabel: 'Salmos 23:1-3', copyFn: async () => true },
      })
      const panel = wrapper.find('.selected-verses-panel')
      vi.spyOn(panel.element, 'getBoundingClientRect').mockReturnValue({ top: 800 - 336 } as DOMRect)
      const header = wrapper.find('[data-testid="panel-header"]')

      await header.trigger('pointerdown', { clientY: 500, pointerId: 1, isPrimary: true, button: 0 })
      await header.trigger('pointermove', { clientY: toY, pointerId: 1 })

      return { wrapper, header, panel, translate: () => (panel.element as HTMLElement).style.getPropertyValue('translate') }
    }

    it('moves the panel with the finger while dragging anywhere on the header', async () => {
      const { wrapper, header, panel, translate } = await dragHeader(300)

      // 536px of the 736px expanded height in view.
      expect(translate()).toBe('0 200px')
      expect(panel.classes()).toContain('h-[calc(100dvh-4rem)]')
      expect(panel.classes()).not.toContain('transition-[translate]')

      await header.trigger('pointerup', { clientY: 300, pointerId: 1 })
      await flushPromises()

      expect(translate()).toBe('')
      expect(panel.classes()).not.toContain('will-change-[translate]')
      expect(wrapper.find('[data-testid="panel-handle"]').attributes('aria-expanded')).toBe('true')
      expect(wrapper.emitted('clear')).toBeUndefined()
      wrapper.unmount()
    })

    it('cancels the touch of a drag, so the next tap on a verse is not swallowed', async () => {
      const { wrapper, header } = await dragHeader(700)

      const touch = new Event('touchmove', { cancelable: true, bubbles: true })
      header.element.dispatchEvent(touch)

      expect(touch.defaultPrevented).toBe(true)
      wrapper.unmount()
    })

    it('goes back to the normal height, so its content can scroll to the end', async () => {
      const { wrapper, header, panel } = await dragHeader(480)

      await header.trigger('pointercancel', { clientY: 480, pointerId: 1 })
      await flushPromises()

      expect(panel.classes()).toContain('h-[min(21rem,50dvh)]')
      expect(panel.classes()).not.toContain('h-[calc(100dvh-4rem)]')
      wrapper.unmount()
    })

    it('clears the selection when dragged down from the normal height', async () => {
      const { wrapper, header } = await dragHeader(700)

      await header.trigger('pointerup', { clientY: 700, pointerId: 1 })

      expect(wrapper.emitted('clear')).toHaveLength(1)
      wrapper.unmount()
    })

    it('moves the panel with a finger on its content', async () => {
      const { wrapper, translate } = await dragHeader(500)
      const grid = wrapper.find('[data-testid="verse-image-grid"]')

      await grid.trigger('pointerdown', { clientY: 700, pointerId: 1, isPrimary: true, button: 0, pointerType: 'touch' })
      await grid.trigger('pointermove', { clientY: 750, pointerId: 1 })

      expect(translate()).toBe('0 450px')
      wrapper.unmount()
    })

    it('clears the selection with the back button, only while it is a bottom sheet', async () => {
      const watchers: EventTarget[] = []
      vi.stubGlobal('CloseWatcher', class extends EventTarget {
        constructor() {
          super()
          watchers.push(this)
        }

        destroy() {}
      })
      const props = { referenceLabel: 'Salmos 23:1-3', copyFn: async () => true }

      const wrapper = await mountSuspended(SelectedVerses, { props })
      watchers[0]!.dispatchEvent(new Event('close'))
      expect(wrapper.emitted('clear')).toHaveLength(1)
      wrapper.unmount()

      screen.isLarge = true
      const largeWrapper = await mountSuspended(SelectedVerses, { props })
      expect(watchers).toHaveLength(1)
      largeWrapper.unmount()
      vi.unstubAllGlobals()
    })

    it('does not drag on large screens', async () => {
      screen.isLarge = true
      const { wrapper, translate } = await dragHeader(300)

      expect(translate()).toBe('')
      wrapper.unmount()
    })
  })

  it('leaves the header to the comparison while it is open on large screens', async () => {
    screen.isLarge = true
    const wrapper = await openCompareVersions()

    expect(wrapper.find('[data-testid="panel-header"]').exists()).toBe(false)
    wrapper.unmount()
  })
})
