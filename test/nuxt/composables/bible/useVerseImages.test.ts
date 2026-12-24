import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, ref, type Ref } from 'vue'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { flushPromises } from '@vue/test-utils'
import { useVerseImages, VERSE_IMAGES_DEBOUNCE_MS } from '~/composables/bible/useVerseImages'
import type { VerseImageLanguage } from '~/composables/services/useVerseImageService'
import type { VerseImage } from '~/types/verseImage/VerseImage.type'

const { index } = vi.hoisted(() => ({
  index: vi.fn(),
}))

vi.mock('~/composables/services/useVerseImageService', () => ({
  useVerseImageService: () => ({ index }),
}))

function makeImage(id: string): VerseImage {
  return {
    id,
    passage_id: 'PSA.23.1',
    urls: { thumb: `https://cdn.example.com/${id}?size=thumb`, card: `https://cdn.example.com/${id}?size=card`, full: `https://cdn.example.com/${id}?size=full` },
    width: 1280,
    height: 1280,
    aspect_ratio: 1,
    attribution: null,
  }
}

type Version = { abbreviation: string, language: VerseImageLanguage }

const mounted: Array<{ unmount: () => void }> = []

async function mountImages(initialPassage: string | null = 'PSA.23.1', initialVersion: Version | null = { abbreviation: 'ARA', language: 'pt_br' }) {
  const passage: Ref<string | null> = ref(initialPassage)
  const version: Ref<Version | null> = ref(initialVersion)
  let result!: ReturnType<typeof useVerseImages>

  const Host = defineComponent({
    setup() {
      result = useVerseImages(passage, () => version.value?.language)
      return () => h('div')
    },
  })

  const wrapper = await mountSuspended(Host)
  mounted.push(wrapper)

  return { passage, version, result, unmount: () => wrapper.unmount() }
}

async function waitForDebounce() {
  await vi.advanceTimersByTimeAsync(VERSE_IMAGES_DEBOUNCE_MS)
  await flushPromises()
}

describe('useVerseImages', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    index.mockResolvedValue([makeImage('a')])
  })

  afterEach(() => {
    mounted.splice(0).forEach(wrapper => wrapper.unmount())
    vi.useRealTimers()
    index.mockReset()
  })

  it('fetches the images of the passage in the language of the version', async () => {
    const { result } = await mountImages('PSA.23.1-3')

    await waitForDebounce()

    expect(index).toHaveBeenCalledExactlyOnceWith('PSA.23.1-3', 'pt_br', expect.any(AbortSignal))
    expect(result.images.value.map(image => image.id)).toEqual(['a'])
    expect(result.status.value).toBe('success')
    expect(result.hasImages.value).toBe(true)
  })

  it('does not fetch without a passage (empty selection)', async () => {
    const { result } = await mountImages(null)

    await waitForDebounce()

    expect(index).not.toHaveBeenCalled()
    expect(result.images.value).toEqual([])
    expect(result.status.value).toBe('idle')
  })

  it('does not fetch without a version language', async () => {
    const { result } = await mountImages('PSA.23.1', null)

    await waitForDebounce()

    expect(index).not.toHaveBeenCalled()
    expect(result.status.value).toBe('idle')
  })

  it('clears the images when the selection is cleared', async () => {
    const { passage, result } = await mountImages()
    await waitForDebounce()

    passage.value = null
    await waitForDebounce()

    expect(result.images.value).toEqual([])
    expect(result.hasImages.value).toBe(false)
    expect(index).toHaveBeenCalledOnce()
  })

  it('keeps the current images while the next passage loads, then replaces them', async () => {
    let resolveNext!: (images: VerseImage[]) => void
    const { passage, result } = await mountImages('PSA.23.1')
    await waitForDebounce()

    index.mockReturnValueOnce(new Promise((resolve) => { resolveNext = resolve }))
    passage.value = 'PSA.23.1-3'
    await waitForDebounce()

    expect(result.status.value).toBe('pending')
    expect(result.hasLoaded.value).toBe(true)
    expect(result.images.value.map(image => image.id)).toEqual(['a'])

    resolveNext([makeImage('b'), makeImage('c')])
    await flushPromises()

    expect(result.status.value).toBe('success')
    expect(result.images.value.map(image => image.id)).toEqual(['b', 'c'])
  })

  it('drops the current images when the next passage has none', async () => {
    const { passage, result } = await mountImages('PSA.23.1')
    await waitForDebounce()

    index.mockResolvedValueOnce([])
    passage.value = 'PSA.23.2'
    await waitForDebounce()

    expect(result.images.value).toEqual([])
    expect(result.hasImages.value).toBe(false)
  })

  it('waits for the selection to settle before fetching', async () => {
    const { result } = await mountImages()

    await vi.advanceTimersByTimeAsync(VERSE_IMAGES_DEBOUNCE_MS - 1)

    expect(index).not.toHaveBeenCalled()
    expect(result.status.value).toBe('pending')
    expect(result.hasLoaded.value).toBe(false)

    await vi.advanceTimersByTimeAsync(1)

    expect(index).toHaveBeenCalledOnce()
  })

  it('fetches only the last passage of a quick series of changes', async () => {
    const { passage } = await mountImages('PSA.23.1')

    await vi.advanceTimersByTimeAsync(100)
    passage.value = 'PSA.23.1-2'
    await vi.advanceTimersByTimeAsync(100)
    passage.value = 'PSA.23.1-3'
    await waitForDebounce()

    expect(index).toHaveBeenCalledExactlyOnceWith('PSA.23.1-3', 'pt_br', expect.any(AbortSignal))
  })

  it('cancels the request in flight when the passage changes and ignores its late answer', async () => {
    let resolveFirst!: (images: VerseImage[]) => void
    index.mockReturnValueOnce(new Promise((resolve) => { resolveFirst = resolve }))
    index.mockResolvedValueOnce([makeImage('second')])

    const { passage, result } = await mountImages('PSA.23.1')
    await waitForDebounce()
    const firstSignal = index.mock.calls[0]![2] as AbortSignal

    passage.value = 'PSA.23.2'
    await waitForDebounce()
    resolveFirst([makeImage('first')])
    await flushPromises()

    expect(firstSignal.aborted).toBe(true)
    expect(result.images.value.map(image => image.id)).toEqual(['second'])
  })

  it('fetches again when the language changes', async () => {
    const { version } = await mountImages()
    await waitForDebounce()

    version.value = { abbreviation: 'KJV', language: 'en' }
    await waitForDebounce()

    expect(index).toHaveBeenCalledTimes(2)
    expect(index).toHaveBeenLastCalledWith('PSA.23.1', 'en', expect.any(AbortSignal))
  })

  it('does not fetch again when only the version changes within the same language', async () => {
    const { version, result } = await mountImages()
    await waitForDebounce()

    version.value = { abbreviation: 'NVI', language: 'pt_br' }
    await waitForDebounce()

    expect(index).toHaveBeenCalledOnce()
    expect(result.hasImages.value).toBe(true)
  })

  it('shows a failure the same as no images', async () => {
    index.mockRejectedValueOnce(new Error('Network error'))

    const { result } = await mountImages()
    await waitForDebounce()

    expect(result.images.value).toEqual([])
    expect(result.status.value).toBe('success')
    expect(result.hasImages.value).toBe(false)
  })

  it('cancels the pending wait and the request in flight on unmount', async () => {
    index.mockReturnValueOnce(new Promise(() => {}))
    const first = await mountImages()
    await waitForDebounce()
    const signal = index.mock.calls[0]![2] as AbortSignal

    first.unmount()
    expect(signal.aborted).toBe(true)

    const second = await mountImages('PSA.23.4')
    second.unmount()
    await waitForDebounce()

    expect(index).toHaveBeenCalledOnce()
  })
})
