import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useVerseHighlightService } from '~/composables/services/useVerseHighlightService'
import type { VerseHighlightsStorage } from '~/types/verseHighlight/VerseHighlight.type'

const STORAGE_KEY = 'verse-highlights'
const NOW = '2026-01-02T03:04:05.000Z'
const OLD = '2025-01-01T00:00:00.000Z'

const store = (data: unknown) => localStorage.setItem(STORAGE_KEY, JSON.stringify(data))

const readStored = (): VerseHighlightsStorage | null => {
  const raw = localStorage.getItem(STORAGE_KEY)
  return raw === null ? null : JSON.parse(raw)
}

describe('useVerseHighlightService', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(NOW))
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
    localStorage.clear()
  })

  describe('loadAll', () => {
    it('returns an empty object when nothing is stored', () => {
      expect(useVerseHighlightService().loadAll()).toEqual({})
    })

    it('returns the stored highlights when they match the schema', () => {
      const data = { 'JHN.3': { 16: { color: '#ffff00', date: OLD } } }
      store(data)

      expect(useVerseHighlightService().loadAll()).toEqual(data)
    })

    it('drops corrupted JSON so it does not fail on every load', () => {
      localStorage.setItem(STORAGE_KEY, '{not json')

      expect(useVerseHighlightService().loadAll()).toEqual({})
      expect(localStorage.getItem(STORAGE_KEY)).toBeNull()
    })

    it('keeps the valid highlights when some entries are malformed', () => {
      const data = {
        'JHN.3': {
          16: { color: '#ffff00', date: OLD },
          17: { color: 123 },
        },
        'GEN.1': { 1: { color: '#00ff00', date: OLD } },
        'PSA.23': 'not a chapter',
        'ROM.8': { 28: null },
      }
      store(data)

      expect(useVerseHighlightService().loadAll()).toEqual({
        'JHN.3': { 16: { color: '#ffff00', date: OLD } },
        'GEN.1': { 1: { color: '#00ff00', date: OLD } },
      })
      // Reading must never destroy what the user saved.
      expect(readStored()).toEqual(data)
    })

    it('drops the malformed entries from storage on the next write', () => {
      store({
        'JHN.3': { 16: { color: '#ffff00', date: OLD }, 17: { color: 123 } },
      })

      useVerseHighlightService().setVerseHighlights('gen.1', [1], '#00ff00')

      expect(readStored()).toEqual({
        'JHN.3': { 16: { color: '#ffff00', date: OLD } },
        'GEN.1': { 1: { color: '#00ff00', date: NOW } },
      })
    })

    it.each([
      ['an array', ['not', 'a', 'record']],
      ['null', null],
      ['a string', 'highlights'],
    ])('drops a payload that is %s', (_, payload) => {
      store(payload)

      expect(useVerseHighlightService().loadAll()).toEqual({})
      expect(localStorage.getItem(STORAGE_KEY)).toBeNull()
    })
  })

  describe('getChapterHighlights', () => {
    it('returns an empty object for a chapter without highlights', () => {
      store({ 'GEN.1': { 1: { color: '#ff0000', date: OLD } } })

      expect(useVerseHighlightService().getChapterHighlights('GEN.2')).toEqual({})
    })

    it('looks the chapter up case-insensitively', () => {
      const chapter = { 1: { color: '#ff0000', date: OLD } }
      store({ 'GEN.1': chapter })

      expect(useVerseHighlightService().getChapterHighlights('gen.1')).toEqual(chapter)
    })
  })

  describe('setVerseHighlights', () => {
    it('stores each verse under the normalized chapter key with the current date', () => {
      useVerseHighlightService().setVerseHighlights('jhn.3', [16, 17], '#ffff00')

      expect(readStored()).toEqual({
        'JHN.3': {
          16: { color: '#ffff00', date: NOW },
          17: { color: '#ffff00', date: NOW },
        },
      })
    })

    it('keeps other verses and chapters and overwrites the color of re-highlighted verses', () => {
      store({
        'JHN.3': {
          15: { color: '#ff0000', date: OLD },
          16: { color: '#ff0000', date: OLD },
        },
        'GEN.1': { 1: { color: '#00ff00', date: OLD } },
      })

      useVerseHighlightService().setVerseHighlights('JHN.3', [16], '#0000ff')

      expect(readStored()).toEqual({
        'JHN.3': {
          15: { color: '#ff0000', date: OLD },
          16: { color: '#0000ff', date: NOW },
        },
        'GEN.1': { 1: { color: '#00ff00', date: OLD } },
      })
    })

    it('does nothing for an empty verse list', () => {
      useVerseHighlightService().setVerseHighlights('JHN.3', [], '#ffff00')

      expect(localStorage.getItem(STORAGE_KEY)).toBeNull()
    })
  })

  describe('removeVerseHighlights', () => {
    it('removes only the given verses', () => {
      store({
        'JHN.3': {
          15: { color: '#ff0000', date: OLD },
          16: { color: '#ff0000', date: OLD },
        },
      })

      useVerseHighlightService().removeVerseHighlights('jhn.3', [16, 99])

      expect(readStored()).toEqual({ 'JHN.3': { 15: { color: '#ff0000', date: OLD } } })
    })

    it('deletes the chapter entry once it has no highlights left', () => {
      store({
        'JHN.3': { 16: { color: '#ff0000', date: OLD } },
        'GEN.1': { 1: { color: '#00ff00', date: OLD } },
      })

      useVerseHighlightService().removeVerseHighlights('JHN.3', [16])

      expect(readStored()).toEqual({ 'GEN.1': { 1: { color: '#00ff00', date: OLD } } })
    })

    it('does not write when the chapter has no highlights', () => {
      const setItem = vi.spyOn(Storage.prototype, 'setItem')

      useVerseHighlightService().removeVerseHighlights('JHN.3', [16])

      expect(setItem).not.toHaveBeenCalled()
    })

    it('does nothing for an empty verse list', () => {
      const data = { 'JHN.3': { 16: { color: '#ff0000', date: OLD } } }
      store(data)
      const setItem = vi.spyOn(Storage.prototype, 'setItem')

      useVerseHighlightService().removeVerseHighlights('JHN.3', [])

      expect(setItem).not.toHaveBeenCalled()
      expect(readStored()).toEqual(data)
    })
  })

  describe('removeVerseHighlightsByColor', () => {
    it('removes only the given verses that have the given color', () => {
      store({
        'JHN.3': {
          15: { color: '#ff0000', date: OLD },
          16: { color: '#0000ff', date: OLD },
          17: { color: '#ff0000', date: OLD },
        },
      })

      useVerseHighlightService().removeVerseHighlightsByColor('jhn.3', [15, 16], '#ff0000')

      expect(readStored()).toEqual({
        'JHN.3': {
          16: { color: '#0000ff', date: OLD },
          17: { color: '#ff0000', date: OLD },
        },
      })
    })

    it('deletes the chapter entry once it has no highlights left', () => {
      store({ 'JHN.3': { 16: { color: '#ff0000', date: OLD } } })

      useVerseHighlightService().removeVerseHighlightsByColor('JHN.3', [16], '#ff0000')

      expect(readStored()).toEqual({})
    })

    it('does not write when the chapter has no highlights', () => {
      const setItem = vi.spyOn(Storage.prototype, 'setItem')

      useVerseHighlightService().removeVerseHighlightsByColor('JHN.3', [16], '#ff0000')

      expect(setItem).not.toHaveBeenCalled()
    })

    it('does nothing for an empty verse list', () => {
      const data = { 'JHN.3': { 16: { color: '#ff0000', date: OLD } } }
      store(data)
      const setItem = vi.spyOn(Storage.prototype, 'setItem')

      useVerseHighlightService().removeVerseHighlightsByColor('JHN.3', [], '#ff0000')

      expect(setItem).not.toHaveBeenCalled()
      expect(readStored()).toEqual(data)
    })
  })
})
