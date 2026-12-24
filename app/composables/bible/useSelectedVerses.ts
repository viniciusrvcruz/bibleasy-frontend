import type { Verse } from '~/types/verse/Verse.type'
import { stripVersePlaceholders } from '~/utils/bible/versePlaceholders'
import { formatVerseNumber, getVerseNumbers } from '~/utils/bible/verseRange'

export interface CopySelectedVersesParams {
  verses: Verse[]
  bookName: string
  chapter: number
  bookAbbreviation: string
  versionAbbreviation: string
}

/**
 * Formats an array of verse numbers into a reference string.
 * Groups consecutive numbers into ranges (e.g. 1,2,3 -> "1-3").
 * Non-consecutive groups are separated by commas (e.g. "1-3,5-7,10").
 */
export function formatVerseReference(numbers: number[]): string {
  if (numbers.length === 0) return ''

  const sorted = [...numbers].sort((a, b) => a - b)
  const ranges: string[] = []
  let rangeStart = sorted[0]!
  let rangeEnd = sorted[0]!

  for (let i = 1; i < sorted.length; i++) {
    const current = sorted[i]!

    if (current === rangeEnd + 1) {
      rangeEnd = current
    } else {
      ranges.push(rangeStart === rangeEnd ? String(rangeStart) : `${rangeStart}-${rangeEnd}`)
      rangeStart = current
      rangeEnd = current
    }
  }

  ranges.push(rangeStart === rangeEnd ? String(rangeStart) : `${rangeStart}-${rangeEnd}`)

  return ranges.join(',')
}

export function useSelectedVerses() {
  const selectedVerses = ref<number[]>([])

  const selectedVersesSet = computed(() => new Set(selectedVerses.value))

  const hasSelection = computed(() => selectedVerses.value.length > 0)

  // Verses grouped in one block are toggled together
  const toggleVerse = (verseNumbers: number | number[]) => {
    const numbers = [verseNumbers].flat()
    const set = new Set(selectedVerses.value)
    const isSelected = numbers.every(number => set.has(number))

    numbers.forEach(number => isSelected ? set.delete(number) : set.add(number))

    selectedVerses.value = Array.from(set).sort((a, b) => a - b)
  }

  const clearSelection = () => {
    selectedVerses.value = []
  }

  const formattedReference = (bookName: string, chapter: number) => {
    if (selectedVerses.value.length === 0) return ''

    return `${bookName} ${chapter}:${formatVerseReference(selectedVerses.value)}`
  }

  const copySelectedVerses = async (
    params: CopySelectedVersesParams
  ): Promise<boolean> => {
    if (selectedVerses.value.length === 0) return false

    const {
      verses,
      bookName,
      chapter,
      bookAbbreviation,
      versionAbbreviation,
    } = params

    const versesToCopy = verses
      .filter((verse) => selectedVersesSet.value.has(verse.number))
      .sort((a, b) => a.number - b.number)

    const verseRangeStr = formatVerseReference(versesToCopy.flatMap(getVerseNumbers))
    const verseTexts = versesToCopy
      .map((verse) => `[${formatVerseNumber(verse)}] ${stripVersePlaceholders(verse.text)}`)
      .join(' ')

    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://bibleasy.com'
    const shareUrl = `${origin}/bible/${bookAbbreviation}.${chapter}.${versionAbbreviation}`

    const textToCopy = [
      `'${verseTexts}'`,
      '',
      `${bookName} ${chapter}:${verseRangeStr} (${versionAbbreviation})`,
      shareUrl,
    ].join('\n')

    try {
      await navigator.clipboard.writeText(textToCopy)
      return true
    } catch {
      return false
    }
  }

  return {
    selectedVerses,
    selectedVersesSet,
    hasSelection,
    toggleVerse,
    clearSelection,
    formattedReference,
    copySelectedVerses,
    formatVerseReference,
  }
}
