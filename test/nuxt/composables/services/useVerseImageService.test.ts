import { afterEach, describe, expect, it, vi } from 'vitest'
import { mockNuxtImport } from '@nuxt/test-utils/runtime'
import { useVerseImageService } from '~/composables/services/useVerseImageService'

const { get } = vi.hoisted(() => ({
  get: vi.fn(),
}))

mockNuxtImport('useApi', () => () => ({ get }))

const image = {
  id: 'image-1',
  passage_id: 'PSA.23.1-3',
  urls: {
    thumb: 'https://cdn.example.com/1.jpg?size=thumb',
    card: 'https://cdn.example.com/1.jpg?size=card',
    full: 'https://cdn.example.com/1.jpg?size=full',
  },
  width: 1280,
  height: 1280,
  aspect_ratio: 1,
  attribution: '© Provider',
}

describe('useVerseImageService', () => {
  afterEach(() => {
    get.mockReset()
  })

  it('asks the API for the images of the passage in the language, with the abort signal', async () => {
    get.mockResolvedValueOnce([image])
    const signal = new AbortController().signal

    const images = await useVerseImageService().index('PSA.23.1-3', 'pt_br', signal)

    expect(get).toHaveBeenCalledWith('verse-images', { passage: 'PSA.23.1-3', language: 'pt_br' }, { signal })
    expect(images).toEqual([image])
  })

  it('accepts an image without attribution', async () => {
    get.mockResolvedValueOnce([{ ...image, attribution: null }])

    await expect(useVerseImageService().index('PSA.23.1', 'en')).resolves.toHaveLength(1)
  })

  it.each([
    ['an object instead of a list', { data: [image] }],
    ['an image without urls', [{ ...image, urls: undefined }]],
    ['a url that is not a url', [{ ...image, urls: { ...image.urls, full: 'not a url' } }]],
  ])('rejects a response with %s', async (_, response) => {
    get.mockResolvedValueOnce(response)

    await expect(useVerseImageService().index('PSA.23.1', 'en')).rejects.toThrow()
  })
})
