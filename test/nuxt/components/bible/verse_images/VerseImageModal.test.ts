import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mockComponent, mountSuspended } from '@nuxt/test-utils/runtime'
import { flushPromises, type VueWrapper } from '@vue/test-utils'
import VerseImageModal from '~/components/bible/verse_images/VerseImageModal.vue'
import type { VerseImage } from '~/types/verseImage/VerseImage.type'

const screen = vi.hoisted(() => ({ isWide: true }))

const actions = vi.hoisted(() => ({
  detect: vi.fn(),
  share: vi.fn(),
  copy: vi.fn(),
  download: vi.fn(),
  load: vi.fn(),
}))

vi.mock('@vueuse/core', async (importOriginal) => {
  const { ref } = await import('vue')
  return {
    ...await importOriginal<typeof import('@vueuse/core')>(),
    useMediaQuery: () => ref(screen.isWide),
  }
})

vi.mock('~/utils/bible/verseImageActions', async (importOriginal) => {
  const original = await importOriginal<typeof import('~/utils/bible/verseImageActions')>()
  return {
    ...original,
    detectPrimaryImageAction: actions.detect,
    shareImage: actions.share,
    copyImage: actions.copy,
    downloadImage: actions.download,
    createImageBlobCache: () => original.createImageBlobCache(actions.load),
  }
})

mockComponent('Icon', {
  props: ['icon'],
  template: '<span />',
})

function makeImage(id: string, attribution: string | null = '© Provider'): VerseImage {
  return {
    id,
    passage_id: 'PSA.23.1-3',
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

const images = [makeImage('a'), makeImage('b', null), makeImage('c')]

type ModalWrapper = VueWrapper<InstanceType<typeof VerseImageModal>>

const mounted: ModalWrapper[] = []

async function openModal(props: Partial<{ images: VerseImage[], initialIndex: number }> = {}) {
  const wrapper = await mountSuspended(VerseImageModal, {
    props: { images, initialIndex: 0, reference: 'Salmos 23:1-3 · ARA', ...props },
    attachTo: document.body,
  }) as ModalWrapper
  mounted.push(wrapper)

  wrapper.vm.open()
  await flushPromises()

  return wrapper
}

const stageImage = (wrapper: ModalWrapper) => wrapper.find('img[alt="Imagem com Salmos 23:1-3 · ARA"]')
const buttonByText = (wrapper: ModalWrapper, text: string) =>
  wrapper.findAll('button').find(button => button.text() === text)
const pressOnDialog = (wrapper: ModalWrapper, key: string) => {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
  wrapper.find('dialog').element.dispatchEvent(event)
  return event
}

describe('VerseImageModal', () => {
  beforeEach(() => {
    screen.isWide = true
    actions.detect.mockReturnValue('share')
    actions.load.mockImplementation(async () => new Blob(['image'], { type: 'image/jpeg' }))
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
    vi.unstubAllGlobals()
    vi.useRealTimers()
    Object.values(actions).forEach(mock => mock.mockReset())
    document.body.innerHTML = ''
  })

  it('opens on the chosen image, described by the reference', async () => {
    const wrapper = await openModal({ initialIndex: 2 })

    expect(wrapper.find('dialog').attributes('open')).toBeDefined()
    expect(stageImage(wrapper).attributes('src')).toBe(images[2]!.urls.card)
    expect(wrapper.text()).toContain('3 / 3')
    expect(wrapper.text()).toContain('Salmos 23:1-3 · ARA')
  })

  it('has no image to download until it opens', async () => {
    const wrapper = await mountSuspended(VerseImageModal, {
      props: { images, initialIndex: 0, reference: 'Salmos 23:1-3 · ARA' },
    }) as ModalWrapper
    mounted.push(wrapper)

    expect(wrapper.find('img').exists()).toBe(false)
    expect(actions.load).not.toHaveBeenCalled()
  })

  it('has its content in place when the dialog opens, for the initial focus', async () => {
    let hadCloseButton = false
    vi.mocked(HTMLDialogElement.prototype.showModal).mockImplementation(function (this: HTMLDialogElement) {
      hadCloseButton = this.querySelector('button[aria-label="Fechar"].btn') !== null
    })

    await openModal()

    expect(hadCloseButton).toBe(true)
  })

  it('keeps the images and the reference it opened with when the parent swaps them', async () => {
    const wrapper = await openModal({ initialIndex: 2 })

    await wrapper.setProps({ images: [makeImage('other')], reference: 'Salmos 23:5 · ARA' })

    expect(stageImage(wrapper).attributes('src')).toBe(images[2]!.urls.card)
    expect(wrapper.text()).toContain('3 / 3')

    wrapper.vm.close()
    wrapper.vm.open()
    await flushPromises()

    expect(wrapper.find('img[alt="Imagem com Salmos 23:5 · ARA"]').attributes('src')).toBe(makeImage('other').urls.card)
  })

  it('shows the cached thumb under the card, so a switch shows the new image at once', async () => {
    const wrapper = await openModal()

    await wrapper.find('button[aria-label="Ver imagem 3 de 3"]').trigger('click')

    const layers = [...stageImage(wrapper).element.parentElement!.querySelectorAll('img')]
    expect(layers.map(image => image.getAttribute('src'))).toEqual([images[2]!.urls.thumb, images[2]!.urls.card])
  })

  it('fetches the card of the neighbouring images ahead', async () => {
    const requested: string[] = []
    vi.stubGlobal('Image', class {
      set src(url: string) {
        requested.push(url)
      }
    })

    const wrapper = await openModal({ initialIndex: 1 })

    expect(requested).toEqual(expect.arrayContaining([images[0]!.urls.card, images[2]!.urls.card]))

    requested.length = 0
    await wrapper.find('button[aria-label="Próxima imagem"]').trigger('click')

    expect(requested).toEqual(expect.arrayContaining([images[1]!.urls.card, images[0]!.urls.card]))
  })

  it('scrolls the thumbnails to the current image', async () => {
    const scrolled: Array<string | null> = []
    vi.spyOn(Element.prototype, 'scrollIntoView').mockImplementation(function (this: Element) {
      scrolled.push(this.getAttribute('aria-label'))
    })

    const wrapper = await openModal({ initialIndex: 1 })
    await wrapper.find('button[aria-label="Próxima imagem"]').trigger('click')

    expect(scrolled).toEqual(['Ver imagem 2 de 3', 'Ver imagem 3 de 3'])
  })

  it('opens the full screen view from its button and from the image', async () => {
    const wrapper = await openModal()
    const viewer = () => wrapper.find('dialog[aria-label="Imagem em tela cheia"]')

    await wrapper.find('button[aria-label="Ver em tela cheia"]').trigger('click')

    expect(viewer().attributes('open')).toBeDefined()
    expect(viewer().find('img').attributes('src')).toBe(images[0]!.urls.full)

    await viewer().find('button[aria-label="Fechar tela cheia"]').trigger('click')
    await stageImage(wrapper).trigger('click')

    expect(viewer().attributes('open')).toBeDefined()
  })

  it('moves between images inside the full screen view, by button and arrow key', async () => {
    const wrapper = await openModal()
    const viewer = () => wrapper.find('dialog[aria-label="Imagem em tela cheia"]')
    await wrapper.find('button[aria-label="Ver em tela cheia"]').trigger('click')

    await viewer().find('button[aria-label="Próxima imagem"]').trigger('click')

    expect(viewer().find('img').attributes('src')).toBe(images[1]!.urls.full)

    viewer().element.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }))
    await flushPromises()

    expect(viewer().find('img').attributes('src')).toBe(images[2]!.urls.full)
    expect(wrapper.text()).toContain('3 / 3')
  })

  it('is labelled by its title', async () => {
    const wrapper = await openModal()

    const titleId = wrapper.find('dialog').attributes('aria-labelledby')

    expect(wrapper.find(`#${titleId}`).text()).toBe('Imagens do versículo')
  })

  it('moves between images with the arrows, wrapping around the ends', async () => {
    const wrapper = await openModal()

    await wrapper.find('button[aria-label="Imagem anterior"]').trigger('click')
    expect(wrapper.text()).toContain('3 / 3')

    await wrapper.find('button[aria-label="Próxima imagem"]').trigger('click')
    expect(wrapper.text()).toContain('1 / 3')
  })

  it('jumps to an image from its thumbnail', async () => {
    const wrapper = await openModal()

    await wrapper.find('button[aria-label="Ver imagem 2 de 3"]').trigger('click')

    expect(stageImage(wrapper).attributes('src')).toBe(images[1]!.urls.card)
    expect(wrapper.find('button[aria-label="Ver imagem 2 de 3"]').attributes('aria-current')).toBe('true')
  })

  it('moves between images with ←/→ pressed inside the dialog', async () => {
    const wrapper = await openModal()

    const event = pressOnDialog(wrapper, 'ArrowRight')
    await flushPromises()

    expect(event.defaultPrevented).toBe(true)
    expect(wrapper.text()).toContain('2 / 3')

    pressOnDialog(wrapper, 'ArrowLeft')
    await flushPromises()

    expect(wrapper.text()).toContain('1 / 3')
  })

  it('does not listen to arrows on window', async () => {
    const wrapper = await openModal()

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }))
    await flushPromises()

    expect(wrapper.text()).toContain('1 / 3')
  })

  it('ignores arrows with a modifier', async () => {
    const wrapper = await openModal()

    const event = new KeyboardEvent('keydown', { key: 'ArrowRight', shiftKey: true, bubbles: true, cancelable: true })
    wrapper.find('dialog').element.dispatchEvent(event)
    await flushPromises()

    expect(event.defaultPrevented).toBe(false)
    expect(wrapper.text()).toContain('1 / 3')
  })

  it('stops listening to the dialog on unmount', async () => {
    const wrapper = await openModal()
    const dialog = wrapper.find('dialog').element
    const removeEventListener = vi.spyOn(dialog, 'removeEventListener')

    wrapper.unmount()
    mounted.splice(mounted.indexOf(wrapper), 1)

    expect(removeEventListener).toHaveBeenCalledWith('keydown', expect.any(Function))
  })

  it('shows the attribution whenever the image has one', async () => {
    const wrapper = await openModal()
    expect(wrapper.text()).toContain('© Provider')

    await wrapper.find('button[aria-label="Próxima imagem"]').trigger('click')
    expect(wrapper.text()).not.toContain('© Provider')
  })

  it('never names the image provider in its own copy', async () => {
    const wrapper = await openModal({ images: [makeImage('a', null), makeImage('b', null)] })

    expect(wrapper.html()).not.toMatch(/youversion/i)
  })

  it('has no arrows, counter or thumbnails for a single image', async () => {
    const wrapper = await openModal({ images: [makeImage('a')] })

    expect(wrapper.find('button[aria-label="Próxima imagem"]').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('1 / 1')
    expect(wrapper.find('button[aria-label="Ver imagem 1 de 1"]').exists()).toBe(false)
  })

  it('downloads the full image of the current one ahead of a share', async () => {
    await openModal({ initialIndex: 1 })

    expect(actions.load).toHaveBeenCalledExactlyOnceWith(images[1]!.urls.full)
  })

  it('downloads ahead the full image of each image it moves to', async () => {
    const wrapper = await openModal()

    await wrapper.find('button[aria-label="Próxima imagem"]').trigger('click')

    expect(actions.load.mock.calls.map(([url]) => url)).toEqual([images[0]!.urls.full, images[1]!.urls.full])
  })

  describe('main action', () => {
    it('shares the full image of the current one', async () => {
      actions.share.mockResolvedValue('shared')
      const wrapper = await openModal({ initialIndex: 2 })

      await buttonByText(wrapper, 'Compartilhar')!.trigger('click')
      await flushPromises()

      const [blob, options] = actions.share.mock.calls[0]!
      await expect(blob).resolves.toEqual(expect.any(Blob))
      expect(options).toEqual({ reference: 'Salmos 23:1-3 · ARA', position: 3 })
      expect(actions.load).toHaveBeenCalledOnce()
    })

    it('stays quiet when the person dismisses the share sheet', async () => {
      actions.share.mockResolvedValue('cancelled')
      const wrapper = await openModal()

      await buttonByText(wrapper, 'Compartilhar')!.trigger('click')
      await flushPromises()

      expect(wrapper.find('[role="status"]').text()).toBe('')
    })

    it('says so when sharing fails', async () => {
      actions.share.mockResolvedValue('failed')
      const wrapper = await openModal()

      await buttonByText(wrapper, 'Compartilhar')!.trigger('click')
      await flushPromises()

      expect(wrapper.find('[role="status"]').text()).toBe('Não foi possível compartilhar a imagem.')
    })

    it('copies the image when sharing files is not supported, confirming for a moment', async () => {
      vi.useFakeTimers()
      actions.detect.mockReturnValue('copy')
      actions.copy.mockResolvedValue(true)
      const wrapper = await openModal()

      await buttonByText(wrapper, 'Copiar imagem')!.trigger('click')
      await flushPromises()

      expect(actions.copy).toHaveBeenCalledOnce()
      const copied = buttonByText(wrapper, 'Imagem copiada')!
      expect(copied.classes()).toContain('bg-success')

      await vi.advanceTimersByTimeAsync(2000)

      expect(buttonByText(wrapper, 'Copiar imagem')).toBeDefined()
    })

    it('says so when copying fails', async () => {
      actions.detect.mockReturnValue('copy')
      actions.copy.mockResolvedValue(false)
      const wrapper = await openModal()

      await buttonByText(wrapper, 'Copiar imagem')!.trigger('click')
      await flushPromises()

      expect(wrapper.find('[role="status"]').text()).toBe('Não foi possível copiar a imagem.')
    })

    it.each([
      ['copy', 'copy', true, 'Copiar imagem'],
      ['failed copy', 'copy', false, 'Copiar imagem'],
      ['failed share', 'share', 'failed', 'Compartilhar'],
      ['failed download', 'download', false, 'Baixar'],
    ] as const)('does not report a %s on another image', async (_, action, result, label) => {
      actions.detect.mockReturnValue(action === 'share' ? 'share' : 'copy')
      let finish = (_result: unknown) => {}
      actions[action].mockReturnValue(new Promise((resolve) => { finish = resolve }))
      const wrapper = await openModal()

      await buttonByText(wrapper, label)!.trigger('click')
      await wrapper.find('button[aria-label="Próxima imagem"]').trigger('click')
      finish(result)
      await flushPromises()

      expect(actions[action]).toHaveBeenCalledOnce()
      expect(buttonByText(wrapper, 'Imagem copiada')).toBeUndefined()
      expect(wrapper.find('[role="status"]').text()).toBe('')
    })

    it('leaves only the download when the device can neither share nor copy images', async () => {
      actions.detect.mockReturnValue(null)
      const wrapper = await openModal()

      expect(buttonByText(wrapper, 'Compartilhar')).toBeUndefined()
      expect(buttonByText(wrapper, 'Copiar imagem')).toBeUndefined()
      expect(buttonByText(wrapper, 'Baixar')!.classes()).toContain('btn-primary')
    })
  })

  it('downloads the current image', async () => {
    actions.download.mockResolvedValue(true)
    const wrapper = await openModal({ initialIndex: 1 })

    await buttonByText(wrapper, 'Baixar')!.trigger('click')
    await flushPromises()

    expect(actions.download).toHaveBeenCalledWith(expect.any(Promise), { reference: 'Salmos 23:1-3 · ARA', position: 2 })
  })

  it('says so when the download fails', async () => {
    actions.download.mockResolvedValue(false)
    const wrapper = await openModal()

    await buttonByText(wrapper, 'Baixar')!.trigger('click')
    await flushPromises()

    expect(wrapper.find('[role="status"]').text()).toBe('Não foi possível baixar a imagem.')
  })

  it('gives the focus back to what opened it when it closes', async () => {
    const opener = document.createElement('button')
    document.body.append(opener)
    opener.focus()

    const wrapper = await openModal()
    ;(document.querySelector('dialog button') as HTMLButtonElement).focus()

    await wrapper.find('button[aria-label="Fechar"]').trigger('click')

    expect(wrapper.find('dialog').attributes('open')).toBeUndefined()
    expect(document.activeElement).toBe(opener)
  })

  describe('on small screens', () => {
    beforeEach(() => {
      screen.isWide = false
    })

    it('shows every image as a slide and a dot per image', async () => {
      const wrapper = await openModal({ initialIndex: 1 })

      expect(wrapper.findAll('[class*="snap-center"]')).toHaveLength(3)
      expect(wrapper.find('button[aria-label="Ir para a imagem 2 de 3"]').attributes('aria-current')).toBe('true')
    })

    it('still shows a dot per image when there are as many as the API returns', async () => {
      const many = Array.from({ length: 20 }, (_, position) => makeImage(`many-${position}`))
      const wrapper = await openModal({ images: many, initialIndex: 11 })

      const dots = wrapper.findAll('button[aria-label^="Ir para a imagem"]')
      const selected = dots.filter((dot) => dot.attributes('aria-current') === 'true')

      expect(dots).toHaveLength(20)
      expect(selected.map((dot) => dot.attributes('aria-label'))).toEqual(['Ir para a imagem 12 de 20'])
    })

    it('stops at every slide, so a fast swipe moves a single image', async () => {
      const wrapper = await openModal()

      const slides = wrapper.findAll('.snap-x > *')

      expect(slides).toHaveLength(3)
      expect(slides.every(slide => slide.classes().includes('snap-always'))).toBe(true)
    })

    describe('slides a swipe can stop at', () => {
      async function pressSlide(index: number) {
        const wrapper = await openModal({ images: ['a', 'b', 'c', 'd', 'e'].map(id => makeImage(id)) })
        const slides = wrapper.find('.snap-x')
        Object.defineProperty(slides.element, 'clientWidth', { configurable: true, value: 300 })
        slides.element.scrollLeft = index * 300
        await slides.trigger('pointerdown')

        const reachable = () => wrapper.findAll('.snap-x > *')
          .flatMap((slide, position) => (slide.element as HTMLElement).style.scrollSnapAlign === 'none' ? [] : [position])

        return { wrapper, slides, reachable }
      }

      it.each([
        [0, [0, 1]],
        [2, [1, 2, 3]],
      ])('are only the neighbours of slide %i', async (index, expected) => {
        const { reachable } = await pressSlide(index)

        expect(reachable()).toEqual(expected)
      })

      it('are all of them again before a jump to a farther image', async () => {
        const { wrapper, slides, reachable } = await pressSlide(0)
        let atScroll: number[] = []
        slides.element.scrollTo = vi.fn(() => { atScroll = reachable() })

        await wrapper.find('button[aria-label="Ir para a imagem 5 de 5"]').trigger('click')

        expect(atScroll).toEqual([0, 1, 2, 3, 4])
      })

      it('are all of them again with the wheel', async () => {
        const { slides, reachable } = await pressSlide(0)

        await slides.trigger('wheel')

        expect(reachable()).toEqual([0, 1, 2, 3, 4])
      })
    })

    it('follows the slide the person swipes to', async () => {
      const wrapper = await openModal()
      const slides = wrapper.find('.snap-x').element as HTMLElement
      Object.defineProperty(slides, 'clientWidth', { configurable: true, value: 300 })
      slides.scrollLeft = 600

      await wrapper.find('.snap-x').trigger('scroll')

      expect(wrapper.text()).toContain('3 / 3')
      expect(actions.load).toHaveBeenLastCalledWith(images[2]!.urls.full)
    })

    it.each(['pointerdown', 'wheel'])('follows a swipe back (%s) that interrupts the slide to the next image', async (gesture) => {
      const wrapper = await openModal()
      const slides = wrapper.find('.snap-x')
      Object.defineProperty(slides.element, 'clientWidth', { configurable: true, value: 300 })
      ;(slides.element as HTMLElement).scrollTo = vi.fn()

      await wrapper.find('button[aria-label="Próxima imagem"]').trigger('click')
      slides.element.scrollLeft = 90
      await slides.trigger('scroll')
      expect(wrapper.text()).toContain('2 / 3')

      await slides.trigger(gesture)
      slides.element.scrollLeft = 0
      await slides.trigger('scroll')

      expect(wrapper.text()).toContain('1 / 3')
    })

    it('moves to an image from its dot', async () => {
      const wrapper = await openModal()

      await wrapper.find('button[aria-label="Ir para a imagem 3 de 3"]').trigger('click')

      expect(wrapper.text()).toContain('3 / 3')
    })

    it('moves between images with the previous and next buttons, wrapping around', async () => {
      const wrapper = await openModal()
      const slides = wrapper.find('.snap-x').element as HTMLElement
      const scrollTo = vi.fn()
      Object.defineProperty(slides, 'clientWidth', { configurable: true, value: 300 })
      slides.scrollTo = scrollTo

      await wrapper.find('button[aria-label="Imagem anterior"]').trigger('click')

      expect(wrapper.text()).toContain('3 / 3')
      expect(scrollTo).toHaveBeenLastCalledWith(expect.objectContaining({ left: 600 }))

      await wrapper.find('button[aria-label="Próxima imagem"]').trigger('click')

      expect(wrapper.text()).toContain('1 / 3')
    })

    it('slides to a neighbour and jumps straight to a farther image', async () => {
      const wrapper = await openModal()
      const scrollTo = vi.fn()
      ;(wrapper.find('.snap-x').element as HTMLElement).scrollTo = scrollTo

      await wrapper.find('button[aria-label="Próxima imagem"]').trigger('click')
      expect(scrollTo).toHaveBeenLastCalledWith(expect.objectContaining({ behavior: 'smooth' }))

      await wrapper.find('button[aria-label="Próxima imagem"]').trigger('click')
      await wrapper.find('button[aria-label="Próxima imagem"]').trigger('click')
      expect(wrapper.text()).toContain('1 / 3')
      expect(scrollTo).toHaveBeenLastCalledWith(expect.objectContaining({ behavior: 'instant' }))
    })

    it('hides the previous and next buttons with a single image', async () => {
      const wrapper = await openModal({ images: images.slice(0, 1) })

      expect(wrapper.find('button[aria-label="Imagem anterior"]').exists()).toBe(false)
      expect(wrapper.find('button[aria-label="Próxima imagem"]').exists()).toBe(false)
    })

    it('opens the full screen view from its button on the image', async () => {
      const wrapper = await openModal()

      await wrapper.find('button[aria-label="Ver em tela cheia"]').trigger('click')

      expect(wrapper.find('dialog[aria-label="Imagem em tela cheia"]').attributes('open')).toBeDefined()
    })

    it('keeps the download as an icon button next to the main action', async () => {
      const wrapper = await openModal()

      expect(buttonByText(wrapper, 'Compartilhar')).toBeDefined()
      expect(wrapper.find('button[aria-label="Baixar imagem"]').exists()).toBe(true)
    })
  })
})
