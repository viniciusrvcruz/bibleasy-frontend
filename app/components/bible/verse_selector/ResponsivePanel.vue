<script setup lang="ts">
import { useMediaQuery } from '@vueuse/core'
import type { VerseSelection } from '~/types/verse/Verse.type'
import type { BookAbbreviationType } from '~/utils/bible/book'
import { useFullscreen } from '~/composables/bible/useBibleFullscreen'

defineProps<{
  currentBook?: BookAbbreviationType | null
}>()

const { goToChapter } = useNavigateToBible()
const { isFullscreen } = useFullscreen()

const dialogRef = useTemplateRef<HTMLDialogElement>('dialogRef')
const columnSelectorRef = useTemplateRef('columnSelectorRef')
const modalSelectorRef = useTemplateRef('modalSelectorRef')
// rem, like Tailwind's lg: px would drift from lg:hidden when the browser font size isn't 16px.
const isLargeScreen = useMediaQuery('(min-width: 64rem)')
const hasOpened = ref(false)
const titleId = useId()

const open = () => {
  hasOpened.value = true
  dialogRef.value?.showModal()
  nextTick(() => modalSelectorRef.value?.scrollToCurrentBook())
}

const close = () => {
  dialogRef.value?.close()
}

watch(isLargeScreen, (large) => {
  if (!large) return

  // The dialog is hidden on lg+, but while open it would still block the page.
  close()
  columnSelectorRef.value?.scrollToCurrentBook()
})

const handleSelectVerse = (verse: VerseSelection) => {
  close()

  goToChapter(verse.book, verse.chapter, verse.verse)
}

defineExpose({
  open,
  close,
} satisfies SharedModalExposed)
</script>

<template>
  <div
    class="hidden lg:block lg:w-3/12 xl:w-1/5"
    :class="{
      'lg:sticky lg:top-header lg:h-screen-header lg:ps-3 lg:pb-3 hide-on-scroll-reader-column': !isFullscreen
    }"
  >
    <div class="h-full w-full overflow-hidden rounded-sheet bg-base-100">
      <BibleVerseSelector
        ref="columnSelectorRef"
        class="bg-base-100 rounded-sheet"
        select-verse
        :current-book="currentBook"
        @select-verse="handleSelectVerse"
      />
    </div>
  </div>

  <dialog
    ref="dialogRef"
    class="modal lg:hidden"
    :aria-labelledby="titleId"
  >
    <div class="modal-box h-full w-full max-w-full overflow-hidden rounded-none p-0 pb-[calc(2.5rem+env(safe-area-inset-bottom))] sm:h-4/5 sm:w-2/3 sm:rounded-sheet">
      <div class="flex justify-between items-end ps-8 pt-2 pb-0 pe-2">
        <h3 :id="titleId" class="text-xl font-bold">
          Seleção de versículo
        </h3>
        <button
          type="button"
          class="btn btn-square border-0 bg-base-200 hover:bg-base-300"
          aria-label="Fechar seleção de versículo"
          @click="close"
        >
          <Icon icon="close" :size="25" />
        </button>
      </div>

      <BibleVerseSelector
        v-if="hasOpened"
        ref="modalSelectorRef"
        class="bg-base-100 rounded-sheet"
        select-verse
        :current-book="currentBook"
        @select-verse="handleSelectVerse"
      />
    </div>

    <form method="dialog" class="modal-backdrop">
      <button aria-label="Fechar">close</button>
    </form>
  </dialog>
</template>
