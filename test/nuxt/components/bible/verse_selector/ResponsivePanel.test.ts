import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick, type Ref } from 'vue'
import { mockComponent, mountSuspended } from '@nuxt/test-utils/runtime'
import ResponsivePanel from '~/components/bible/verse_selector/ResponsivePanel.vue'

const media = vi.hoisted(() => ({ isLargeScreen: null as Ref<boolean> | null, query: '' }))
const goToChapter = vi.hoisted(() => vi.fn())
const scrollToCurrentBook = vi.hoisted(() => vi.fn())

vi.mock('@vueuse/core', async (importOriginal) => {
  const { ref } = await import('vue')
  media.isLargeScreen = ref(false)
  return {
    ...await importOriginal<typeof import('@vueuse/core')>(),
    useMediaQuery: (query: string) => {
      media.query = query
      return media.isLargeScreen
    },
  }
})

vi.mock('~/composables/useNavigateToBible', () => ({
  useNavigateToBible: () => ({ goToChapter }),
}))

mockComponent('Icon', {
  props: ['icon'],
  template: '<span />',
})

mockComponent('BibleVerseSelector', {
  emits: ['selectVerse'],
  setup: (_, { expose }) => expose({ scrollToCurrentBook }),
  template: `<button data-testid="selector" @click="$emit('selectVerse', { book: 'jhn', chapter: 3, verse: 16 })" />`,
})

async function mountPanel() {
  const wrapper = await mountSuspended(ResponsivePanel)
  const { open } = wrapper.vm as unknown as SharedModalExposed

  return { wrapper, open, dialog: wrapper.find('dialog') }
}

describe('BibleVerseSelectorResponsivePanel', () => {
  beforeEach(() => {
    vi.spyOn(HTMLDialogElement.prototype, 'showModal').mockImplementation(function (this: HTMLDialogElement) {
      this.setAttribute('open', '')
    })
    vi.spyOn(HTMLDialogElement.prototype, 'close').mockImplementation(function (this: HTMLDialogElement) {
      this.removeAttribute('open')
    })
  })

  afterEach(() => {
    media.isLargeScreen!.value = false
    vi.restoreAllMocks()
    goToChapter.mockReset()
    scrollToCurrentBook.mockReset()
  })

  it('mounts the modal list only on the first opening, scrolled to the current book', async () => {
    const { wrapper, open, dialog } = await mountPanel()
    expect(dialog.find('[data-testid="selector"]').exists()).toBe(false)

    open()
    await nextTick()

    expect(HTMLDialogElement.prototype.showModal).toHaveBeenCalledOnce()
    expect(dialog.find('[data-testid="selector"]').exists()).toBe(true)
    expect(scrollToCurrentBook).toHaveBeenCalledOnce()
    wrapper.unmount()
  })

  it('closes and navigates when a verse is chosen', async () => {
    const { wrapper, open, dialog } = await mountPanel()
    open()
    await nextTick()

    await dialog.find('[data-testid="selector"]').trigger('click')

    expect(dialog.attributes('open')).toBeUndefined()
    expect(goToChapter).toHaveBeenCalledWith('jhn', 3, 16)
    wrapper.unmount()
  })

  it('closes with the close button', async () => {
    const { wrapper, open, dialog } = await mountPanel()
    open()

    await wrapper.find('[aria-label="Fechar seleção de versículo"]').trigger('click')

    expect(dialog.attributes('open')).toBeUndefined()
    wrapper.unmount()
  })

  it('closes when the screen grows to lg, where the hidden dialog would block the page', async () => {
    const { wrapper, open, dialog } = await mountPanel()
    open()

    media.isLargeScreen!.value = true
    await nextTick()

    expect(dialog.attributes('open')).toBeUndefined()
    wrapper.unmount()
  })

  it('watches the same rem breakpoint as lg:hidden, so both agree at any browser font size', async () => {
    const { wrapper } = await mountPanel()

    expect(media.query).toBe('(min-width: 64rem)')
    wrapper.unmount()
  })
})
