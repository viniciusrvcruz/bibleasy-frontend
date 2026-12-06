import type { MaybeRefOrGetter } from 'vue'
import type { RouteLocationRaw } from 'vue-router'

type ChapterKeyboardNavigationOptions = {
  previousLink: MaybeRefOrGetter<RouteLocationRaw | null>
  nextLink: MaybeRefOrGetter<RouteLocationRaw | null>
}

// Returns true when a modal/dialog is open, so arrow keys should not navigate
const isModalOpen = () =>
  !!document.querySelector('dialog[open], .modal-toggle:checked')

/**
 * Keyboard shortcuts for the chapter reader:
 * ArrowLeft / ArrowRight navigate to the previous / next chapter.
 */
export const useChapterKeyboardNavigation = ({
  previousLink,
  nextLink,
}: ChapterKeyboardNavigationOptions) => {
  const router = useRouter()

  const handleKeydown = (e: KeyboardEvent) => {
    if (e.defaultPrevented || e.repeat) return
    if (e.ctrlKey || e.altKey || e.shiftKey || e.metaKey) return
    if (isInputFocused() || isModalOpen()) return

    const link = e.key === 'ArrowLeft'
      ? toValue(previousLink)
      : e.key === 'ArrowRight'
        ? toValue(nextLink)
        : null

    if (!link) return

    e.preventDefault()
    router.push(link)
  }

  onMounted(() => {
    window.addEventListener('keydown', handleKeydown)
  })

  onBeforeUnmount(() => {
    window.removeEventListener('keydown', handleKeydown)
  })
}
