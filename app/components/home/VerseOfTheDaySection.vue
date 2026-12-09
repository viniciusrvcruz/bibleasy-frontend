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
  <section class="mx-auto mt-20 w-full max-w-6xl px-4">
    <div class="flex flex-col gap-6 border-t-2 border-base-100 pt-10 lg:flex-row lg:gap-10">
      <div class="lg:w-64 lg:shrink-0">
        <h2 class="text-3xl font-bold">
          Versículo do dia
        </h2>
        <p
          v-if="chapter && !error"
          class="mt-2 text-[0.9375rem] font-bold text-primary"
        >
          {{ verseReference }} · {{ versionStore.currentVersion?.abbreviation }}
        </p>
      </div>

      <div class="min-w-0 flex-1">
        <!-- Skeleton -->
        <div
          v-if="status === 'pending' || status === 'idle'"
          class="space-y-4"
        >
          <Skeleton height="1.75rem" width="100%" class="bg-base-content/10!" />
          <Skeleton height="1.75rem" width="83.3333%" class="bg-base-content/10!" />
          <Skeleton height="1.75rem" width="65.5557%" class="bg-base-content/10!" />
        </div>

        <!-- Error State -->
        <div
          v-else-if="error || !chapter"
          class="flex flex-col items-start gap-4 rounded-sheet bg-base-100 p-6"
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
          <blockquote class="max-w-3xl font-serif text-2xl leading-normal text-base-content md:text-3xl md:leading-normal">
            {{ verseText }}
          </blockquote>

          <div class="mt-7 flex flex-wrap gap-3">
            <NuxtLink
              :to="chapterLink"
              class="btn gap-2 border-0 bg-base-100 hover:bg-base-200"
            >
              <Icon icon="book" :size="18" />
              Ler capítulo completo
            </NuxtLink>
            <button
              type="button"
              class="btn btn-ghost gap-2 border-2 border-base-100 hover:bg-base-100"
              @click="versionModalRef?.open()"
            >
              <Icon icon="swap_horiz" :size="18" />
              Trocar versão
            </button>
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
