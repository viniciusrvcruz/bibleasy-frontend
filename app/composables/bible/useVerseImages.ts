import type { MaybeRefOrGetter } from 'vue'
import type { VerseImage } from '~/types/verseImage/VerseImage.type'
import { useVerseImageService, type VerseImageLanguage } from '~/composables/services/useVerseImageService'

export const VERSE_IMAGES_DEBOUNCE_MS = 300

export type VerseImagesStatus = 'idle' | 'pending' | 'success'

// Client-only: the provider's responses are private and must never reach the SSR payload.
export function useVerseImages(
  passage: MaybeRefOrGetter<string | null>,
  language: MaybeRefOrGetter<VerseImageLanguage | null | undefined>
) {
  const { index } = useVerseImageService()

  const images = shallowRef<VerseImage[]>([])
  const status = ref<VerseImagesStatus>('idle')
  const hasImages = computed(() => images.value.length > 0)

  let timer: ReturnType<typeof setTimeout> | undefined
  let controller: AbortController | undefined
  let stopWatching: (() => void) | undefined

  const cancel = () => {
    clearTimeout(timer)
    timer = undefined
    controller?.abort()
    controller = undefined
  }

  const load = async (currentPassage: string, currentLanguage: VerseImageLanguage) => {
    const request = new AbortController()
    controller = request

    let result: VerseImage[] = []

    try {
      result = await index(currentPassage, currentLanguage, request.signal)
    } catch {
      // A failure shows the same as "no images": the provider may go away without notice.
    }

    if (controller !== request) return

    controller = undefined
    images.value = result
    status.value = 'success'
  }

  const schedule = () => {
    cancel()

    const currentPassage = toValue(passage)
    const currentLanguage = toValue(language)

    if (!currentPassage || !currentLanguage) {
      images.value = []
      status.value = 'idle'
      return
    }

    // The current images stay until the next ones arrive, so the layout doesn't jump on every change.

    status.value = 'pending'
    timer = setTimeout(() => {
      timer = undefined
      load(currentPassage, currentLanguage)
    }, VERSE_IMAGES_DEBOUNCE_MS)
  }

  onMounted(() => {
    stopWatching = watch(
      [() => toValue(passage), () => toValue(language)],
      schedule,
      { immediate: true }
    )
  })

  onBeforeUnmount(() => {
    stopWatching?.()
    cancel()
  })

  return {
    images,
    status,
    hasImages,
  }
}
