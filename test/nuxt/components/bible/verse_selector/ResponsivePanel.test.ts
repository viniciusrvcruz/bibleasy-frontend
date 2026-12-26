import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mockComponent, mountSuspended } from '@nuxt/test-utils/runtime'
import ResponsivePanel from '~/components/bible/verse_selector/ResponsivePanel.vue'

mockComponent('Icon', {
  props: ['icon'],
  template: '<span />',
})

mockComponent('BibleVerseSelector', {
  setup: (_, { expose }) => expose({ scrollToCurrentBook: () => {} }),
  template: '<div />',
})

const destroy = vi.fn()
let watchers: EventTarget[] = []

describe('BibleVerseSelectorResponsivePanel', () => {
  beforeEach(() => {
    watchers = []
    destroy.mockReset()
    vi.stubGlobal('CloseWatcher', class extends EventTarget {
      destroy = destroy

      constructor() {
        super()
        watchers.push(this)
      }
    })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('closes with the back button or Esc, instead of what is behind it', async () => {
    const wrapper = await mountSuspended(ResponsivePanel)
    const toggle = wrapper.find<HTMLInputElement>('#select_verse_modal')
    expect(watchers).toHaveLength(0)

    await toggle.setValue(true)
    expect(watchers).toHaveLength(1)

    watchers[0]!.dispatchEvent(new Event('close'))
    await wrapper.vm.$nextTick()

    expect(toggle.element.checked).toBe(false)
    expect(destroy).toHaveBeenCalledOnce()
    wrapper.unmount()
  })
})
