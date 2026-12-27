import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { useCloseWatcher } from '~/composables/useCloseWatcher'

class CloseWatcherStub extends EventTarget {
  destroy = vi.fn()

  constructor() {
    super()
    watchers.push(this)
  }
}

let watchers: CloseWatcherStub[] = []
const onClose = vi.fn()

async function mountCloseWatcher(enabled = ref(true)) {
  const wrapper = await mountSuspended(defineComponent({
    setup() {
      useCloseWatcher({ enabled: () => enabled.value, onClose })
      return () => h('div')
    },
  }))

  return { wrapper, enabled }
}

describe('useCloseWatcher', () => {
  beforeEach(() => {
    watchers = []
    onClose.mockReset()
    vi.stubGlobal('CloseWatcher', CloseWatcherStub)
  })

  afterEach(() => {
    document.querySelectorAll('dialog').forEach(dialog => dialog.remove())
    vi.unstubAllGlobals()
  })

  it('calls onClose when the browser asks to close', async () => {
    const { wrapper } = await mountCloseWatcher()

    watchers[0]!.dispatchEvent(new Event('close'))

    expect(onClose).toHaveBeenCalledOnce()
    wrapper.unmount()
  })

  it('stops watching on unmount, so the back button navigates again', async () => {
    const { wrapper } = await mountCloseWatcher()
    expect(watchers[0]!.destroy).not.toHaveBeenCalled()

    wrapper.unmount()

    expect(watchers[0]!.destroy).toHaveBeenCalledOnce()
  })

  it('only watches while enabled', async () => {
    const { wrapper, enabled } = await mountCloseWatcher(ref(false))
    expect(watchers).toHaveLength(0)

    enabled.value = true
    await nextTick()
    expect(watchers).toHaveLength(1)

    enabled.value = false
    await nextTick()
    expect(watchers[0]!.destroy).toHaveBeenCalledOnce()
    wrapper.unmount()
  })

  describe('with a <dialog> already open', () => {
    function openDialog() {
      const dialog = document.createElement('dialog')
      dialog.setAttribute('open', '')
      document.body.append(dialog)

      return () => {
        dialog.removeAttribute('open')
        dialog.dispatchEvent(new Event('close'))
      }
    }

    it('waits for the dialog to close, so the dialog closes first', async () => {
      const closeDialog = openDialog()
      const { wrapper } = await mountCloseWatcher()
      expect(watchers).toHaveLength(0)

      closeDialog()
      expect(watchers).toHaveLength(1)

      watchers[0]!.dispatchEvent(new Event('close'))
      expect(onClose).toHaveBeenCalledOnce()
      wrapper.unmount()
    })

    it('waits for every dialog when they are stacked', async () => {
      const closeOuter = openDialog()
      const closeInner = openDialog()
      const { wrapper } = await mountCloseWatcher()

      closeInner()
      expect(watchers).toHaveLength(0)

      closeOuter()
      expect(watchers).toHaveLength(1)
      wrapper.unmount()
    })

    it('stops waiting on unmount', async () => {
      const closeDialog = openDialog()
      const { wrapper } = await mountCloseWatcher()

      wrapper.unmount()
      closeDialog()

      expect(watchers).toHaveLength(0)
    })
  })

  it('keeps the same watcher when a dialog opened later closes', async () => {
    const { wrapper } = await mountCloseWatcher()

    document.dispatchEvent(new Event('close'))

    expect(watchers).toHaveLength(1)
    wrapper.unmount()
  })

  it('does nothing where the browser has no CloseWatcher', async () => {
    vi.stubGlobal('CloseWatcher', undefined)

    const { wrapper } = await mountCloseWatcher()

    expect(watchers).toHaveLength(0)
    wrapper.unmount()
  })
})
