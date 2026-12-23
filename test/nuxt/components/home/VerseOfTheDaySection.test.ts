import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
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

mockNuxtImport('useVersionStore', () => () => ({
  currentVersion: { id: 1, abbreviation: 'ARA', name: 'Almeida', language: 'pt_br', copyright: '' },
}))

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
  })

  it('holds the place of the images with a skeleton while they load', async () => {
    index.mockReturnValue(new Promise(() => {}))

    const wrapper = await mountSection()

    expect(wrapper.text()).toContain('Texto do versículo')
    expect(skeletons(wrapper).every(skeleton => skeleton.exists())).toBe(true)
    expect(wrapper.find('.md\\:grid').exists()).toBe(true)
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
})
