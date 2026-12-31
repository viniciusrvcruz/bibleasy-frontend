import { afterEach, describe, expect, it, vi } from 'vitest'
import { computed, defineComponent, h, nextTick, ref } from 'vue'
import { mockComponent, mountSuspended } from '@nuxt/test-utils/runtime'
import SelectedVersesCompareVersions from '~/components/bible/SelectedVersesCompareVersions.vue'
import { provideSelectedVersesContext } from '~/composables/bible/useSelectedVersesContext'

const hide = vi.hoisted(() => vi.fn())

mockComponent('Icon', {
  props: ['icon'],
  template: '<span />',
})

mockComponent('Popover', {
  emits: ['show', 'hide'],
  setup(_props, { emit, expose }) {
    hide.mockImplementation(() => emit('hide'))
    expose({ toggle: () => emit('show'), hide })

    return () => h('div')
  },
})

const Host = defineComponent({
  setup() {
    provideSelectedVersesContext({
      selectedVerses: ref([16]),
      bookAbbreviation: computed(() => 'jhn' as const),
      chapterNumber: computed(() => 3),
      bookName: computed(() => 'João'),
    })

    return () => h(SelectedVersesCompareVersions, { inModal: true })
  },
})

function pressEscape() {
  const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
  document.body.dispatchEvent(event)
  return event.defaultPrevented
}

describe('SelectedVersesCompareVersions', () => {
  afterEach(() => {
    hide.mockReset()
    document.body.innerHTML = ''
  })

  it('closes only the versions filter on Escape, then leaves Escape to the modal', async () => {
    const dialog = document.createElement('dialog')
    dialog.setAttribute('open', '')
    document.body.append(dialog)
    const wrapper = await mountSuspended(Host, { attachTo: dialog })

    await wrapper.find('button[aria-label="Filtrar versões"]').trigger('click')

    expect(pressEscape()).toBe(true)
    expect(hide).toHaveBeenCalledOnce()

    await nextTick()
    expect(pressEscape()).toBe(false)
    wrapper.unmount()
  })
})
