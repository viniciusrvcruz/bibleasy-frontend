<script setup lang="ts">
import { useVersionService } from '~/composables/services/useVersionService'
import { useBookService } from '~/composables/services/useBookService'
import { isBibleRoutePath } from '~/utils/bible/chapterUrl'

const route = useRoute()
// The reader sizes itself to the screen and leaves room for the bottom bar on its own.
const isReaderRoute = computed(() => isBibleRoutePath(route.path))
const requestURL = useRequestURL()
const canonicalUrl = `${requestURL.origin}${route.fullPath}`

useSeoMeta({
  ogImage: 'https://bibleasy.com/logo.png',
  ogImageAlt: 'Bibleasy - Bíblia Online Fácil e Gratuita',
  ogImageWidth: 215,
  ogImageHeight: 215,
  ogUrl: canonicalUrl,
  twitterCard: 'summary_large_image',
  twitterImage: 'https://bibleasy.com/logo.png',
})

useHead({
  link: [{ rel: 'canonical', href: canonicalUrl }],
})

const versionStore = useVersionStore()
const versionService = useVersionService()
const bookService = useBookService()

const { data: versions } = await versionService.useIndex()

if (!versions.value?.length) {
  throw createAppError('As versões não foram encontradas')
}

versionStore.setVersions(versions.value)

// Load books for current version
const { data: books } = await bookService.useIndex(versionStore.currentVersion!.id)

if (!books.value?.length) {
  throw createAppError('Os livros não foram encontrados')
}

versionStore.setCurrentVersionBooks(books.value)

const searchModalRef = useTemplateRef('searchModalRef')
const supportModalRef = useTemplateRef('supportModalRef')

const supportModal = useSupportModal()

const handleKeydown = (e: KeyboardEvent) => {
  if (isInputFocused()) return

  if (e.ctrlKey || e.altKey || e.shiftKey || e.metaKey) return

  const char = e.key
  if (char.length === 1 && /[a-zA-Z1-3]/.test(char)) {
    e.preventDefault()
    searchModalRef.value?.open(char)
  }
}

onMounted(() => {
  if (!import.meta.client) return

  supportModal.registerRef(supportModalRef)

  window.addEventListener('keydown', handleKeydown)
})

onBeforeUnmount(() => {
  if (!import.meta.client) return

  window.removeEventListener('keydown', handleKeydown)
})
</script>

<template>
  <div class="min-h-screen flex flex-col justify-between">
    <LayoutHeader />

    <slot />

    <!-- Below lg: keeps the end of every page clear of the bottom menu bar -->
    <div v-if="!isReaderRoute" class="h-(--bottom-nav-space) shrink-0 lg:hidden" aria-hidden="true" />

    <LayoutBottomNav />

    <BibleSearchModal ref="searchModalRef" />
    <HelpSupportModal ref="supportModalRef" />
  </div>
</template>