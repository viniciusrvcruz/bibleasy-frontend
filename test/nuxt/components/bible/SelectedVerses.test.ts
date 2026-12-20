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
})
