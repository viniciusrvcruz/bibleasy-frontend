export interface VerseSelectorContext {
  openVerseSelector: () => void
}

const VERSE_SELECTOR_CONTEXT_KEY = Symbol('verseSelectorContext') as InjectionKey<VerseSelectorContext>

export function provideVerseSelectorContext(context: VerseSelectorContext) {
  provide(VERSE_SELECTOR_CONTEXT_KEY, context)
}

export function useVerseSelectorContext(): VerseSelectorContext {
  const context = inject(VERSE_SELECTOR_CONTEXT_KEY)

  if (!context) {
    throw new Error('useVerseSelectorContext must be used within a provider')
  }

  return context
}
