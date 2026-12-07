import { afterEach, describe, expect, it, vi } from 'vitest'
import { registerEndpoint } from '@nuxt/test-utils/runtime'
import { nextTick } from 'vue'
import { useBookService } from '~/composables/services/useBookService'
import type { BookWithChapters } from '~/types/book/Book.type'

const books: BookWithChapters[] = [
  {
    id: 1,
    name: 'Gênesis',
    abbreviation: 'gen',
    order: 1,
    chapters: [{ id: 1, number: 1, verses_count: 31 }],
  },
]

function apiUrl(path: string) {
  return `${useRuntimeConfig().public.apiBaseUrl}/api/${path}`
}

describe('useBookService', () => {
  afterEach(() => {
    clearNuxtData()
  })

  describe('index', () => {
    it('GETs the books of the given version', async () => {
      const handler = vi.fn((event: { method: string }) => {
        expect(event.method).toBe('GET')
        return books
      })
      registerEndpoint(apiUrl('versions/10/books'), handler)

      await expect(useBookService().index(10)).resolves.toEqual(books)
      expect(handler).toHaveBeenCalledOnce()
    })
  })

  describe('useIndex', () => {
    it('fetches the books of the given version immediately', async () => {
      registerEndpoint(apiUrl('versions/11/books'), () => books)

      const { data, status } = await useBookService().useIndex(11)

      expect(status.value).toBe('success')
      expect(data.value).toEqual(books)
    })

    it('waits for execute() when immediate is false', async () => {
      const handler = vi.fn(() => books)
      registerEndpoint(apiUrl('versions/12/books'), handler)

      const { data, status, execute } = useBookService().useIndex(12, false)
      await nextTick()

      expect(handler).not.toHaveBeenCalled()
      expect(status.value).toBe('idle')

      await execute()

      expect(handler).toHaveBeenCalledOnce()
      expect(data.value).toEqual(books)
    })
  })
})
