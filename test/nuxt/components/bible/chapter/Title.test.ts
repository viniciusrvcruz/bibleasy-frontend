import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import BibleChapterTitle from '~/components/bible/chapter/Title.vue'
import { VerseTitlePositionEnum, VerseTitleTypeEnum } from '~/types/verseTitle/verseTitle.schema'

function mountTitle(type: VerseTitleTypeEnum) {
  return mountSuspended(BibleChapterTitle, {
    props: {
      title: { text: 'Tribo: Chefe', type, position: VerseTitlePositionEnum.CUSTOM, slug: '1' },
    },
  })
}

describe('BibleChapterTitle', () => {
  it.each([VerseTitleTypeEnum.SECTION, VerseTitleTypeEnum.REFERENCE])('renders a %s title as a heading', async (type) => {
    const wrapper = await mountTitle(type)

    expect(wrapper.find('h2').text()).toBe('Tribo: Chefe')
  })

  it('renders a table header as bold text, not as a heading', async () => {
    const wrapper = await mountTitle(VerseTitleTypeEnum.TABLE_HEADER)

    expect(wrapper.find('h2').exists()).toBe(false)
    expect(wrapper.find('p').text()).toBe('Tribo: Chefe')
    expect(wrapper.find('p').classes()).toContain('font-bold')
  })
})
