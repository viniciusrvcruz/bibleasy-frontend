import { describe, expect, it } from 'vitest'
import { ref } from 'vue'
import { useProcessedVerseParts } from '~/composables/bible/useProcessedVerseParts'
import type { VerseReference } from '~/types/verseReference/VerseReference.type'
import { VerseTitleTypeEnum } from '~/types/verseTitle/verseTitle.schema'
import type { VerseTitle } from '~/types/verseTitle/verseTitle.type'

const ref1: VerseReference = { id: 1, slug: 'r1', text: 'Jo 1:1' }
const ref2: VerseReference = { id: 2, slug: 'r2', text: 'Hb 11:3' }
const title1: VerseTitle = { text: 'A criação', type: VerseTitleTypeEnum.SECTION, slug: 't1' }
const untitled: VerseTitle = { text: 'Sem slug', type: VerseTitleTypeEnum.SECTION, slug: null }

const text = (content: string) => ({ type: 'text', content })
const reference = (value: VerseReference) => ({ type: 'reference', reference: value })
const title = (value: VerseTitle) => ({ type: 'title', title: value })

describe('useProcessedVerseParts', () => {
  it('returns a single text part for plain text', () => {
    const { processedText, trailingLineBreaksCount } = useProcessedVerseParts('No princípio', [])

    expect(processedText.value).toEqual([text('No princípio')])
    expect(trailingLineBreaksCount.value).toBe(0)
  })

  it('returns no parts for empty text', () => {
    const { processedText, trailingLineBreaksCount } = useProcessedVerseParts('', [])

    expect(processedText.value).toEqual([])
    expect(trailingLineBreaksCount.value).toBe(0)
  })

  it('replaces reference placeholders and keeps the surrounding text', () => {
    const { processedText } = useProcessedVerseParts('No princípio{{r1}} era o Verbo{{r2}}.', [ref1, ref2])

    expect(processedText.value).toEqual([
      text('No princípio'),
      reference(ref1),
      text(' era o Verbo'),
      reference(ref2),
      text('.'),
    ])
  })

  it('does not emit empty text between adjacent placeholders', () => {
    const { processedText } = useProcessedVerseParts('{{r1}}{{r2}}', [ref1, ref2])

    expect(processedText.value).toEqual([reference(ref1), reference(ref2)])
  })

  it('drops reference placeholders without a matching reference', () => {
    const { processedText } = useProcessedVerseParts('a{{missing}}b', [ref1])

    expect(processedText.value).toEqual([text('a'), text('b')])
  })

  it('drops reference placeholders when references are undefined', () => {
    const { processedText } = useProcessedVerseParts('a{{r1}}b', undefined)

    expect(processedText.value).toEqual([text('a'), text('b')])
  })

  it('replaces title placeholders when titles are provided', () => {
    const { processedText } = useProcessedVerseParts('[[t1]]No princípio', [], [title1, untitled])

    expect(processedText.value).toEqual([title(title1), text('No princípio')])
  })

  it('drops title placeholders when titles are not provided', () => {
    const { processedText } = useProcessedVerseParts('[[t1]]No princípio', [])

    expect(processedText.value).toEqual([text('No princípio')])
  })

  it('orders mixed placeholders by position in the text', () => {
    const { processedText } = useProcessedVerseParts('a[[t1]]b{{r1}}c', [ref1], [title1])

    expect(processedText.value).toEqual([
      text('a'),
      title(title1),
      text('b'),
      reference(ref1),
      text('c'),
    ])
  })

  it('counts and strips trailing line breaks from the last text part', () => {
    const { processedText, trailingLineBreaksCount } = useProcessedVerseParts('linha\num\n\n\n', [])

    expect(processedText.value).toEqual([text('linha\num')])
    expect(trailingLineBreaksCount.value).toBe(3)
  })

  it('ignores line breaks that come before a trailing placeholder', () => {
    const { processedText, trailingLineBreaksCount } = useProcessedVerseParts('linha\n{{r1}}', [ref1])

    expect(processedText.value).toEqual([text('linha\n'), reference(ref1)])
    expect(trailingLineBreaksCount.value).toBe(0)
  })

  it('recomputes when the inputs change', () => {
    const source = ref('a{{r1}}')
    const references = ref<VerseReference[] | undefined>([])
    const { processedText, trailingLineBreaksCount } = useProcessedVerseParts(source, references)

    expect(processedText.value).toEqual([text('a')])

    references.value = [ref1]
    expect(processedText.value).toEqual([text('a'), reference(ref1)])

    source.value = 'b\n\n'
    expect(processedText.value).toEqual([text('b')])
    expect(trailingLineBreaksCount.value).toBe(2)
  })
})
