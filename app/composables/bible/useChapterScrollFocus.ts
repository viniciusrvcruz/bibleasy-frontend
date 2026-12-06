import type { MaybeRefOrGetter, WatchSource } from 'vue'

/**
 * The chapter scrolls inside its own container, not the page, so ↑/↓, PageUp/PageDown,
 * Space, Home and End only scroll it while focus is inside. Moves focus there on mount
 * and on every chapter change, unless the user is typing, in a modal, or already inside.
 */
export const useChapterScrollFocus = (
  containerRef: MaybeRefOrGetter<HTMLElement | null>,
  chapterSource: WatchSource<unknown>,
) => {
  const focusContainer = () => {
    const container = toValue(containerRef)

    if (!container) return
    if (container.contains(document.activeElement)) return
    if (isInputFocused() || isModalOpen()) return

    container.focus({ preventScroll: true })
  }

  onMounted(focusContainer)
  watch(chapterSource, focusContainer, { flush: 'post' })
}
