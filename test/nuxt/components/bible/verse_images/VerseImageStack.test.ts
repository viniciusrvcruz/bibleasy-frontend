import { afterEach, describe, expect, it, vi } from 'vitest'
import { mockComponent, mountSuspended } from '@nuxt/test-utils/runtime'
import VerseImageStack from '~/components/bible/verse_images/VerseImageStack.vue'
import type { VerseImage } from '~/types/verseImage/VerseImage.type'

const device = vi.hoisted(() => ({ canFan: true }))

vi.mock('@vueuse/core', async (importOriginal) => {
  const { ref } = await import('vue')
  return {
    ...await importOriginal<typeof import('@vueuse/core')>(),
    useMediaQuery: () => ref(device.canFan),
  }
})

mockComponent('Icon', {
  props: ['icon'],
  template: '<span />',
})

function makeImages(count: number): VerseImage[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `image-${index}`,
    passage_id: 'LAM.3.22-23',
    urls: {
      thumb: `https://cdn.example.com/${index}.jpg?size=thumb`,
      card: `https://cdn.example.com/${index}.jpg?size=card`,
      full: `https://cdn.example.com/${index}.jpg?size=full`,
    },
    width: 1280,
    height: 1280,
    aspect_ratio: 1,
    attribution: null,
  }))
}

describe('VerseImageStack', () => {
  afterEach(() => {
    device.canFan = true
  })

  describe('on a large screen with hover', () => {
    it('shows up to three cards, each opening its own image', async () => {
      const wrapper = await mountSuspended(VerseImageStack, { props: { images: makeImages(7) } })

      const cards = wrapper.findAll('button')
      expect(cards.map(card => card.attributes('aria-label'))).toEqual([
        'Abrir imagem 1 de 7',
        'Abrir imagem 2 de 7',
        'Abrir imagem 3 de 7',
      ])

      await cards[2]!.trigger('click')

      expect(wrapper.emitted('open')).toEqual([[2]])
      expect(wrapper.text()).toContain('7 imagens · clique para ampliar e compartilhar')
    })

    it('does not fan out a single image', async () => {
      const wrapper = await mountSuspended(VerseImageStack, { props: { images: makeImages(1) } })

      expect(wrapper.find('.verse-image-fan').classes()).not.toContain('is-fanned')
      expect(wrapper.findAll('button')).toHaveLength(1)
      expect(wrapper.text()).toContain('1 imagem · clique para ampliar e compartilhar')
    })
  })

  describe('without hover or below lg', () => {
    it('is a single button with the image count, opening on the first image', async () => {
      device.canFan = false
      const wrapper = await mountSuspended(VerseImageStack, { props: { images: makeImages(7) } })

      const pile = wrapper.find('button')
      expect(wrapper.findAll('button')).toHaveLength(1)
      expect(pile.attributes('aria-label')).toBe('Abrir as 7 imagens do versículo')
      expect(pile.text()).toContain('7 imagens')

      await pile.trigger('click')

      expect(wrapper.emitted('open')).toEqual([[0]])
    })

    it('has no count badge for a single image', async () => {
      device.canFan = false
      const wrapper = await mountSuspended(VerseImageStack, { props: { images: makeImages(1) } })

      expect(wrapper.find('button').attributes('aria-label')).toBe('Abrir a imagem do versículo')
      expect(wrapper.find('button').text()).not.toContain('imagem')
    })
  })
})
