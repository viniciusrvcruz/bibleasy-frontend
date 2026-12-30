import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { h, nextTick, type Component } from 'vue'
import { mockComponent, mountSuspended } from '@nuxt/test-utils/runtime'
import HelpDropdown from '~/components/layout/header/HelpDropdown.vue'
import ThemeSelectorPopover from '~/components/layout/header/ThemeSelectorPopover.vue'
import UserDropdown from '~/components/layout/header/UserDropdown.vue'

const hide = vi.hoisted(() => vi.fn())

mockComponent('Icon', {
  props: ['icon'],
  template: '<span />',
})

mockComponent('Popover', {
  emits: ['show', 'hide'],
  setup(_props, { emit, expose, slots }) {
    hide.mockImplementation(() => emit('hide'))
    expose({ toggle: () => emit('show'), hide })

    return () => h('div', slots.default?.())
  },
})

describe('header popovers', () => {
  let watchers: Array<EventTarget & { destroy: () => void }> = []

  beforeEach(() => {
    watchers = []
    hide.mockReset()
    vi.stubGlobal('CloseWatcher', class extends EventTarget {
      destroy = vi.fn()

      constructor() {
        super()
        watchers.push(this)
      }
    })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it.each<[string, Component]>([
    ['HelpDropdown', HelpDropdown],
    ['ThemeSelectorPopover', ThemeSelectorPopover],
    ['UserDropdown', UserDropdown],
  ])('%s closes with the back button, only while open', async (_, component) => {
    const wrapper = await mountSuspended(component)
    expect(watchers).toHaveLength(0)

    const { toggle } = wrapper.vm as unknown as { toggle: (event: Event) => void }
    toggle(new Event('click'))
    await nextTick()
    expect(watchers).toHaveLength(1)

    watchers[0]!.dispatchEvent(new Event('close'))
    await nextTick()

    expect(hide).toHaveBeenCalledOnce()
    expect(watchers[0]!.destroy).toHaveBeenCalledOnce()
    wrapper.unmount()
  })

  it('offers the contribute page in the help menu and closes on click', async () => {
    const wrapper = await mountSuspended(HelpDropdown)

    await wrapper.find('a[href="/help/contribute"]').trigger('click')

    expect(hide).toHaveBeenCalledOnce()
    wrapper.unmount()
  })
})
