import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { useChapterViewTracking } from '~/composables/bible/useChapterViewTracking'
import type { ChapterTracking } from '~/types/chapter/Chapter.type'
import { trackChapterView } from '~/utils/bible/chapterViewTracking'

vi.mock('~/utils/bible/chapterViewTracking', () => ({
  trackChapterView: vi.fn(),
}))

const mounted: Array<{ unmount: () => void }> = []

async function mountTracking(initial: ChapterTracking | null) {
  const tracking = ref<ChapterTracking | null>(initial)

  const Host = defineComponent({
    setup() {
      useChapterViewTracking(tracking)
      return () => h('div')
    },
  })

  const wrapper = await mountSuspended(Host)
  mounted.push(wrapper)

  return { tracking, unmount: () => wrapper.unmount() }
}

describe('useChapterViewTracking', () => {
  afterEach(() => {
    mounted.splice(0).forEach(wrapper => wrapper.unmount())
    vi.clearAllMocks()
  })

  it('reports the view once the chapter is mounted', async () => {
    await mountTracking({ provider: 'fums', token: 'token-1' })

    expect(trackChapterView).toHaveBeenCalledExactlyOnceWith({ provider: 'fums', token: 'token-1' })
  })

  it('hands a chapter without tracking to the tracker, which skips it', async () => {
    await mountTracking(null)

    expect(trackChapterView).toHaveBeenCalledExactlyOnceWith(null)
  })

  it('reports again when the displayed chapter changes', async () => {
    const { tracking } = await mountTracking({ provider: 'fums', token: 'token-1' })

    tracking.value = { provider: 'fums', token: 'token-2' }
    await nextTick()

    expect(trackChapterView).toHaveBeenCalledTimes(2)
    expect(trackChapterView).toHaveBeenLastCalledWith({ provider: 'fums', token: 'token-2' })
  })

  it('does not report again when the same chapter is re-rendered', async () => {
    const { tracking } = await mountTracking({ provider: 'fums', token: 'token-1' })

    tracking.value = { provider: 'fums', token: 'token-1' }
    await nextTick()

    expect(trackChapterView).toHaveBeenCalledOnce()
  })

  it('stops reporting after unmount', async () => {
    const { tracking, unmount } = await mountTracking({ provider: 'fums', token: 'token-1' })

    unmount()
    tracking.value = { provider: 'fums', token: 'token-2' }
    await nextTick()

    expect(trackChapterView).toHaveBeenCalledOnce()
  })
})
