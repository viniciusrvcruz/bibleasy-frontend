import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { ref } from 'vue'
import { useCompareChapterVersions } from '~/composables/bible/useCompareChapterVersions'
import type { Chapter } from '~/types/chapter/Chapter.type'
import type { BookAbbreviationType } from '~/utils/bible/book'
import { trackChapterView } from '~/utils/bible/chapterViewTracking'

const show = vi.fn<(book: BookAbbreviationType, chapter: number, versionId: number) => Promise<Chapter>>()

vi.mock('~/composables/services/useChapterService', () => ({
  useChapterService: vi.fn(() => ({ show, useShow: vi.fn() })),
}))

vi.mock('~/utils/bible/chapterViewTracking', () => ({
  trackChapterView: vi.fn(),
}))

function createChapter(versionId: number): Chapter {
  return {
    id: versionId * 100,
    number: 3,
    book: { name: 'João', abbreviation: 'jhn' } as Chapter['book'],
    verses: [
      { id: 1, number: 16, text: 'Porque Deus{{r1}} amou o mundo' },
      { id: 2, number: 17, text: `[[t1]]Versão ${versionId}` },
    ],
  }
}

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

describe('useCompareChapterVersions', () => {
  beforeEach(() => {
    show.mockImplementation(async (_book, _chapter, versionId) => createChapter(versionId))
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  describe('loadVersion', () => {
    it('has no state for versions never loaded', () => {
      const { getVersionState } = useCompareChapterVersions('jhn', 3)

      expect(getVersionState(1)).toBeUndefined()
      expect(show).not.toHaveBeenCalled()
    })

    it('marks the version as loading while the request is pending', () => {
      show.mockReturnValue(new Promise(() => {}))
      const { getVersionState, loadVersion } = useCompareChapterVersions('jhn', 3)

      loadVersion(7)

      expect(getVersionState(7)).toEqual({ status: 'loading' })
      expect(show).toHaveBeenCalledExactlyOnceWith('jhn', 3, 7)
    })

    it('stores the chapter once loaded', async () => {
      const { getVersionState, loadVersion } = useCompareChapterVersions('jhn', 3)

      loadVersion(7)
      await flushPromises()

      expect(getVersionState(7)).toEqual({ status: 'loaded', chapter: createChapter(7) })
    })

    it('marks the version as errored when the request fails', async () => {
      show.mockRejectedValue(new Error('network'))
      const { getVersionState, loadVersion } = useCompareChapterVersions('jhn', 3)

      loadVersion(7)
      await flushPromises()

      expect(getVersionState(7)).toEqual({ status: 'error' })
    })

    it('does not request again while the version is loading', () => {
      const pending = deferred<Chapter>()
      show.mockReturnValue(pending.promise)
      const { loadVersion } = useCompareChapterVersions('jhn', 3)

      loadVersion(7)
      loadVersion(7)

      expect(show).toHaveBeenCalledOnce()
    })

    it('does not request again once the version is loaded', async () => {
      const { loadVersion } = useCompareChapterVersions('jhn', 3)

      loadVersion(7)
      await flushPromises()
      loadVersion(7)

      expect(show).toHaveBeenCalledOnce()
    })

    it('retries a version that previously failed', async () => {
      show.mockRejectedValueOnce(new Error('network'))
      const { getVersionState, loadVersion } = useCompareChapterVersions('jhn', 3)

      loadVersion(7)
      await flushPromises()
      loadVersion(7)

      expect(getVersionState(7)).toEqual({ status: 'loading' })
      await flushPromises()

      expect(show).toHaveBeenCalledTimes(2)
      expect(getVersionState(7)).toEqual({ status: 'loaded', chapter: createChapter(7) })
    })

    it('tracks each version independently', async () => {
      const failing = deferred<Chapter>()
      show.mockImplementation(async (_book, _chapter, versionId) =>
        versionId === 2 ? failing.promise : createChapter(versionId))
      const { getVersionState, loadVersion } = useCompareChapterVersions('jhn', 3)

      loadVersion(1)
      loadVersion(2)
      failing.reject(new Error('network'))
      await flushPromises()

      expect(getVersionState(1)).toMatchObject({ status: 'loaded' })
      expect(getVersionState(2)).toEqual({ status: 'error' })
    })

    it('reads book and chapter from refs at load time', () => {
      const book = ref<BookAbbreviationType>('jhn')
      const chapter = ref(3)
      const { loadVersion } = useCompareChapterVersions(book, () => chapter.value)

      book.value = 'gen'
      chapter.value = 1
      loadVersion(7)

      expect(show).toHaveBeenCalledExactlyOnceWith('gen', 1, 7)
    })
  })

  describe('view tracking', () => {
    it('reports the view of each loaded version with its tracking', async () => {
      show.mockImplementation(async (_book, _chapter, versionId) => ({
        ...createChapter(versionId),
        tracking: { provider: 'fums', token: `token-${versionId}` },
      }))
      const { loadVersion } = useCompareChapterVersions('jhn', 3)

      loadVersion(7)
      loadVersion(8)
      await flushPromises()

      expect(trackChapterView).toHaveBeenCalledTimes(2)
      expect(trackChapterView).toHaveBeenCalledWith({ provider: 'fums', token: 'token-7' })
      expect(trackChapterView).toHaveBeenCalledWith({ provider: 'fums', token: 'token-8' })
    })

    it('does not report a version that failed to load', async () => {
      show.mockRejectedValue(new Error('network'))
      const { loadVersion } = useCompareChapterVersions('jhn', 3)

      loadVersion(7)
      await flushPromises()

      expect(trackChapterView).not.toHaveBeenCalled()
    })

    it('does not report again a version already loaded', async () => {
      const { loadVersion } = useCompareChapterVersions('jhn', 3)

      loadVersion(7)
      await flushPromises()
      loadVersion(7)
      await flushPromises()

      expect(trackChapterView).toHaveBeenCalledOnce()
    })
  })

  describe('getVersePlainText', () => {
    it('returns null for a version never loaded', () => {
      const { getVersePlainText } = useCompareChapterVersions('jhn', 3)

      expect(getVersePlainText(7, 16)).toBeNull()
    })

    it('returns null while the version is loading', () => {
      show.mockReturnValue(new Promise(() => {}))
      const { getVersePlainText, loadVersion } = useCompareChapterVersions('jhn', 3)

      loadVersion(7)

      expect(getVersePlainText(7, 16)).toBeNull()
    })

    it('returns null when the version failed to load', async () => {
      show.mockRejectedValue(new Error('network'))
      const { getVersePlainText, loadVersion } = useCompareChapterVersions('jhn', 3)

      loadVersion(7)
      await flushPromises()

      expect(getVersePlainText(7, 16)).toBeNull()
    })

    it('returns null when the verse is not in the loaded chapter', async () => {
      const { getVersePlainText, loadVersion } = useCompareChapterVersions('jhn', 3)

      loadVersion(7)
      await flushPromises()

      expect(getVersePlainText(7, 99)).toBeNull()
    })

    it('returns the verse text without placeholders', async () => {
      const { getVersePlainText, loadVersion } = useCompareChapterVersions('jhn', 3)

      loadVersion(7)
      loadVersion(8)
      await flushPromises()

      expect(getVersePlainText(7, 16)).toBe('Porque Deus amou o mundo')
      expect(getVersePlainText(7, 17)).toBe('Versão 7')
      expect(getVersePlainText(8, 17)).toBe('Versão 8')
    })
  })
})
