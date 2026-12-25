import type { Verse } from '~/types/verse/Verse.type'
import { VerseTitleTypeEnum } from '~/types/verseTitle/verseTitle.schema'

/**
 * Placeholder patterns used in verse text: {{slug}} = reference, [[slug]] = title.
 * Single source of truth for parsing and stripping these markers.
 */

const REFERENCE_PLACEHOLDER_SOURCE = /\{\{(\w+)\}\}/.source
const TITLE_PLACEHOLDER_SOURCE = /\[\[(\w+)\]\]/.source

const REFERENCE_REPLACE_SOURCE = /\{\{\w+\}\}/.source
const TITLE_REPLACE_SOURCE = /\[\[\w+\]\]/.source

/** Patterns for matchAll (with slug capture). New RegExp per use to avoid shared lastIndex. */
export const VERSE_PLACEHOLDER_PATTERNS = [
  { patternSource: REFERENCE_PLACEHOLDER_SOURCE, type: 'reference' as const },
  { patternSource: TITLE_PLACEHOLDER_SOURCE, type: 'title' as const },
] as const

/** Removes {{slug}} and [[slug]] placeholders from verse text (e.g. for plain copy). */
export function stripVersePlaceholders(text: string): string {
  return text
    .replace(new RegExp(REFERENCE_REPLACE_SOURCE, 'g'), '')
    .replace(new RegExp(TITLE_REPLACE_SOURCE, 'g'), '')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Verse text without placeholders. Table headers are part of the text; other titles are left out. */
export function getPlainVerseText(verse: Pick<Verse, 'text' | 'titles'>): string {
  const tableHeaders = new Map(
    (verse.titles ?? [])
      .filter(title => title.type === VerseTitleTypeEnum.TABLE_HEADER)
      .map(title => [title.slug, title.text])
  )

  const text = verse.text.replace(new RegExp(TITLE_PLACEHOLDER_SOURCE, 'g'), (placeholder, slug: string) => {
    const header = tableHeaders.get(slug)

    return header === undefined ? placeholder : `${header}\n`
  })

  return stripVersePlaceholders(text)
}
