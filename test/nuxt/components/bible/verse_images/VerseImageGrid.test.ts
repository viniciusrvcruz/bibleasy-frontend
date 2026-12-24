import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { computed, defineComponent, h, ref } from 'vue'
import { mockComponent, mockNuxtImport, mountSuspended } from '@nuxt/test-utils/runtime'
import { flushPromises } from '@vue/test-utils'
import VerseImageGrid from '~/components/bible/verse_images/VerseImageGrid.vue'
import { provideSelectedVersesContext } from '~/composables/bible/useSelectedVersesContext'
import { VERSE_IMAGES_DEBOUNCE_MS } from '~/composables/bible/useVerseImages'
import type { VerseImage } from '~/types/verseImage/VerseImage.type'

const { index } = vi.hoisted(() => ({
  index: vi.fn(),
}))

vi.mock('~/composables/services/useVerseImageService', () => ({
  useVerseImageService: () => ({ index }),
}))

mockNuxtImport('useVersionStore', () => () => ({
  currentVersion: { id: 1, abbreviation: 'ARA', name: 'Almeida', language: 'pt_br', copyright: '' },
}))

mockComponent('Icon', {
  props: ['icon'],
  template: '<span />',
})

function makeImages(count: number): VerseImage[] {
  return Array.from({ length: count }, (_, position) => ({
    id: `image-${position}`,
    passage_id: 'PSA.23.1-3',
    urls: {
      thumb: `https://cdn.example.com/${position}.jpg?size=thumb`,
      card: `https://cdn.example.com/${position}.jpg?size=card`,
      full: `https://cdn.example.com/${position}.jpg?size=full`,
    },
    width: 1280,
    height: 1280,
    aspect_ratio: 1,
    attribution: null,
  }))
}

async function mountGrid(verses: number[]) {
  const selectedVerses = ref(verses)
  const reference = ref('Salmos 23:1-3')

  const Host = defineComponent({
    setup() {
      provideSelectedVersesContext({
        selectedVerses,
        bookAbbreviation: computed(() => 'psa' as const),
        chapterNumber: computed(() => 23),
        bookName: computed(() => 'Salmos'),
      })
      return () => h(VerseImageGrid, { reference: reference.value })
    },
  })

  const wrapper = await mountSuspended(Host)

  return { wrapper, selectedVerses, reference }
}

describe('VerseImageGrid', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    index.mockResolvedValue(makeImages(3))
    vi.spyOn(HTMLDialogElement.prototype, 'showModal').mockImplementation(function (this: HTMLDialogElement) {
      this.setAttribute('open', '')
    })
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
    index.mockReset()
  })

  it('shows the images of a contiguous selection in the language of the version', async () => {
    const { wrapper } = await mountGrid([1, 2, 3])

    await vi.advanceTimersByTimeAsync(VERSE_IMAGES_DEBOUNCE_MS)
    await flushPromises()

    expect(index).toHaveBeenCalledWith('PSA.23.1-3', 'pt_br', expect.any(AbortSignal))
    expect(wrapper.find('h3').text()).toBe('Imagens 3')
    expect(wrapper.findAll('button[aria-label^="Abrir imagem"]')).toHaveLength(3)
    wrapper.unmount()
  })

  it('keeps the title while the first images load, without saying there are none', async () => {
    const { wrapper } = await mountGrid([1])

    expect(wrapper.find('section').text()).toBe('Imagens')

    await vi.advanceTimersByTimeAsync(VERSE_IMAGES_DEBOUNCE_MS)
    await flushPromises()

    expect(wrapper.findAll('button[aria-label^="Abrir imagem"]')).toHaveLength(3)
    expect(wrapper.text()).not.toContain('Nenhuma imagem')
    wrapper.unmount()
  })

  it('asks for the range that covers a selection with gaps', async () => {
    const { wrapper } = await mountGrid([3, 7, 12])

    await vi.advanceTimersByTimeAsync(VERSE_IMAGES_DEBOUNCE_MS)
    await flushPromises()

    expect(index).toHaveBeenCalledExactlyOnceWith('PSA.23.3-12', 'pt_br', expect.any(AbortSignal))
    expect(wrapper.findAll('button[aria-label^="Abrir imagem"]')).toHaveLength(3)
    wrapper.unmount()
  })

  it('says so when the passage has no images, and keeps saying it while the next ones load', async () => {
    index.mockResolvedValueOnce([])
    const { wrapper, selectedVerses } = await mountGrid([1])
    await vi.advanceTimersByTimeAsync(VERSE_IMAGES_DEBOUNCE_MS)
    await flushPromises()

    expect(wrapper.find('h3').text()).toBe('Imagens')
    expect(wrapper.text()).toContain('Nenhuma imagem para esta seleção.')

    selectedVerses.value = [1, 2]
    await flushPromises()

    expect(wrapper.text()).toContain('Nenhuma imagem para esta seleção.')

    await vi.advanceTimersByTimeAsync(VERSE_IMAGES_DEBOUNCE_MS)
    await flushPromises()

    expect(wrapper.text()).not.toContain('Nenhuma imagem')
    expect(wrapper.findAll('button[aria-label^="Abrir imagem"]')).toHaveLength(3)
    wrapper.unmount()
  })

  it('opens the modal on the chosen image, with the version in the reference', async () => {
    const { wrapper } = await mountGrid([1, 2, 3])
    await vi.advanceTimersByTimeAsync(VERSE_IMAGES_DEBOUNCE_MS)
    await flushPromises()

    await wrapper.find('button[aria-label="Abrir imagem 2 de 3"]').trigger('click')
    await flushPromises()

    expect(wrapper.find('dialog').attributes('open')).toBeDefined()
    expect(wrapper.find('dialog').text()).toContain('2 / 3')
    expect(wrapper.find('dialog').text()).toContain('Salmos 23:1-3 · ARA')
    wrapper.unmount()
  })

  it('keeps the reference of the images on screen until the next ones arrive', async () => {
    const { wrapper, selectedVerses, reference } = await mountGrid([1, 2, 3])
    await vi.advanceTimersByTimeAsync(VERSE_IMAGES_DEBOUNCE_MS)
    await flushPromises()

    selectedVerses.value = [5]
    reference.value = 'Salmos 23:5'
    await flushPromises()
    await wrapper.find('button[aria-label="Abrir imagem 1 de 3"]').trigger('click')
    await flushPromises()

    expect(wrapper.find('dialog').text()).toContain('Salmos 23:1-3 · ARA')

    await vi.advanceTimersByTimeAsync(VERSE_IMAGES_DEBOUNCE_MS)
    await flushPromises()
    await wrapper.find('button[aria-label="Abrir imagem 1 de 3"]').trigger('click')
    await flushPromises()

    expect(wrapper.find('dialog').text()).toContain('Salmos 23:5 · ARA')
    wrapper.unmount()
  })

  it('keeps the open modal when the next selection turns out to have no images', async () => {
    const { wrapper, selectedVerses } = await mountGrid([1, 2, 3])
    await vi.advanceTimersByTimeAsync(VERSE_IMAGES_DEBOUNCE_MS)
    await flushPromises()

    index.mockResolvedValue([])
    selectedVerses.value = [5]
    await flushPromises()
    await wrapper.find('button[aria-label="Abrir imagem 3 de 3"]').trigger('click')
    await vi.advanceTimersByTimeAsync(VERSE_IMAGES_DEBOUNCE_MS)
    await flushPromises()

    expect(wrapper.text()).toContain('Nenhuma imagem para esta seleção.')
    expect(wrapper.find('dialog').attributes('open')).toBeDefined()
    expect(wrapper.find('dialog').text()).toContain('3 / 3')
    wrapper.unmount()
  })
})
