<script setup lang="ts">
import type { Version } from '~/types/version/Version.type'
import type { Chapter } from '~/types/chapter/Chapter.type'
import { chapterResourcePath } from '~/composables/services/useChapterService'
import { useVerseOfTheDay } from '~/composables/bible/useVerseOfTheDay'
import { stripVersePlaceholders } from '~/utils/bible/versePlaceholders'
import { useBookService } from '~/composables/services/useBookService'
import { useVerseImages } from '~/composables/bible/useVerseImages'
import VerseImageModal from '~/components/bible/verse_images/VerseImageModal.vue'
import VerseImageStack from '~/components/bible/verse_images/VerseImageStack.vue'

const api = useApi()
const versionStore = useVersionStore()
const bookService = useBookService()
const { getChapterUrl, lastChapterUrl } = useNavigateToBible()
const { getTodayVerse, parsePassageId } = useVerseOfTheDay()

const todayVerse = getTodayVerse()
const parsedPassage = parsePassageId(todayVerse.passage_id)

const versionModalRef = useTemplateRef<{ open: () => void }>('versionModalRef')
const imageModalRef = useTemplateRef('imageModalRef')

const MOBILE_THUMBNAILS = 3

const { images, status: imagesStatus, hasImages } = useVerseImages(
  todayVerse.passage_id,
  () => versionStore.currentVersion?.language
)

// Almost every verse of the day has art, so its place is held while it loads, from the SSR HTML on.
const imagesLoading = computed(() =>
  imagesStatus.value !== 'success' && Boolean(versionStore.currentVersion?.language)
)
const showImages = computed(() => hasImages.value || imagesLoading.value)
const selectedImageIndex = ref(0)

const { data: chapter, status, error } = useAsyncData<Chapter>(
  'verse-of-the-day',
  () => {
    return api.get<Chapter>(
      chapterResourcePath(
        parsedPassage.book,
        parsedPassage.chapter,
        versionStore.currentVersion!.id
      )
    )
  },
  {
    watch: [() => versionStore.currentVersion?.id],
    server: false,
  }
)

const verseText = computed(() => {
  if (!chapter.value) return ''

  const verses = chapter.value.verses.filter(
    (verse) => verse.number >= parsedPassage.startVerse && verse.number <= parsedPassage.endVerse
  )

  return stripVersePlaceholders(verses.map((verse) => verse.text).join(' '))
})

const verseReference = computed(() => {
  if (!chapter.value) return ''

  const book = chapter.value.book.name
  const chapterNum = chapter.value.number
  const verseRange = parsedPassage.startVerse === parsedPassage.endVerse
    ? parsedPassage.startVerse
    : `${parsedPassage.startVerse}-${parsedPassage.endVerse}`

  return `${book} ${chapterNum}:${verseRange}`
})

const imageReference = computed(() =>
  [verseReference.value, versionStore.currentVersion?.abbreviation].filter(Boolean).join(' · ')
)

const mobileThumbnails = computed(() => images.value.slice(0, MOBILE_THUMBNAILS))
const hiddenImagesCount = computed(() => images.value.length - mobileThumbnails.value.length)

const openImage = (index: number) => {
  selectedImageIndex.value = index
  nextTick(() => imageModalRef.value?.open())
}

const handleVersionSelect = (version: Version) => {
  bookService.index(version.id).then((books) => {
    versionStore.setCurrentVersionWithBooks(version, books)
  })
}

const chapterLink = computed(() => {
  if (!chapter.value) return lastChapterUrl.value

  return getChapterUrl(
    chapter.value.book.abbreviation,
    chapter.value.number,
    undefined,
    parsedPassage.startVerse,
  )
})
</script>

<template>
  <section class="mx-auto mt-12 w-full max-w-6xl px-4 sm:mt-20">
    <div class="relative overflow-hidden rounded-sheet bg-base-100 px-6 py-8 sm:px-10 sm:py-12 md:flex md:min-h-130 md:flex-col md:justify-center lg:min-h-140 lg:px-16 lg:py-16">
      <span
        class="pointer-events-none absolute -top-10 right-2 select-none font-serif text-[12rem] leading-none text-primary/15 sm:-top-14 sm:right-8 sm:text-[18rem]"
        aria-hidden="true"
      >“</span>

      <div class="relative">
        <h2 class="inline-flex items-center gap-2 rounded-chip bg-base-200 px-3 py-1.5 font-sans text-sm font-extrabold tracking-normal text-base-content/80">
          <Icon icon="sparkles" :size="16" class="text-primary" />
          Versículo do dia
        </h2>

        <!-- Skeleton -->
        <div
          v-if="status === 'pending' || status === 'idle'"
          class="mt-8 max-w-4xl space-y-4"
        >
          <Skeleton height="2rem" width="100%" class="bg-base-content/10!" />
          <Skeleton height="2rem" width="83.3333%" class="bg-base-content/10!" />
          <Skeleton height="2rem" width="65.5557%" class="bg-base-content/10!" />
        </div>

        <!-- Error State -->
        <div
          v-else-if="error || !chapter"
          class="mt-8 flex flex-col items-start gap-4"
        >
          <div class="flex items-start gap-3">
            <Icon icon="info" :size="22" class="mt-0.5 shrink-0 text-base-content/50" />
            <div>
              <p class="text-base-content/80">
                O versículo do dia pode não estar disponível na versão atual.
              </p>
              <p class="mt-1 text-sm text-base-content/60">
                Tente selecionar outra versão da Bíblia.
              </p>
            </div>
          </div>
          <button
            type="button"
            class="btn gap-2 border-0 bg-base-200 hover:bg-base-300"
            @click="versionModalRef?.open()"
          >
            <Icon icon="swap_horiz" :size="18" />
            Trocar versão
          </button>
        </div>

        <!-- Content -->
        <div
          v-else-if="chapter"
          :class="{ 'md:grid md:grid-cols-[minmax(0,1fr)_13.125rem] md:items-center md:gap-10 lg:grid-cols-[minmax(0,1fr)_25rem] lg:gap-12': showImages }"
        >
          <div class="min-w-0">
            <blockquote class="mt-7 max-w-3xl font-serif text-2xl leading-snug text-base-content sm:mt-9 sm:text-3xl sm:leading-snug lg:text-[2.125rem] lg:leading-[1.35]">
              {{ verseText }}
            </blockquote>

            <div
              class="mt-8 flex flex-col gap-6 sm:mt-10"
              :class="{ 'md:flex-row md:items-center md:justify-between': !showImages }"
            >
              <p class="flex items-center gap-3 font-display text-lg font-bold">
                <span class="h-1.5 w-8 shrink-0 rounded-full bg-primary" aria-hidden="true" />
                {{ verseReference }}
                <span class="text-base-content/50">{{ versionStore.currentVersion?.abbreviation }}</span>
              </p>

              <div
                v-if="imagesLoading"
                class="md:hidden"
                data-testid="verse-image-thumbnails-skeleton"
              >
                <div class="skeleton mb-2.5 h-5 w-44 rounded-chip" />
                <div class="grid grid-cols-3 gap-2.5">
                  <div
                    v-for="index in MOBILE_THUMBNAILS"
                    :key="index"
                    class="skeleton aspect-square rounded-control"
                  />
                </div>
              </div>

              <div v-else-if="hasImages" class="md:hidden">
                <p class="mb-2.5 flex items-center gap-2 text-[0.8125rem] font-semibold text-base-content/60">
                  <Icon icon="image" :size="16" />
                  {{ images.length === 1 ? '1 imagem' : `${images.length} imagens` }} · toque para ampliar
                </p>
                <div class="grid grid-cols-3 gap-2.5">
                  <button
                    v-for="(image, index) in mobileThumbnails"
                    :key="image.id"
                    type="button"
                    class="relative aspect-square cursor-pointer overflow-hidden rounded-control bg-base-200 transition-transform duration-150 active:scale-[0.97] motion-reduce:transition-none"
                    :aria-label="index === MOBILE_THUMBNAILS - 1 && hiddenImagesCount > 0
                      ? `Ver todas as ${images.length} imagens`
                      : `Abrir imagem ${index + 1} de ${images.length}`"
                    @click="openImage(index)"
                  >
                    <img :src="image.urls.thumb" alt="" class="size-full object-contain">
                    <span
                      v-if="index === MOBILE_THUMBNAILS - 1 && hiddenImagesCount > 0"
                      class="absolute inset-0 grid place-items-center bg-base-100/70 font-display text-2xl font-bold text-base-content"
                      aria-hidden="true"
                    >+{{ hiddenImagesCount }}</span>
                  </button>
                </div>
              </div>

              <div class="flex flex-wrap gap-2">
                <NuxtLink
                  :to="chapterLink"
                  class="btn gap-2 border-0 bg-base-200 hover:bg-base-300"
                >
                  <Icon icon="book" :size="18" />
                  Ler capítulo completo
                </NuxtLink>
                <button
                  type="button"
                  class="btn btn-ghost gap-2 border-0 hover:bg-base-200"
                  @click="versionModalRef?.open()"
                >
                  <Icon icon="swap_horiz" :size="18" />
                  Trocar versão
                </button>
              </div>
            </div>
          </div>

          <div
            v-if="imagesLoading"
            class="hidden flex-col items-center gap-6 md:flex lg:gap-8"
            data-testid="verse-image-stack-skeleton"
          >
            <div class="skeleton size-44 rounded-group lg:size-55" />
            <div class="skeleton h-5 w-56 rounded-chip" />
          </div>

          <VerseImageStack
            v-else-if="hasImages"
            class="hidden md:flex"
            :images="images"
            @open="openImage"
          />
        </div>
      </div>
    </div>

    <BibleChapterVersionModal
      ref="versionModalRef"
      @select="handleVersionSelect"
    />

    <VerseImageModal
      v-if="hasImages"
      ref="imageModalRef"
      :images="images"
      :initial-index="selectedImageIndex"
      :reference="imageReference"
    />
  </section>
</template>
