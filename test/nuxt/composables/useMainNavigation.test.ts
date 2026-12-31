import { afterEach, describe, expect, it } from 'vitest'
import { useMainNavigation } from '~/composables/useMainNavigation'

async function visit(path: string) {
  await useRouter().push(path)
  return useMainNavigation()
}

describe('useMainNavigation', () => {
  afterEach(async () => {
    await useRouter().push('/')
  })

  it('marks Início only on the home page', async () => {
    const nav = await visit('/')

    expect(nav.isHomeActive.value).toBe(true)
    expect(nav.isBibleActive.value).toBe(false)
    expect(nav.isHelpActive.value).toBe(false)
  })

  it('marks Bíblia on any Bible route', async () => {
    const nav = await visit('/bible/jhn.1')

    expect(nav.isBibleActive.value).toBe(true)
    expect(nav.isHomeActive.value).toBe(false)
    expect(nav.isHelpActive.value).toBe(false)
  })

  it.each(['/help', '/help/contribute'])('marks Ajuda on %s', async (path) => {
    const nav = await visit(path)

    expect(nav.isHelpActive.value).toBe(true)
    expect(nav.isHomeActive.value).toBe(false)
    expect(nav.isBibleActive.value).toBe(false)
  })

  it('does not mark Ajuda on a path that only starts with the same letters', async () => {
    const nav = await visit('/helpful')

    expect(nav.isHelpActive.value).toBe(false)
  })
})
