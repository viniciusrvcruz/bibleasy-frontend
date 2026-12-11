import { afterEach, describe, expect, it } from 'vitest'
import { mockComponent, mountSuspended } from '@nuxt/test-utils/runtime'
import BibleChapterChapterHeader from '~/components/bible/chapter/ChapterHeader.vue'
import { useFullscreen } from '~/composables/bible/useBibleFullscreen'
import { FONT_SIZE_SCALE, LINE_HEIGHT_SCALE } from '~/utils/bible/readerTypography'

mockComponent('Icon', {
  props: ['icon'],
  template: '<span />',
})

const verseSelectorTrigger = 'label[for="select_verse_modal"]'

function mountHeader() {
  return mountSuspended(BibleChapterChapterHeader, {
    props: {
      bookName: 'João',
      chapterNumber: 1,
      fontSize: FONT_SIZE_SCALE.default,
      lineHeight: LINE_HEIGHT_SCALE.default,
      fontFamily: 'font-serif',
    },
  })
}

describe('BibleChapterChapterHeader', () => {
  afterEach(() => {
    useFullscreen().disable()
  })

  it('opens the verse selector from the header', async () => {
    const wrapper = await mountHeader()

    expect(wrapper.find(verseSelectorTrigger).text()).toContain('João 1')
  })

  it('keeps the verse selector reachable in fullscreen', async () => {
    useFullscreen().enable()
    const wrapper = await mountHeader()

    expect(wrapper.find('button[aria-label="Sair da tela cheia"]').exists()).toBe(true)
    expect(wrapper.find(verseSelectorTrigger).text()).toContain('João 1')
  })
})
