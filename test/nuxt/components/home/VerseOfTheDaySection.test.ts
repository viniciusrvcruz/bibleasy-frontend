import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { reactive } from 'vue'
import { mockComponent, mockNuxtImport, mountSuspended } from '@nuxt/test-utils/runtime'
import { flushPromises } from '@vue/test-utils'
import VerseOfTheDaySection from '~/components/home/VerseOfTheDaySection.vue'
import { VERSE_IMAGES_DEBOUNCE_MS } from '~/composables/bible/useVerseImages'
import type { VerseImage } from '~/types/verseImage/VerseImage.type'

const { index, get } = vi.hoisted(() => ({
  index: vi.fn(),
  get: vi.fn(),
}))

vi.mock('~/composables/services/useVerseImageService', () => ({
  useVerseImageService: () => ({ index }),
}))

vi.mock('~/composables/services/useBookService', () => ({
  useBookService: () => ({ index: vi.fn() }),
}))

mockNuxtImport('useApi', () => () => ({ get }))

const portuguese = { id: 1, abbreviation: 'ARA', name: 'Almeida', language: 'pt_br', copyright: '' }
const english = { id: 2, abbreviation: 'KJV', name: 'King James', language: 'en', copyright: '' }
const versionStore = reactive({ currentVersion: portuguese })

mockNuxtImport('useVersionStore', () => () => versionStore)

mockComponent('Icon', {
  props: ['icon'],
  template: '<span />',
})

mockComponent('BibleChapterVersionModal', {
  template: '<div />',
})

function makeImages(count: number): VerseImage[] {
  return Array.from({ length: count }, (_, position) => ({
    id: `image-${position}`,
    passage_id: 'JHN.3.16',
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

async function mountSection() {
  const wrapper = await mountSuspended(VerseOfTheDaySection)
  await flushPromises()

  return wrapper
}

const skeletons = (wrapper: Awaited<ReturnType<typeof mountSection>>) => [
  wrapper.find('[data-testid="verse-image-thumbnails-skeleton"]'),
  wrapper.find('[data-testid="verse-image-stack-skeleton"]'),
]

describe('VerseOfTheDaySection images', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    get.mockImplementation(async () => ({
      number: 1,
      book: { name: 'Livro', abbreviation: 'jhn' },
      verses: Array.from({ length: 200 }, (_, position) => ({ number: position + 1, text: 'Texto do versículo', titles: [], references: [] })),
      tracking: null,
    }))
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
    index.mockReset()
    get.mockReset()
    versionStore.currentVersion = portuguese
  })

  it('holds the place of the images with a skeleton while they load', async () => {
    index.mockReturnValue(new Promise(() => {}))

    const wrapper = await mountSection()

    expect(wrapper.text()).toContain('Texto do versículo')
    expect(skeletons(wrapper).every(skeleton => skeleton.exists())).toBe(true)
    expect(wrapper.find('.md\\:grid').exists()).toBe(true)
    // The modal's layout depends on the screen, so rendering it on the server would break hydration.
    expect(wrapper.find('dialog').exists()).toBe(false)
    wrapper.unmount()
  })

  it('swaps the skeleton for the images once they arrive', async () => {
    index.mockResolvedValue(makeImages(4))
    const wrapper = await mountSection()

    await vi.advanceTimersByTimeAsync(VERSE_IMAGES_DEBOUNCE_MS)
    await flushPromises()

    expect(skeletons(wrapper).some(skeleton => skeleton.exists())).toBe(false)
    expect(wrapper.find('button[aria-label="Ver todas as 4 imagens"]').exists()).toBe(true)
    wrapper.unmount()
  })

  it('drops the image column when the verse has no art', async () => {
    index.mockResolvedValue([])
    const wrapper = await mountSection()

    await vi.advanceTimersByTimeAsync(VERSE_IMAGES_DEBOUNCE_MS)
    await flushPromises()

    expect(skeletons(wrapper).some(skeleton => skeleton.exists())).toBe(false)
    expect(wrapper.find('.md\\:grid').exists()).toBe(false)
    wrapper.unmount()
  })

  it('keeps the open modal when a change of version turns out to have no images', async () => {
    vi.spyOn(HTMLDialogElement.prototype, 'showModal').mockImplementation(function (this: HTMLDialogElement) {
      this.setAttribute('open', '')
    })
    index.mockResolvedValue(makeImages(2))
    const wrapper = await mountSection()
    await vi.advanceTimersByTimeAsync(VERSE_IMAGES_DEBOUNCE_MS)
    await flushPromises()
    await wrapper.find('button[aria-label="Abrir imagem 2 de 2"]').trigger('click')
    await flushPromises()

    index.mockResolvedValue([])
    versionStore.currentVersion = english
    await flushPromises()
    await vi.advanceTimersByTimeAsync(VERSE_IMAGES_DEBOUNCE_MS)
    await flushPromises()

    expect(index).toHaveBeenLastCalledWith(expect.any(String), 'en', expect.any(AbortSignal))
    expect(wrapper.find('dialog[open]').text()).toContain('2 / 2')
    wrapper.unmount()
  })
})
