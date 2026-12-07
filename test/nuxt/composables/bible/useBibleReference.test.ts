import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { isNuxtError } from '#app'
import { useBibleReference } from '~/composables/bible/useBibleReference'
import type { Version } from '~/types/version/Version.type'

function createVersion(id: number, abbreviation: string): Version {
  return { id, abbreviation, name: abbreviation, language: 'pt_br', copyright: '' }
}

const ara = createVersion(1, 'ARA')
const nvi = createVersion(2, 'NVI')

describe('useBibleReference', () => {
  beforeEach(() => {
    const store = useVersionStore()
    store.versions = [ara, nvi]
    store.currentVersion = ara
  })

  afterEach(() => {
    const store = useVersionStore()
    store.versions = []
    store.currentVersion = null
  })

  it('parses book, chapter and version from book.chapter.version', () => {
    expect(useBibleReference('gen.3.NVI')).toEqual({ book: 'gen', chapter: 3, version: nvi })
  })

  it('matches book and version case-insensitively', () => {
    expect(useBibleReference('GEN.3.nvi')).toEqual({ book: 'gen', chapter: 3, version: nvi })
  })

  it('falls back to John for an unknown book', () => {
    expect(useBibleReference('xyz.3.NVI').book).toBe('jhn')
  })

  it.each([
    ['missing', 'gen'],
    ['not a number', 'gen.abc'],
    ['zero', 'gen.0'],
    ['negative', 'gen.-2'],
    ['infinite', 'gen.Infinity'],
    ['in exponent notation', 'gen.1e1'],
    ['in hex notation', 'gen.0x10'],
    ['padded with whitespace', 'gen. 3'],
  ])('falls back to chapter 1 when the chapter is %s', (_, reference) => {
    expect(useBibleReference(reference).chapter).toBe(1)
  })

  it('keeps a chapter past the end of the book so the API answers not found', () => {
    expect(useBibleReference('gen.999').chapter).toBe(999)
  })

  it('defaults everything for an empty reference', () => {
    expect(useBibleReference('')).toEqual({ book: 'jhn', chapter: 1, version: ara })
  })

  it('uses the current version when the reference has none', () => {
    expect(useBibleReference('gen.3').version).toEqual(ara)
  })

  it('uses the current version when the version is unknown', () => {
    expect(useBibleReference('gen.3.XYZ').version).toEqual(ara)
  })

  it('throws a 404 when no version can be resolved', () => {
    const store = useVersionStore()
    store.versions = []
    store.currentVersion = null

    let error: unknown
    try {
      useBibleReference('gen.3.NVI')
    }
    catch (e) {
      error = e
    }

    expect(isNuxtError(error)).toBe(true)
    expect(error).toMatchObject({ statusCode: 404, message: 'A versão não foi encontrada' })
  })
})
