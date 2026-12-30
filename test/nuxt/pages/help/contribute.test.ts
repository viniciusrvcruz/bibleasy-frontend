import { describe, expect, it, vi } from 'vitest'
import { mockComponent, mockNuxtImport, mountSuspended } from '@nuxt/test-utils/runtime'
import ContributePage from '~/pages/help/contribute/index.vue'

const open = vi.hoisted(() => vi.fn())

mockNuxtImport('useSupportModal', () => () => ({ open, registerRef: vi.fn() }))

mockComponent('Icon', {
  props: ['icon'],
  template: '<span />',
})

describe('contribute page', () => {
  it('links to both repositories', async () => {
    const wrapper = await mountSuspended(ContributePage)
    const hrefs = wrapper.findAll('a').map(link => link.attributes('href'))

    expect(hrefs).toContain('https://github.com/viniciusrvcruz/bibleasy-frontend')
    expect(hrefs).toContain('https://github.com/viniciusrvcruz/bibleasy-backend')
  })

  it('opens the support form', async () => {
    const wrapper = await mountSuspended(ContributePage)

    await wrapper.find('button').trigger('click')

    expect(open).toHaveBeenCalledOnce()
  })
})
