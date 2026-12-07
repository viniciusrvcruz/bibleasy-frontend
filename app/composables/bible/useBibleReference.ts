import { getBookAbbreviation, BookAbbreviation, type BookAbbreviationType } from '~/utils/bible/book'
import type { Version } from '~/types/version/Version.type'

export interface ParsedReference {
  book: BookAbbreviationType
  chapter: number
  version: Version
}

/**
 * Falls back to chapter 1 unless the param is a positive integer written in
 * plain digits: `Number()` alone would also accept `1e1`, `0x10` and padded
 * whitespace. Chapters past the end of the book are left to the API, whose 404
 * the page already renders as "chapter not found".
 */
function parseChapterParam(param: string | undefined): number {
  if (!param || !/^\d+$/.test(param)) return 1

  const chapter = Number(param)
  return chapter > 0 ? chapter : 1
}

export const useBibleReference = (reference: string): ParsedReference => {
  const versionStore = useVersionStore()

  const [bookParam, chapterParam, versionNameParam] = reference.split('.')

  const book = getBookAbbreviation(bookParam ?? '') ?? BookAbbreviation.jhn
  const chapter = parseChapterParam(chapterParam)

  const version = versionNameParam
    ? versionStore.getVersionByAbbreviation(versionNameParam) ?? versionStore.currentVersion
    : versionStore.currentVersion

  if (!version) {
    throw createAppError('A versão não foi encontrada')
  }

  return { book, chapter, version }
}
