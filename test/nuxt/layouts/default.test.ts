import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mockComponent, mountSuspended } from '@nuxt/test-utils/runtime'
import DefaultLayout from '~/layouts/default.vue'

const openSearch = vi.hoisted(() => vi.fn())

vi.mock('~/composables/services/useVersionService', async () => {
  const { ref } = await import('vue')
  return {
    useVersionService: () => ({
      useIndex: async () => ({ data: ref([{ id: 1, abbreviation: 'NVI', name: 'NVI' }]) }),
    }),
  }
})

vi.mock('~/composables/services/useBookService', async () => {
  const { ref } = await import('vue')
  return {
    useBookService: () => ({
      useIndex: async () => ({ data: ref([{ id: 1, name: 'João', abbreviation: 'jhn', order: 1, chapters: [] }]) }),
    }),
  }
})

mockComponent('LayoutHeader', { template: '<header />' })
mockComponent('LayoutBottomNav', { template: '<nav />' })
mockComponent('HelpSupportModal', { template: '<div />' })
mockComponent('BibleSearchModal', {
  setup: (_, { expose }) => expose({ open: openSearch }),
  template: '<div />',
})

let wrapper: { unmount: () => void } | null = null

function pressKey(key: string, init: KeyboardEventInit = {}) {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init })
  window.dispatchEvent(event)
  return event
}

function appendToBody<T extends HTMLElement>(element: T): T {
  element.dataset.fixture = ''
  document.body.appendChild(element)
  return element
}

describe('default layout search shortcut', () => {
  beforeEach(async () => {
    wrapper = await mountSuspended(DefaultLayout)
  })

  afterEach(() => {
    wrapper?.unmount()
    wrapper = null
    document.querySelectorAll('[data-fixture]').forEach(element => element.remove())
    openSearch.mockReset()
  })

  it.each(['j', 'J', '1', '3'])('opens the search with the typed character %s', (key) => {
    const event = pressKey(key)

    expect(openSearch).toHaveBeenCalledExactlyOnceWith(key)
    expect(event.defaultPrevented).toBe(true)
  })

  it.each(['4', 'Enter', 'ArrowLeft', ' '])('ignores the key "%s"', (key) => {
    pressKey(key)

    expect(openSearch).not.toHaveBeenCalled()
  })

  it.each(['ctrlKey', 'altKey', 'shiftKey', 'metaKey'] as const)('ignores letters combined with %s', (modifier) => {
    pressKey('j', { [modifier]: true })

    expect(openSearch).not.toHaveBeenCalled()
  })

  it('ignores letters while an input is focused', () => {
    appendToBody(document.createElement('input')).focus()

    pressKey('j')

    expect(openSearch).not.toHaveBeenCalled()
  })

  it('ignores letters while a dialog is open, and works again once it closes', () => {
    const dialog = appendToBody(document.createElement('dialog'))
    dialog.setAttribute('open', '')

    const event = pressKey('j')
    expect(openSearch).not.toHaveBeenCalled()
    expect(event.defaultPrevented).toBe(false)

    dialog.removeAttribute('open')
    pressKey('j')
    expect(openSearch).toHaveBeenCalledOnce()
  })

  it('removes the listener on unmount', () => {
    wrapper?.unmount()
    wrapper = null

    pressKey('j')

    expect(openSearch).not.toHaveBeenCalled()
  })
})
