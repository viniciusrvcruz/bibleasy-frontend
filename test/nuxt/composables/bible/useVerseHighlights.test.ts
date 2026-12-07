import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { ref } from 'vue'
import { useVerseHighlights } from '~/composables/bible/useVerseHighlights'

const STORAGE_KEY = 'verse-highlights'
const DATE = '2025-01-01T00:00:00.000Z'

const store = (data: unknown) => localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
const readStored = () => JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')

describe('useVerseHighlights', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  afterEach(() => {
    localStorage.clear()
  })

  describe('loadHighlights', () => {
    it('loads only the highlights of its own chapter', () => {
      store({
        'JHN.3': { 16: { color: '#ffff00', date: DATE } },
        'GEN.1': { 1: { color: '#ff0000', date: DATE } },
      })
      const { chapterHighlights, loadHighlights } = useVerseHighlights('jhn.3', [])

      loadHighlights()

      expect(chapterHighlights.value).toEqual({ 16: { color: '#ffff00', date: DATE } })
    })
  })

  describe('getVerseHighlight / getVerseHighlightColor', () => {
    it('returns the entry and color of a highlighted verse', () => {
      store({ 'JHN.3': { 16: { color: '#ffff00', date: DATE } } })
      const { loadHighlights, getVerseHighlight, getVerseHighlightColor } = useVerseHighlights('JHN.3', [])
      loadHighlights()

      expect(getVerseHighlight(16)).toEqual({ color: '#ffff00', date: DATE })
      expect(getVerseHighlightColor(16)).toBe('#ffff00')
    })

    it('returns null for a verse without highlight', () => {
      store({ 'JHN.3': { 16: { color: '#ffff00', date: DATE } } })
      const { loadHighlights, getVerseHighlight, getVerseHighlightColor } = useVerseHighlights('JHN.3', [])
      loadHighlights()

      expect(getVerseHighlight(17)).toBeNull()
      expect(getVerseHighlightColor(17)).toBeNull()
    })
  })

  describe('mutations', () => {
    it('highlightVerses persists and refreshes the local state', () => {
      const { chapterHighlights, highlightVerses, getVerseHighlightColor } = useVerseHighlights('JHN.3', [])

      highlightVerses([16, 17], '#ffff00')

      expect(getVerseHighlightColor(16)).toBe('#ffff00')
      expect(getVerseHighlightColor(17)).toBe('#ffff00')
      expect(Object.keys(chapterHighlights.value)).toEqual(['16', '17'])
      expect(Object.keys(readStored()['JHN.3'])).toEqual(['16', '17'])
    })

    it('removeHighlights persists and refreshes the local state', () => {
      store({
        'JHN.3': {
          16: { color: '#ffff00', date: DATE },
          17: { color: '#ff0000', date: DATE },
        },
      })
      const { loadHighlights, removeHighlights, getVerseHighlightColor } = useVerseHighlights('JHN.3', [])
      loadHighlights()

      removeHighlights([16])

      expect(getVerseHighlightColor(16)).toBeNull()
      expect(getVerseHighlightColor(17)).toBe('#ff0000')
      expect(readStored()).toEqual({ 'JHN.3': { 17: { color: '#ff0000', date: DATE } } })
    })

    it('removeHighlightsByColor removes only matching colors and refreshes the local state', () => {
      store({
        'JHN.3': {
          16: { color: '#ffff00', date: DATE },
          17: { color: '#ff0000', date: DATE },
        },
      })
      const { loadHighlights, removeHighlightsByColor, getVerseHighlightColor } = useVerseHighlights('JHN.3', [])
      loadHighlights()

      removeHighlightsByColor([16, 17], '#ffff00')

      expect(getVerseHighlightColor(16)).toBeNull()
      expect(getVerseHighlightColor(17)).toBe('#ff0000')
      expect(readStored()).toEqual({ 'JHN.3': { 17: { color: '#ff0000', date: DATE } } })
    })
  })

  describe('activeColors', () => {
    beforeEach(() => {
      store({
        'JHN.3': {
          1: { color: '#ffff00', date: DATE },
          2: { color: '#ff0000', date: DATE },
          3: { color: '#ffff00', date: DATE },
        },
      })
    })

    it('collects the distinct colors of the selected verses, ignoring unhighlighted ones', () => {
      const { loadHighlights, activeColors } = useVerseHighlights('JHN.3', [1, 3, 4])
      loadHighlights()

      expect([...activeColors.value]).toEqual(['#ffff00'])
    })

    it('is empty when no selected verse is highlighted', () => {
      const { loadHighlights, activeColors } = useVerseHighlights('JHN.3', [4, 5])
      loadHighlights()

      expect(activeColors.value.size).toBe(0)
    })

    it('reacts to selection changes', () => {
      const selected = ref<number[]>([1])
      const { loadHighlights, activeColors } = useVerseHighlights('JHN.3', selected)
      loadHighlights()
      expect([...activeColors.value]).toEqual(['#ffff00'])

      selected.value = [1, 2]

      expect(new Set(activeColors.value)).toEqual(new Set(['#ffff00', '#ff0000']))
    })

    it('reacts to highlight changes', () => {
      const { loadHighlights, activeColors, removeHighlights } = useVerseHighlights('JHN.3', () => [1, 2])
      loadHighlights()
      expect(activeColors.value.size).toBe(2)

      removeHighlights([2])

      expect([...activeColors.value]).toEqual(['#ffff00'])
    })
  })
})
