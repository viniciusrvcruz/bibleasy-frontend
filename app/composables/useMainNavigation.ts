import { isBibleRoutePath } from '~/utils/bible/chapterUrl'

/** Shared by the top header and the bottom bar, so both agree on the current section. */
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
