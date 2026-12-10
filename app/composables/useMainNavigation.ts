import { isBibleRoutePath } from '~/utils/bible/chapterUrl'

/**
 * Active state of the main navigation, shared by the top header (lg+) and the
 * bottom menu bar (below lg) so both always agree on the current section.
 */
export const useMainNavigation = () => {
  const route = useRoute()
  const { lastChapterUrl } = useNavigateToBible()

  const isHomeActive = computed(() => route.path === '/')
  const isBibleActive = computed(() => isBibleRoutePath(route.path))
  const isHelpActive = computed(() => route.path === '/help' || route.path.startsWith('/help/'))

  return {
    lastChapterUrl,
    isHomeActive,
    isBibleActive,
    isHelpActive,
  }
}
