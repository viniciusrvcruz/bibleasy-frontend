import type { VerseHighlights, VerseHighlightsStorage } from '~/types/verseHighlight/VerseHighlight.type'
import { verseHighlightSchema } from '~/types/verseHighlight/VerseHighlight.schema'

const STORAGE_KEY = 'verse-highlights'

function normalizeChapterKey(chapterKey: string): string {
  return chapterKey.toUpperCase()
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
 * Keeps every valid highlight and drops only the malformed ones, so a single
 * bad entry doesn't cost the user all their highlights.
 */
function sanitizeStorage(raw: Record<string, unknown>): VerseHighlightsStorage {
  const data: VerseHighlightsStorage = {}

  for (const [chapterKey, chapter] of Object.entries(raw)) {
    if (!isPlainObject(chapter)) continue

    const verses: VerseHighlights = {}

    for (const [verseNumber, highlight] of Object.entries(chapter)) {
      const result = verseHighlightSchema.safeParse(highlight)
      if (result.success) verses[verseNumber] = result.data
    }

    if (Object.keys(verses).length > 0) data[chapterKey] = verses
  }

  return data
}

export function useVerseHighlightService() {
  const loadAll = (): VerseHighlightsStorage => {
    if (!import.meta.client) return {}

    const stored = localStorage.getItem(STORAGE_KEY)

    if (!stored) return {}

    let parsed: unknown

    try {
      parsed = JSON.parse(stored)
    } catch {
      // Unparseable JSON has nothing left to recover.
      localStorage.removeItem(STORAGE_KEY)
      return {}
    }

    if (!isPlainObject(parsed)) {
      localStorage.removeItem(STORAGE_KEY)
      return {}
    }

    return sanitizeStorage(parsed)
  }

  const saveAll = (data: VerseHighlightsStorage) => {
    if (!import.meta.client) return

    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  }

  const getChapterHighlights = (chapterKey: string): VerseHighlights => {
    const data = loadAll()
    const normalized = normalizeChapterKey(chapterKey)
    return data[normalized] ?? {}
  }

  const setVerseHighlights = (
    chapterKey: string,
    verseNumbers: number[],
    color: string
  ) => {
    if (!import.meta.client || verseNumbers.length === 0) return

    const data = loadAll()
    const normalized = normalizeChapterKey(chapterKey)
    const chapter = { ...(data[normalized] ?? {}) }
    const date = new Date().toISOString()

    for (const num of verseNumbers) {
      chapter[String(num)] = { color, date }
    }

    data[normalized] = chapter
    saveAll(data)
  }

  const removeVerseHighlights = (chapterKey: string, verseNumbers: number[]) => {
    if (!import.meta.client || verseNumbers.length === 0) return

    const data = loadAll()
    const normalized = normalizeChapterKey(chapterKey)
    const chapter = data[normalized]

    if (!chapter) return

    const updated = { ...chapter }

    for (const num of verseNumbers) {
      delete updated[String(num)]
    }

    if (Object.keys(updated).length === 0) {
      delete data[normalized]
    } else {
      data[normalized] = updated
    }

    saveAll(data)
  }

  const removeVerseHighlightsByColor = (
    chapterKey: string,
    verseNumbers: number[],
    color: string
  ) => {
    if (!import.meta.client || verseNumbers.length === 0) return

    const data = loadAll()
    const normalized = normalizeChapterKey(chapterKey)
    const chapter = data[normalized]

    if (!chapter) return

    const updated = { ...chapter }

    for (const num of verseNumbers) {
      const entry = updated[String(num)]

      if (entry?.color === color) {
        delete updated[String(num)]
      }
    }

    if (Object.keys(updated).length === 0) {
      delete data[normalized]
    } else {
      data[normalized] = updated
    }

    saveAll(data)
  }

  return {
    loadAll,
    getChapterHighlights,
    setVerseHighlights,
    removeVerseHighlights,
    removeVerseHighlightsByColor,
  }
}
