import { describe, expect, it } from 'vitest'
import { stripVersePlaceholders, VERSE_PLACEHOLDER_PATTERNS } from '~/utils/bible/versePlaceholders'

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
