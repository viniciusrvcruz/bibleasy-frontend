import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import { mockComponent, mountSuspended } from '@nuxt/test-utils/runtime'
import BibleChapterChapterHeader from '~/components/bible/chapter/ChapterHeader.vue'
import { provideVerseSelectorContext } from '~/composables/bible/useVerseSelectorContext'
import { useFullscreen } from '~/composables/bible/useBibleFullscreen'
import { FONT_SIZE_SCALE, LINE_HEIGHT_SCALE } from '~/utils/bible/readerTypography'

mockComponent('Icon', {
  props: ['icon'],
  template: '<span />',
})

const verseSelectorTrigger = 'button[aria-label="Selecionar versículo"]'
const openVerseSelector = vi.fn()

function mountHeader() {
  return mountSuspended(defineComponent({
    setup() {
      provideVerseSelectorContext({ openVerseSelector })

      return () => h(BibleChapterChapterHeader, {
        bookName: 'João',
        chapterNumber: 1,
        fontSize: FONT_SIZE_SCALE.default,
        lineHeight: LINE_HEIGHT_SCALE.default,
        fontFamily: 'font-serif',
      })
    },
  }))
}

describe('BibleChapterChapterHeader', () => {
  afterEach(() => {
    useFullscreen().disable()
    openVerseSelector.mockReset()
  })

  it('opens the verse selector from the header', async () => {
    const wrapper = await mountHeader()
    const trigger = wrapper.find(verseSelectorTrigger)

    await trigger.trigger('click')

    expect(trigger.text()).toContain('João 1')
    expect(openVerseSelector).toHaveBeenCalledOnce()
  })

  it('keeps the verse selector reachable in fullscreen', async () => {
    useFullscreen().enable()
    const wrapper = await mountHeader()

    expect(wrapper.find('button[aria-label="Sair da tela cheia"]').exists()).toBe(true)
    await wrapper.find(verseSelectorTrigger).trigger('click')
    expect(openVerseSelector).toHaveBeenCalledOnce()
  })
})
