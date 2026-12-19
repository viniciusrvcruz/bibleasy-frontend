import type { ChapterTracking } from '~/types/chapter/Chapter.type'
import { trackChapterView } from '~/utils/bible/chapterViewTracking'

export function useChapterViewTracking(
  tracking: MaybeRefOrGetter<ChapterTracking | null | undefined>,
) {
  onMounted(() => {
    watch(
      () => toValue(tracking)?.token,
      () => trackChapterView(toValue(tracking)),
      { immediate: true },
    )
  })
}
