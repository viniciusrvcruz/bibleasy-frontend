import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest'
import { defineComponent, h, ref, type Ref } from 'vue'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { useChapterKeyboardNavigation } from '~/composables/bible/useChapterKeyboardNavigation'

let push: MockInstance

type Links = {
  previousLink: Ref<string | null>
  nextLink: Ref<string | null>
}

const mounted: Array<{ unmount: () => void }> = []

async function mountNavigation(
  previous: string | null = '/bible/gn.1',
  next: string | null = '/bible/gn.3',
) {
  const links: Links = {
    previousLink: ref(previous),
    nextLink: ref(next),
  }

  const TestComponent = defineComponent({
    setup() {
      useChapterKeyboardNavigation(links)
      return () => h('div')
    },
  })

  const wrapper = await mountSuspended(TestComponent)
  mounted.push(wrapper)

  return { ...links, unmount: () => wrapper.unmount() }
}

function pressKey(key: string, init: KeyboardEventInit = {}) {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init })
  window.dispatchEvent(event)
  return event
}

beforeEach(() => {
  // Spy on the real router so the Nuxt test runtime keeps working
  push = vi.spyOn(useRouter(), 'push').mockResolvedValue(undefined)
})

afterEach(() => {
  mounted.splice(0).forEach(wrapper => wrapper.unmount())
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

describe('useChapterKeyboardNavigation', () => {
  it('navigates to the previous chapter on ArrowLeft', async () => {
    await mountNavigation()

    const event = pressKey('ArrowLeft')

    expect(push).toHaveBeenCalledExactlyOnceWith('/bible/gn.1')
    expect(event.defaultPrevented).toBe(true)
  })

  it('navigates to the next chapter on ArrowRight', async () => {
    await mountNavigation()

    const event = pressKey('ArrowRight')

    expect(push).toHaveBeenCalledExactlyOnceWith('/bible/gn.3')
    expect(event.defaultPrevented).toBe(true)
  })

  it('uses the latest link values', async () => {
    const { nextLink } = await mountNavigation()

    nextLink.value = '/bible/gn.4'
    pressKey('ArrowRight')

    expect(push).toHaveBeenCalledExactlyOnceWith('/bible/gn.4')
  })

  it('does nothing when there is no previous chapter', async () => {
    await mountNavigation(null, '/bible/gn.2')

    const event = pressKey('ArrowLeft')

    expect(push).not.toHaveBeenCalled()
    expect(event.defaultPrevented).toBe(false)
  })

  it('does nothing when there is no next chapter', async () => {
    await mountNavigation('/bible/ap.21', null)

    const event = pressKey('ArrowRight')

    expect(push).not.toHaveBeenCalled()
    expect(event.defaultPrevented).toBe(false)
  })

  it('ignores other keys', async () => {
    await mountNavigation()

    pressKey('ArrowUp')
    pressKey('ArrowDown')
    pressKey('a')

    expect(push).not.toHaveBeenCalled()
  })

  it.each([
    ['ctrlKey'],
    ['altKey'],
    ['shiftKey'],
    ['metaKey'],
  ] as const)('ignores arrows combined with %s', async (modifier) => {
    await mountNavigation()

    pressKey('ArrowRight', { [modifier]: true })

    expect(push).not.toHaveBeenCalled()
  })

  it('ignores repeated keydown events (key held down)', async () => {
    await mountNavigation()

    pressKey('ArrowRight', { repeat: true })

    expect(push).not.toHaveBeenCalled()
  })

  it('ignores events already handled by another listener', async () => {
    await mountNavigation()

    const event = new KeyboardEvent('keydown', { key: 'ArrowRight', cancelable: true })
    event.preventDefault()
    window.dispatchEvent(event)

    expect(push).not.toHaveBeenCalled()
  })

  it.each([
    ['input', () => document.createElement('input')],
    ['textarea', () => document.createElement('textarea')],
  ])('ignores arrows while an %s is focused', async (_, createElement) => {
    await mountNavigation()

    const element = createElement()
    document.body.appendChild(element)
    element.focus()

    pressKey('ArrowLeft')

    expect(push).not.toHaveBeenCalled()
  })

  it('ignores arrows while a dialog is open', async () => {
    await mountNavigation()

    const dialog = document.createElement('dialog')
    dialog.setAttribute('open', '')
    document.body.appendChild(dialog)

    pressKey('ArrowRight')

    expect(push).not.toHaveBeenCalled()
  })

  it('ignores arrows while a DaisyUI modal toggle is checked', async () => {
    await mountNavigation()

    const toggle = document.createElement('input')
    toggle.type = 'checkbox'
    toggle.className = 'modal-toggle'
    toggle.checked = true
    document.body.appendChild(toggle)

    pressKey('ArrowRight')

    expect(push).not.toHaveBeenCalled()
  })

  it('navigates again once the DaisyUI modal is closed', async () => {
    await mountNavigation()

    const toggle = document.createElement('input')
    toggle.type = 'checkbox'
    toggle.className = 'modal-toggle'
    document.body.appendChild(toggle)

    pressKey('ArrowRight')

    expect(push).toHaveBeenCalledExactlyOnceWith('/bible/gn.3')
  })

  it('removes the listener on unmount', async () => {
    const { unmount } = await mountNavigation()

    unmount()
    mounted.splice(0)
    pressKey('ArrowRight')

    expect(push).not.toHaveBeenCalled()
  })
})
