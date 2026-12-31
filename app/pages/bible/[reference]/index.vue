<script setup lang="ts">
import { useChapterService } from '~/composables/services/useChapterService'
import { useBookService } from '~/composables/services/useBookService'
import { useBibleReference } from '~/composables/bible/useBibleReference'
import { useChapterViewTracking } from '~/composables/bible/useChapterViewTracking'
import { useDocumentFullscreenSync, useFullscreen } from '~/composables/bible/useBibleFullscreen'
import { provideVerseSelectorContext } from '~/composables/bible/useVerseSelectorContext'
import { isBibleRoutePath } from '~/utils/bible/chapterUrl'

const route = useRoute()
const router = useRouter()
const versionStore = useVersionStore()
const lastChapterStore = useLastChapterStore()
const { isFullscreen, disable: disableFullscreen } = useFullscreen()

const verseSelectorRef = useModalRef('verseSelectorRef')

provideVerseSelectorContext({
  openVerseSelector: () => verseSelectorRef.value?.open(),
})

useDocumentFullscreenSync()

// Leaving the reader leaves browser fullscreen; changing chapters keeps it.
onBeforeRouteLeave((to) => {
  if (isFullscreen.value && !isBibleRoutePath(to.path)) disableFullscreen()
})

const isLoading = ref(true)

const reference = route.params.reference?.toString() ?? ''
const { book, chapter, version } = useBibleReference(reference)

const chapterService = useChapterService()
const bookService = useBookService()

const { data: books, execute: executeBookIndex } = bookService.useIndex(version.id, false)

// Load books if the version is different from the current version
if (version.id !== versionStore.currentVersion?.id) {
  await executeBookIndex()

  if(!books.value) {
    throw createAppError('Os livros não foram encontrados')
  }

  versionStore.setCurrentVersionWithBooks(version, books.value)
}

// Load chapter data
const { data: chapterData } = await chapterService.useShow(book, chapter, version.id)

if (chapterData.value) {
  lastChapterStore.setLastChapter(book, chapter, version.abbreviation)
}

useChapterViewTracking(() => chapterData.value?.tracking)

isLoading.value = false

// SEO - Dynamic meta tags based on chapter data
const bookName = computed(() => chapterData.value?.book.name ?? '')
const chapterNumber = computed(() => chapterData.value?.number ?? chapter)

const pageTitle = computed(() =>
  chapterData.value
    ? `${bookName.value} ${chapterNumber.value} | ${versionStore.currentVersion?.name ?? ''}`
    : `Capítulo não encontrado | ${versionStore.currentVersion?.name ?? ''}`
)
const pageDescription = computed(() =>
  chapterData.value
    ? `Leia ${bookName.value} capítulo ${chapterNumber.value} na versão ${version.name}. Compare com outras versões e siga para o próximo capítulo, de graça, no Bibleasy.`
    : `O capítulo solicitado não está disponível nesta versão. Selecione outra versão da Bíblia.`
)

watch(() => router.currentRoute.value.params?.reference, () => {
  isLoading.value = true
})

useSeoMeta({
  title: pageTitle,
  description: pageDescription,
  ogTitle: pageTitle,
  ogDescription: pageDescription,
  ogType: 'article',
  twitterTitle: pageTitle,
  twitterDescription: pageDescription,
})

useSchemaOrg([
  defineWebPage({
    '@type': 'WebPage',
    name: pageTitle,
    description: pageDescription,
  }),
  defineArticle({
    '@type': 'Article',
    headline: pageTitle,
    description: pageDescription,
    articleSection: ['Bíblia'],
    inLanguage: 'pt-BR',
  }),
])
</script>

<template>
  <main
    class="flex-1 flex justify-between"
    :class="{
      // Covers the bottom menu bar, so nothing inside reserves room for it.
      'fixed inset-0 z-50 bg-ground max-lg:ps-[env(safe-area-inset-left)] max-lg:pe-[env(safe-area-inset-right)] lg:gap-3 lg:p-3 [--bottom-nav-space:env(safe-area-inset-bottom)]': isFullscreen,
    }"
  >
    <BibleVerseSelectorResponsivePanel ref="verseSelectorRef" :current-book="book" />

    <BibleChapter
      v-if="chapterData"
      :chapter="chapterData"
      :is-loading="isLoading"
    />

    <BibleChapterNotFound
      v-else
      :book="book"
      :chapter="chapter"
      :version-name="version.name"
    />
  </main>
</template>