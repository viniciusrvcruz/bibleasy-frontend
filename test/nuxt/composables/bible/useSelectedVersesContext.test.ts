import { afterEach, describe, expect, it, vi } from 'vitest'
import { computed, defineComponent, h, ref } from 'vue'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import {
  provideSelectedVersesContext,
  useSelectedVersesContext,
  type SelectedVersesContext,
} from '~/composables/bible/useSelectedVersesContext'

const mounted: Array<{ unmount: () => void }> = []

afterEach(() => {
  mounted.splice(0).forEach(wrapper => wrapper.unmount())
  vi.restoreAllMocks()
})

function createConsumer(onSetup: (result: { context?: SelectedVersesContext, error?: unknown }) => void) {
  return defineComponent({
    setup() {
      try {
        onSetup({ context: useSelectedVersesContext() })
      } catch (error) {
        onSetup({ error })
      }
      return () => h('div')
    },
  })
}

describe('useSelectedVersesContext', () => {
  it('throws when no ancestor provides the context', async () => {
    // Vue warns about the missing injection before the composable throws
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    let result: { context?: SelectedVersesContext, error?: unknown } = {}

    mounted.push(await mountSuspended(createConsumer(r => (result = r))))

    expect(result.context).toBeUndefined()
    expect(result.error).toBeInstanceOf(Error)
    expect((result.error as Error).message).toBe('useSelectedVersesContext must be used within a provider')
  })

  it('returns the context provided by an ancestor', async () => {
    let result: { context?: SelectedVersesContext, error?: unknown } = {}
    const provided: SelectedVersesContext = {
      selectedVerses: ref([1, 2]),
      bookAbbreviation: computed(() => 'gen' as const),
      chapterNumber: computed(() => 1),
      bookName: computed(() => 'Gênesis'),
    }
    const Consumer = createConsumer(r => (result = r))

    const Provider = defineComponent({
      setup() {
        provideSelectedVersesContext(provided)
        return () => h(Consumer)
      },
    })

    mounted.push(await mountSuspended(Provider))

    expect(result.error).toBeUndefined()
    expect(result.context).toBe(provided)
  })
})
