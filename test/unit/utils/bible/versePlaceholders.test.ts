import { describe, expect, it } from 'vitest'
import { getPlainVerseText, stripVersePlaceholders, VERSE_PLACEHOLDER_PATTERNS } from '~/utils/bible/versePlaceholders'
import { VerseTitlePositionEnum, VerseTitleTypeEnum } from '~/types/verseTitle/verseTitle.schema'

describe('stripVersePlaceholders', () => {
  it('returns plain text untouched', () => {
    expect(stripVersePlaceholders('No princípio criou Deus os céus e a terra.'))
      .toBe('No princípio criou Deus os céus e a terra.')
  })

  it('removes reference placeholders', () => {
    expect(stripVersePlaceholders('No princípio{{ref1}} criou Deus')).toBe('No princípio criou Deus')
  })

  it('removes title placeholders', () => {
    expect(stripVersePlaceholders('[[title1]]No princípio')).toBe('No princípio')
  })

  it('removes every placeholder of both kinds', () => {
    expect(stripVersePlaceholders('[[t1]]a {{r1}} b {{r2}} c[[t2]]')).toBe('a b c')
  })

  it('collapses the whitespace left behind and trims the result', () => {
    expect(stripVersePlaceholders('  a  {{r1}}  b\n\n[[t1]]\tc  ')).toBe('a b c')
  })

  it('returns an empty string when the text is only placeholders', () => {
    expect(stripVersePlaceholders('{{r1}} [[t1]]')).toBe('')
  })

  it('keeps markers that are not valid placeholders', () => {
    expect(stripVersePlaceholders('a {{}} b [[]] c {single}')).toBe('a {{}} b [[]] c {single}')
  })
})

describe('getPlainVerseText', () => {
  function title(type: VerseTitleTypeEnum, slug: string, text: string) {
    return { type, slug, text, position: VerseTitlePositionEnum.CUSTOM }
  }

  it('keeps table headers in their place and leaves other titles out', () => {
    expect(getPlainVerseText({
      text: 'Nomes:\n\n[[1]]\n[[2]]Rúben: Elisur{{3}}\n',
      titles: [
        title(VerseTitleTypeEnum.SECTION, '1', 'Os chefes'),
        title(VerseTitleTypeEnum.TABLE_HEADER, '2', 'Tribo: Chefe'),
      ],
    })).toBe('Nomes: Tribo: Chefe Rúben: Elisur')
  })

  it('removes the references of a table header', () => {
    expect(getPlainVerseText({
      text: '[[1]]Rúben',
      titles: [title(VerseTitleTypeEnum.TABLE_HEADER, '1', 'Tribo: Chefe{{2}}')],
    })).toBe('Tribo: Chefe Rúben')
  })

  it('works without titles', () => {
    expect(getPlainVerseText({ text: '[[1]]No princípio{{2}}' })).toBe('No princípio')
  })
})

describe('VERSE_PLACEHOLDER_PATTERNS', () => {
  function slugsFor(type: 'reference' | 'title', text: string) {
    const { patternSource } = VERSE_PLACEHOLDER_PATTERNS.find(p => p.type === type)!
    return [...text.matchAll(new RegExp(patternSource, 'g'))].map(m => m[1])
  }

  it('captures reference slugs only from {{slug}}', () => {
    expect(slugsFor('reference', '{{r1}} [[t1]] {{r_2}}')).toEqual(['r1', 'r_2'])
  })

  it('captures title slugs only from [[slug]]', () => {
    expect(slugsFor('title', '{{r1}} [[t1]] [[t2]]')).toEqual(['t1', 't2'])
  })
})
