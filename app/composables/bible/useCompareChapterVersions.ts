import type { BookAbbreviationType } from '~/utils/bible/book'
import type { Chapter } from '~/types/chapter/Chapter.type'
import { useChapterService } from '~/composables/services/useChapterService'
import { stripVersePlaceholders } from '~/utils/bible/versePlaceholders'
import { findVerseByNumber, formatVerseNumber } from '~/utils/bible/verseRange'
import { trackChapterView } from '~/utils/bible/chapterViewTracking'

export type VersionChapterState =
  | { status: 'loading' }
  | { status: 'loaded'; chapter: Chapter }
  | { status: 'error' }

export interface ComparedVerse {
  label: string
  text: string | null
}

export function useCompareChapterVersions(
  book: MaybeRefOrGetter<BookAbbreviationType>,
  chapter: MaybeRefOrGetter<number>,
) {
  const chapterService = useChapterService()

  const chaptersByVersionId = reactive(new Map<number, VersionChapterState>())

  const getVersionState = (versionId: number): VersionChapterState | undefined =>
    chaptersByVersionId.get(versionId)

  const loadVersion = (versionId: number) => {
    const current = chaptersByVersionId.get(versionId)

    if (current?.status === 'loading' || current?.status === 'loaded') return

    chaptersByVersionId.set(versionId, { status: 'loading' })

    chapterService.show(toValue(book), toValue(chapter), versionId)
      .then(chapterData => {
        chaptersByVersionId.set(versionId, {
          status: 'loaded',
          chapter: chapterData
        })
        // The comparison shows the loaded text right away, which counts as a view.
        trackChapterView(chapterData.tracking)
      })
      .catch(() => {
        chaptersByVersionId.set(versionId, { status: 'error' })
      })
  }

  // Several of the numbers may belong to one block of the version, which is listed only once
  const getComparedVerses = (versionId: number, verseNumbers: number[]): ComparedVerse[] => {
    const state = chaptersByVersionId.get(versionId)
    if (state?.status !== 'loaded') return []

    const compared = new Map<string, ComparedVerse>()

    for (const number of verseNumbers) {
      const verse = findVerseByNumber(state.chapter.verses, number)
      const label = verse ? formatVerseNumber(verse) : String(number)

      compared.set(label, { label, text: verse ? stripVersePlaceholders(verse.text) : null })
    }

    return [...compared.values()]
  }

  return {
    chaptersByVersionId,
    getVersionState,
    loadVersion,
    getComparedVerses,
  }
}
