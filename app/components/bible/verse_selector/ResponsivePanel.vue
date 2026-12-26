<script setup lang="ts">
import type { VerseSelection } from '~/types/verse/Verse.type'
import type { BookAbbreviationType } from '~/utils/bible/book'
import { useFullscreen } from '~/composables/bible/useBibleFullscreen'
import { useCloseWatcher } from '~/composables/useCloseWatcher'

defineProps<{
  currentBook?: BookAbbreviationType | null
}>()

const { goToChapter } = useNavigateToBible()
const { isFullscreen } = useFullscreen()

const isOpen = ref(false)
const lgBreakpoint = ref<MediaQueryList | null>(null)
const verseSelectorRef = ref<{ scrollToCurrentBook: () => void } | null>(null)

useCloseWatcher({
  enabled: () => isOpen.value,
  onClose: () => { isOpen.value = false },
})

watch(isOpen, (value) => {
  if (!value) return

  nextTick(() => {
    verseSelectorRef.value?.scrollToCurrentBook()
  })
})

onMounted(() => {
  lgBreakpoint.value = window.matchMedia('(min-width: 1024px)')
  lgBreakpoint.value?.addEventListener('change', handleBreakpointChange)
})

const handleBreakpointChange = (e: MediaQueryListEvent) => {
  if (e.matches) isOpen.value = false

  verseSelectorRef.value?.scrollToCurrentBook()
}

onBeforeUnmount(() => {
  lgBreakpoint.value?.removeEventListener('change', handleBreakpointChange)
})

const handleSelectVerse = (verse: VerseSelection) => {
  isOpen.value = false

  goToChapter(verse.book, verse.chapter, verse.verse)
}
</script>

<template>
  <input v-model="isOpen" type="checkbox" id="select_verse_modal" class="modal-toggle" />

  <div
    class="lg:w-3/12 xl:w-1/5"
    :class="{
      'modal': isOpen,
      'lg:sticky lg:top-header lg:h-screen-header lg:ps-3 lg:pb-3 hide-on-scroll-reader-column': !isFullscreen
    }"
    role="dialog"
    :aria-labelledby="isOpen ? 'verse-selector-title' : undefined"
    :aria-modal="isOpen"
  >
    <div
      class="hidden p-0 h-full sm:h-4/5 overflow-hidden bg-base-100 lg:block lg:w-full lg:h-full lg:rounded-sheet"
      :class="{'block! modal-box w-full max-w-full rounded-none pb-[calc(2.5rem+env(safe-area-inset-bottom))] sm:w-2/3 sm:rounded-sheet': isOpen}"
    >
      <div class="flex justify-between items-end ps-8 pt-2 pb-0 pe-2 lg:hidden">
        <span id="verse-selector-title" class="text-xl font-bold">
          Seleção de versículo
        </span>
        <label
          for="select_verse_modal"
          class="btn btn-square border-0 bg-base-200 hover:bg-base-300"
          aria-label="Fechar seleção de versículo"
        >
          <Icon icon="close" :size="25" />
          <span class="sr-only">Fechar</span>
        </label>
      </div>

      <BibleVerseSelector
        ref="verseSelectorRef"
        class="bg-base-100 rounded-sheet"
        select-verse
        :current-book="currentBook"
        @select-verse="handleSelectVerse"
      />
    </div>

    <label class="modal-backdrop" for="select_verse_modal" />
  </div>
</template>

