import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest'
import { useSelectedVerses, type CopySelectedVersesParams } from '~/composables/bible/useSelectedVerses'
import type { Verse } from '~/types/verse/Verse.type'
import { VerseTitlePositionEnum, VerseTitleTypeEnum } from '~/types/verseTitle/verseTitle.schema'

const verses: Verse[] = [
  { id: 1, number: 1, text: 'Primeiro{{r1}} versículo.' },
  { id: 2, number: 2, text: '[[t1]]Segundo versículo.' },
  { id: 3, number: 3, text: 'Terceiro versículo.' },
  { id: 5, number: 5, text: 'Quinto versículo.' },
]

function copyParams(overrides: Partial<CopySelectedVersesParams> = {}): CopySelectedVersesParams {
  return {
    verses,
    bookName: 'Gênesis',
    chapter: 1,
    bookAbbreviation: 'gen',
    versionAbbreviation: 'ARA',
    ...overrides,
  }
}

describe('useSelectedVerses', () => {
  describe('selection', () => {
    it('starts without a selection', () => {
      const { selectedVerses, hasSelection, selectedVersesSet } = useSelectedVerses()

      expect(selectedVerses.value).toEqual([])
      expect(hasSelection.value).toBe(false)
      expect(selectedVersesSet.value.size).toBe(0)
    })

    it('adds toggled verses and keeps them sorted', () => {
      const { selectedVerses, hasSelection, selectedVersesSet, toggleVerse } = useSelectedVerses()

      toggleVerse(5)
      toggleVerse(1)
      toggleVerse(3)

      expect(selectedVerses.value).toEqual([1, 3, 5])
      expect(hasSelection.value).toBe(true)
      expect(selectedVersesSet.value.has(3)).toBe(true)
      expect(selectedVersesSet.value.has(2)).toBe(false)
    })

    it('removes a verse when toggled again', () => {
      const { selectedVerses, hasSelection, selectedVersesSet, toggleVerse } = useSelectedVerses()

      toggleVerse(2)
      toggleVerse(4)
      toggleVerse(2)

      expect(selectedVerses.value).toEqual([4])
      expect(selectedVersesSet.value.has(2)).toBe(false)

      toggleVerse(4)

      expect(selectedVerses.value).toEqual([])
      expect(hasSelection.value).toBe(false)
    })

    it('toggles every verse of a block together', () => {
      const { selectedVerses, toggleVerse } = useSelectedVerses()

      toggleVerse(6)
      toggleVerse([5, 6, 7])
      expect(selectedVerses.value).toEqual([5, 6, 7])

      toggleVerse([5, 6, 7])
      expect(selectedVerses.value).toEqual([])
    })

    it('clears the selection', () => {
      const { selectedVerses, hasSelection, toggleVerse, clearSelection } = useSelectedVerses()

      toggleVerse(1)
      toggleVerse(2)
      clearSelection()

      expect(selectedVerses.value).toEqual([])
      expect(hasSelection.value).toBe(false)
    })

    it('keeps state per call', () => {
      const first = useSelectedVerses()
      const second = useSelectedVerses()

      first.toggleVerse(1)

      expect(second.selectedVerses.value).toEqual([])
    })
  })

  describe('formattedReference', () => {
    it('returns an empty string without a selection', () => {
      const { formattedReference } = useSelectedVerses()

      expect(formattedReference('João', 3)).toBe('')
    })

    it('formats book, chapter and grouped verses', () => {
      const { formattedReference, toggleVerse } = useSelectedVerses()

      ;[19, 16, 17].forEach(toggleVerse)

      expect(formattedReference('João', 3)).toBe('João 3:16-17,19')
    })
  })

  describe('copySelectedVerses', () => {
    let writeText: MockInstance<(text: string) => Promise<void>>

    beforeEach(() => {
      writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue(undefined)
    })

    afterEach(() => {
      vi.restoreAllMocks()
    })

    it('returns false and copies nothing without a selection', async () => {
      const { copySelectedVerses } = useSelectedVerses()

      await expect(copySelectedVerses(copyParams())).resolves.toBe(false)
      expect(writeText).not.toHaveBeenCalled()
    })

    it('copies the verses as plain text with reference and share link', async () => {
      const { copySelectedVerses, toggleVerse } = useSelectedVerses()

      ;[5, 1, 2].forEach(toggleVerse)

      await expect(copySelectedVerses(copyParams())).resolves.toBe(true)
      expect(writeText).toHaveBeenCalledExactlyOnceWith([
        '\'[1] Primeiro versículo. [2] Segundo versículo. [5] Quinto versículo.\'',
        '',
        'Gênesis 1:1-2,5 (ARA)',
        `${window.location.origin}/bible/gen.1.ARA`,
      ].join('\n'))
    })

    it('skips selected verses missing from the chapter', async () => {
      const { copySelectedVerses, toggleVerse } = useSelectedVerses()

      ;[3, 4].forEach(toggleVerse)

      await copySelectedVerses(copyParams())

      const copied = writeText.mock.calls[0]![0]
      expect(copied).toContain('\'[3] Terceiro versículo.\'')
      expect(copied).not.toContain('[4]')
      expect(copied).toContain('Gênesis 1:3 (ARA)')
    })

    it('copies a block once, with its full range', async () => {
      const { copySelectedVerses, toggleVerse } = useSelectedVerses()

      toggleVerse(4)
      toggleVerse([5, 6, 7])

      await copySelectedVerses(copyParams({
        verses: [
          { id: 4, number: 4, text: 'Quarto versículo.' },
          { id: 5, number: 5, number_end: 7, text: 'Bloco de versículos.' },
        ],
      }))

      const copied = writeText.mock.calls[0]![0]
      expect(copied).toContain('\'[4] Quarto versículo. [5-7] Bloco de versículos.\'')
      expect(copied).toContain('Gênesis 1:4-7 (ARA)')
    })

    it('copies the header of a table with its verse', async () => {
      const { copySelectedVerses, toggleVerse } = useSelectedVerses()

      toggleVerse([5, 6, 7])

      await copySelectedVerses(copyParams({
        verses: [{
          id: 5,
          number: 5,
          number_end: 7,
          text: 'Nomes:\n\n[[1]]Rúben: Elisur',
          titles: [{ text: 'Tribo: Chefe', type: VerseTitleTypeEnum.TABLE_HEADER, position: VerseTitlePositionEnum.CUSTOM, slug: '1' }],
        }],
      }))

      expect(writeText.mock.calls[0]![0]).toContain('\'[5-7] Nomes: Tribo: Chefe Rúben: Elisur\'')
    })

    it('returns false when the clipboard write fails', async () => {
      writeText.mockRejectedValue(new Error('denied'))
      const { copySelectedVerses, toggleVerse } = useSelectedVerses()

      toggleVerse(1)

      await expect(copySelectedVerses(copyParams())).resolves.toBe(false)
    })
  })
})
