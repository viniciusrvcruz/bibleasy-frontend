import { describe, expect, it, vi } from 'vitest'
import { mockComponent, mockNuxtImport, mountSuspended } from '@nuxt/test-utils/runtime'
import BibleChapterFooter from '~/components/bible/chapter/Footer.vue'

const open = vi.hoisted(() => vi.fn())

mockNuxtImport('useSupportModal', () => () => ({ open, registerRef: vi.fn() }))

mockComponent('Icon', {
  props: ['icon'],
  template: '<span />',
})

describe('BibleChapterFooter', () => {
  it('lets the reader report a problem in the text', async () => {
    const wrapper = await mountSuspended(BibleChapterFooter)

    await wrapper.find('button').trigger('click')

    expect(open).toHaveBeenCalledOnce()
  })
})
