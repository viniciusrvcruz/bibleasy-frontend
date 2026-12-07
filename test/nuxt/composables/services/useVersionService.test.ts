import { afterEach, describe, expect, it } from 'vitest'
import { registerEndpoint } from '@nuxt/test-utils/runtime'
import { useVersionService } from '~/composables/services/useVersionService'
import type { Version } from '~/types/version/Version.type'

const versions: Version[] = [
  { id: 1, abbreviation: 'ARA', name: 'Almeida Revista e Atualizada', language: 'pt_br', copyright: '' },
  { id: 2, abbreviation: 'KJV', name: 'King James Version', language: 'en', copyright: '' },
]

describe('useVersionService', () => {
  afterEach(() => {
    clearNuxtData()
  })

  it('useIndex fetches every version from the API', async () => {
    registerEndpoint(`${useRuntimeConfig().public.apiBaseUrl}/api/versions`, () => versions)

    const { data, status } = await useVersionService().useIndex()

    expect(status.value).toBe('success')
    expect(data.value).toEqual(versions)
  })
})
