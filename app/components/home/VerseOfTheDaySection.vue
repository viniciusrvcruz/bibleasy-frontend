<script setup lang="ts">
import type { Version } from '~/types/version/Version.type'
import type { Chapter } from '~/types/chapter/Chapter.type'
import { chapterResourcePath } from '~/composables/services/useChapterService'
import { useVerseOfTheDay } from '~/composables/bible/useVerseOfTheDay'
import { stripVersePlaceholders } from '~/utils/bible/versePlaceholders'
import { useBookService } from '~/composables/services/useBookService'

const api = useApi()
const versionStore = useVersionStore()
const bookService = useBookService()
const { getChapterUrl, lastChapterUrl } = useNavigateToBible()
const { getTodayVerse, parsePassageId } = useVerseOfTheDay()

const todayVerse = getTodayVerse()
const parsedPassage = parsePassageId(todayVerse.passage_id)

const versionModalRef = useTemplateRef<{ open: () => void }>('versionModalRef')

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
    <!-- A page of the reader, larger than every other card on the home, with the honey kept for it -->
    <div class="relative overflow-hidden rounded-sheet bg-base-100 px-6 py-8 sm:px-10 sm:py-12 lg:px-16 lg:py-16">
      <span
        class="pointer-events-none absolute -top-10 right-2 select-none font-serif text-[12rem] leading-none text-primary/15 sm:-top-14 sm:right-8 sm:text-[18rem]"
        aria-hidden="true"
      >“</span>

      <div class="relative">
        <!-- Neutral label: the honey stays with the page's main action (Ir para a Bíblia) -->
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
        <div v-else-if="chapter">
          <blockquote class="mt-7 max-w-3xl font-serif text-2xl leading-snug text-base-content sm:mt-9 sm:text-3xl sm:leading-snug lg:text-[2.125rem] lg:leading-[1.35]">
            {{ verseText }}
          </blockquote>

          <div class="mt-8 flex flex-col gap-6 sm:mt-10 md:flex-row md:items-center md:justify-between">
            <!-- Same honey bar that sits under the chapter number in the reader -->
            <p class="flex items-center gap-3 font-display text-lg font-bold">
              <span class="h-1.5 w-8 shrink-0 rounded-full bg-primary" aria-hidden="true" />
              {{ verseReference }}
              <span class="text-base-content/50">{{ versionStore.currentVersion?.abbreviation }}</span>
            </p>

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
      </div>
    </div>

    <BibleChapterVersionModal
      ref="versionModalRef"
      @select="handleVersionSelect"
    />
  </section>
</template>
