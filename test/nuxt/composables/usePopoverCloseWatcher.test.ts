import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { usePopoverCloseWatcher } from '~/composables/usePopoverCloseWatcher'

let watchers: EventTarget[] = []
const onClose = vi.fn()

async function mountPopover(open = true, attachTo?: HTMLElement) {
  const isOpen = ref(false)
  const wrapper = await mountSuspended(defineComponent({
    setup() {
      usePopoverCloseWatcher({ isOpen: () => isOpen.value, onClose })
      return () => h('div')
    },
  }), { attachTo })
  isOpen.value = open
  await nextTick()

  return { wrapper, isOpen }
}

function press(key: string, code = key) {
  const event = new KeyboardEvent('keydown', { key, code, bubbles: true, cancelable: true })
  document.body.dispatchEvent(event)
  return event.defaultPrevented
}

describe('usePopoverCloseWatcher', () => {
  beforeEach(() => {
    watchers = []
    onClose.mockReset()
    vi.stubGlobal('CloseWatcher', class extends EventTarget {
      constructor() {
        super()
        watchers.push(this)
      }

      destroy() {}
    })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('closes with the back button', async () => {
    const { wrapper } = await mountPopover()

    watchers[0]!.dispatchEvent(new Event('close'))

    expect(onClose).toHaveBeenCalledOnce()
    wrapper.unmount()
  })

  it('takes Escape before any other listener, so what is behind stays open', async () => {
    const { wrapper } = await mountPopover()
    const seenByOthers = vi.fn((event: Event) => event.defaultPrevented)
    document.body.addEventListener('keydown', seenByOthers, { once: true })

    press('Escape')

    expect(seenByOthers).toHaveReturnedWith(true)
    wrapper.unmount()
  })

  it('closes with an Escape remapped to another key', async () => {
    const { wrapper } = await mountPopover()

    expect(press('Escape', 'CapsLock')).toBe(true)

    expect(onClose).toHaveBeenCalledOnce()
    wrapper.unmount()
  })

  it('leaves Escape to a dialog opened over the popover', async () => {
    const { wrapper } = await mountPopover()
    const dialog = document.createElement('dialog')
    document.body.append(dialog)
    dialog.setAttribute('open', '')

    expect(press('Escape')).toBe(false)
    expect(onClose).not.toHaveBeenCalled()

    dialog.remove()
    expect(press('Escape')).toBe(true)
    wrapper.unmount()
  })

  it('takes Escape and the back button before the dialog it is inside of', async () => {
    const dialog = document.createElement('dialog')
    dialog.setAttribute('open', '')
    document.body.append(dialog)
    const { wrapper } = await mountPopover(true, dialog)

    expect(watchers).toHaveLength(1)
    expect(press('Escape')).toBe(true)
    expect(onClose).toHaveBeenCalledOnce()

    wrapper.unmount()
    dialog.remove()
  })

  it('leaves the other keys alone', async () => {
    const { wrapper } = await mountPopover()

    expect(press('Tab')).toBe(false)
    expect(onClose).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('leaves Escape and the back button alone while closed', async () => {
    const { wrapper, isOpen } = await mountPopover(false)
    expect(press('Escape')).toBe(false)
    expect(watchers).toHaveLength(0)

    isOpen.value = true
    await nextTick()
    expect(press('Escape')).toBe(true)

    isOpen.value = false
    await nextTick()
    expect(press('Escape')).toBe(false)
    wrapper.unmount()
  })

  it('lets go of Escape on unmount', async () => {
    const { wrapper } = await mountPopover()

    wrapper.unmount()

    expect(press('Escape')).toBe(false)
  })
})
