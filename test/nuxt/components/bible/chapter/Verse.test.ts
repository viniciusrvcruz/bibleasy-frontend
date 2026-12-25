import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import BibleChapterVerse from '~/components/bible/chapter/Verse.vue'
import type { Verse } from '~/types/verse/Verse.type'
import { VerseTitlePositionEnum, VerseTitleTypeEnum } from '~/types/verseTitle/verseTitle.schema'

const verse: Verse = {
  id: 1,
  number: 4,
  text: 'Nele estava a vida, e a vida era a luz dos homens.',
}

async function mountVerse(props: { isSelected?: boolean, highlightColor?: string | null }) {
  const wrapper = await mountSuspended(BibleChapterVerse, {
    props: { verse, isFocused: false, ...props },
  })

  return wrapper.find('.verse-content')
}

describe('BibleChapterVerse selection underline', () => {
  it('uses the muted text color on an unmarked verse', async () => {
    const content = await mountVerse({ isSelected: true })

    expect(content.classes()).toContain('border-dotted')
    expect(content.classes()).toContain('border-base-content/60')
  })

  it('follows the highlight contrast color on a marked verse, so it shows on light marks', async () => {
    const content = await mountVerse({ isSelected: true, highlightColor: '#FFFF00' })

    expect(content.classes()).toContain('border-dotted')
    expect(content.classes()).toContain('text-black')
    // No fixed border color: the dotted line takes currentColor (the contrast text color).
    expect(content.classes()).not.toContain('border-base-content/60')
  })

  it('has no underline when the verse is not selected', async () => {
    const content = await mountVerse({ isSelected: false, highlightColor: '#FFFF00' })

    expect(content.classes()).not.toContain('border-dotted')
  })
})

describe('BibleChapterVerse prefix', () => {
  it('shows the prefix before the verse number', async () => {
    const wrapper = await mountSuspended(BibleChapterVerse, {
      props: { verse: { ...verse, prefix: 'Bete —' }, isFocused: false },
    })

    expect(wrapper.text().replace(/\s+/g, ' ')).toMatch(/^Bete — ?4 ?Nele estava a vida/)
  })

  it.each([null, undefined])('renders nothing before the number when the prefix is %s', async (prefix) => {
    const wrapper = await mountSuspended(BibleChapterVerse, {
      props: { verse: { ...verse, prefix }, isFocused: false },
    })

    expect(wrapper.find('.verse-prefix').exists()).toBe(false)
  })
})

describe('BibleChapterVerse titles', () => {
  function mountWithTitle(type: VerseTitleTypeEnum, position = VerseTitlePositionEnum.CUSTOM) {
    return mountSuspended(BibleChapterVerse, {
      props: {
        verse: {
          ...verse,
          text: '[[1]]Rúben: Elisur',
          titles: [{ text: 'Tribo: Chefe', type, position, slug: '1' }],
        },
        isFocused: false,
        highlightColor: '#FFFF00',
      },
    })
  }

  it('lets a table header follow the contrast color of the highlight', async () => {
    const wrapper = await mountWithTitle(VerseTitleTypeEnum.TABLE_HEADER)

    expect(wrapper.find('span.font-bold').text()).toBe('Tribo: Chefe')
    expect(wrapper.find('span.font-bold').classes()).not.toContain('text-base-content')
  })

  it('keeps the page color on a section title, which the highlight does not cover', async () => {
    const wrapper = await mountWithTitle(VerseTitleTypeEnum.SECTION)

    expect(wrapper.find('h2').classes()).toContain('text-base-content')
  })

  it('keeps the page color on a table header rendered as a block, which the highlight does not cover', async () => {
    const wrapper = await mountWithTitle(VerseTitleTypeEnum.TABLE_HEADER, VerseTitlePositionEnum.START)

    expect(wrapper.find('p').text()).toBe('Tribo: Chefe')
    expect(wrapper.find('p').classes()).toContain('text-base-content')
  })
})

describe('BibleChapterVerse number', () => {
  it.each([
    [null, '4'],
    [undefined, '4'],
    [9, '4-9'],
  ])('with number_end %s shows %s', async (number_end, expected) => {
    const wrapper = await mountSuspended(BibleChapterVerse, {
      props: { verse: { ...verse, number_end }, isFocused: false },
    })

    expect(wrapper.find('.verse-content > span').text()).toBe(expected)
  })
})
