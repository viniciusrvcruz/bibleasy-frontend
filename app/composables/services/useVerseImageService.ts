import type { Version } from '~/types/version/Version.type'
import type { VerseImage } from '~/types/verseImage/VerseImage.type'
import { VerseImageListSchema } from '~/types/verseImage/VerseImage.schema'

export type VerseImageLanguage = Version['language']

export function useVerseImageService() {
  const api = useApi()

  const index = async (
    passage: string,
    language: VerseImageLanguage,
    signal?: AbortSignal
  ): Promise<VerseImage[]> => {
    const response = await api.get<unknown>('verse-images', { passage, language }, { signal })

    return VerseImageListSchema.parse(response)
  }

  return {
    index,
  }
}
