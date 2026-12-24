import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mockComponent, mountSuspended } from '@nuxt/test-utils/runtime'
import { flushPromises, type VueWrapper } from '@vue/test-utils'
import VerseImageViewer from '~/components/bible/verse_images/VerseImageViewer.vue'
import type { VerseImage } from '~/types/verseImage/VerseImage.type'

mockComponent('Icon', {
  props: ['icon'],
  template: '<span />',
})

function makeImage(id: string, attribution: string | null = '© Provider'): VerseImage {
  return {
    id,
    passage_id: 'PSA.23.1',
    urls: {
      thumb: `https://cdn.example.com/${id}.jpg?size=thumb`,
      card: `https://cdn.example.com/${id}.jpg?size=card`,
      full: `https://cdn.example.com/${id}.jpg?size=full`,
    },
    width: 1280,
    height: 1280,
    aspect_ratio: 1,
    attribution,
  }
}

type ViewerWrapper = VueWrapper<InstanceType<typeof VerseImageViewer>>

const mounted: ViewerWrapper[] = []

async function openViewer(props: Partial<{ image: VerseImage, counter: string, hasMany: boolean }> = {}) {
  const wrapper = await mountSuspended(VerseImageViewer, {
    props: { image: makeImage('a'), alt: 'Imagem com Salmos 23:1 · ARA', counter: '1 / 3', hasMany: true, ...props },
    attachTo: document.body,
  }) as ViewerWrapper
  mounted.push(wrapper)

  wrapper.vm.open()
  await flushPromises()

  return wrapper
}

const zoomButton = (wrapper: ViewerWrapper) =>
  wrapper.find('button[aria-label="Ampliar imagem"], button[aria-label="Reduzir imagem"]')

describe('VerseImageViewer', () => {
  beforeEach(() => {
    vi.spyOn(HTMLDialogElement.prototype, 'showModal').mockImplementation(function (this: HTMLDialogElement) {
      this.setAttribute('open', '')
    })
    vi.spyOn(HTMLDialogElement.prototype, 'close').mockImplementation(function (this: HTMLDialogElement) {
      this.removeAttribute('open')
      this.dispatchEvent(new Event('close'))
    })
  })

  afterEach(() => {
    mounted.splice(0).forEach(wrapper => wrapper.unmount())
    vi.restoreAllMocks()
    document.body.innerHTML = ''
  })

  it('opens full screen with the full size image and its credit', async () => {
    const wrapper = await openViewer()

    const dialog = wrapper.find('dialog')
    expect(dialog.attributes('open')).toBeDefined()
    expect(dialog.attributes('aria-label')).toBe('Imagem em tela cheia')
    expect(wrapper.find('img').attributes('src')).toBe(makeImage('a').urls.full)
    expect(wrapper.find('img').attributes('alt')).toBe('Imagem com Salmos 23:1 · ARA')
    expect(wrapper.text()).toContain('© Provider')
  })

  it('only has the full size image while it is open', async () => {
    const wrapper = await mountSuspended(VerseImageViewer, {
      props: { image: makeImage('a'), alt: '', counter: '1 / 3', hasMany: true },
    }) as ViewerWrapper
    mounted.push(wrapper)

    expect(wrapper.find('img').exists()).toBe(false)

    wrapper.vm.open()
    await flushPromises()
    expect(wrapper.find('img').exists()).toBe(true)

    await wrapper.find('button[aria-label="Fechar tela cheia"]').trigger('click')
    expect(wrapper.find('img').exists()).toBe(false)
  })

  it('closes from its button and gives the focus back', async () => {
    const opener = document.createElement('button')
    document.body.append(opener)
    opener.focus()
    const wrapper = await openViewer()

    await wrapper.find('button[aria-label="Fechar tela cheia"]').trigger('click')

    expect(wrapper.find('dialog').attributes('open')).toBeUndefined()
    expect(document.activeElement).toBe(opener)
  })

  it('zooms in and out from the button', async () => {
    const wrapper = await openViewer()

    await zoomButton(wrapper).trigger('click')
    await flushPromises()

    expect(zoomButton(wrapper).attributes('aria-label')).toBe('Reduzir imagem')
    expect(wrapper.find('img').attributes('style')).toContain('scale(2.5)')

    await zoomButton(wrapper).trigger('click')

    expect(zoomButton(wrapper).attributes('aria-label')).toBe('Ampliar imagem')
    expect(wrapper.find('img').attributes('style') ?? '').not.toContain('scale')
  })

  it('zooms in when the image is clicked', async () => {
    const wrapper = await openViewer()

    await wrapper.find('img').trigger('click', { clientX: 150, clientY: 150 })
    await flushPromises()

    expect(zoomButton(wrapper).attributes('aria-label')).toBe('Reduzir imagem')
  })

  it('zooms with the wheel without scrolling the page', async () => {
    const wrapper = await openViewer()
    const event = new WheelEvent('wheel', { deltaY: -300, bubbles: true, cancelable: true })

    wrapper.find('img').element.dispatchEvent(event)
    await flushPromises()

    expect(event.defaultPrevented).toBe(true)
    expect(zoomButton(wrapper).attributes('aria-label')).toBe('Reduzir imagem')
  })

  it('closes on a click outside the image, but not on the image', async () => {
    const wrapper = await openViewer()

    await wrapper.find('img').trigger('click')
    expect(wrapper.find('dialog').attributes('open')).toBeDefined()

    wrapper.find('img').element.parentElement!.click()
    await flushPromises()
    expect(wrapper.find('dialog').attributes('open')).toBeUndefined()
  })

  it('starts the next image unzoomed', async () => {
    const wrapper = await openViewer()
    await zoomButton(wrapper).trigger('click')
    await flushPromises()

    await wrapper.setProps({ image: makeImage('b') })

    expect(zoomButton(wrapper).attributes('aria-label')).toBe('Ampliar imagem')
    expect(wrapper.find('img').attributes('src')).toBe(makeImage('b').urls.full)
  })

  it('asks for the previous and next image', async () => {
    const wrapper = await openViewer({ counter: '2 / 3' })

    await wrapper.find('button[aria-label="Imagem anterior"]').trigger('click')
    await wrapper.find('button[aria-label="Próxima imagem"]').trigger('click')

    expect(wrapper.text()).toContain('2 / 3')
    expect(wrapper.emitted('previous')).toHaveLength(1)
    expect(wrapper.emitted('next')).toHaveLength(1)
  })

  it('hides the navigation for a single image and an empty credit', async () => {
    const wrapper = await openViewer({ image: makeImage('a', null), hasMany: false })

    expect(wrapper.find('button[aria-label="Próxima imagem"]').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('1 / 3')
    expect(wrapper.text()).not.toContain('©')
  })
})
