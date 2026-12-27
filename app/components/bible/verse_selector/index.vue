<script setup lang="ts">
import type { BookAbbreviationType } from '~/utils/bible/book'
import type { ChapterSelection } from '~/types/chapter/Chapter.type'
import type { VerseSelection } from '~/types/verse/Verse.type'
import { matchesBookSearchIncludes } from '~/utils/bible/bookSearch'

const versionStore = useVersionStore()

interface Props {
  selectVerse?: boolean
  currentBook?: BookAbbreviationType | null
}

const props = withDefaults(defineProps<Props>(), {
  selectVerse: false,
})

const emit = defineEmits<{
  selectChapter: [selection: ChapterSelection]
  selectVerse: [selection: VerseSelection]
}>()

const search = ref('')
const selectedBook = ref<BookAbbreviationType | null>(null)
const selectedChapter = ref<number | null>(null)
const selectionContainerRef = ref<HTMLElement | null>(null)

const selectedBookData = computed(() => {
  if (!selectedBook.value) return null

  return versionStore.getBookByAbbreviation(selectedBook.value)
})

const selectedChapterData = computed(() => {
  if (!selectedChapter.value || !selectedBookData.value) return null

  return selectedBookData.value.chapters.find(
    c => c.number === selectedChapter.value
  ) ?? null
})

const selectedChapterVerses = computed(() => {
  return selectedChapterData.value?.verses_count ?? 0
})

const filteredBooks = computed(() => {
  if (!search.value) return versionStore.currentVersionBooks

  return versionStore.currentVersionBooks
    .filter(book => matchesBookSearchIncludes(book.name, search.value))
})

const handleSearchInput = (e: Event) => {
  search.value = (e.target as HTMLInputElement).value
}

const scrollToTop = (top = 0) => {
  selectionContainerRef.value?.scrollTo({ top })
}

const selectBook = (key: BookAbbreviationType) => {
  selectedBook.value = key
  scrollToTop()
}

const selectChapter = (chapter: number) => {
  if (!selectedBook.value) return

  scrollToTop()

  if (props.selectVerse) {
    selectedChapter.value = chapter
    return
  }

  emit('selectChapter', {
    book: selectedBook.value,
    chapter,
  })

  resetSelection()
}

const selectVerseNumber = (verse: number) => {
  if (!selectedBook.value || !selectedChapter.value) return

  emit('selectVerse', {
    book: selectedBook.value,
    chapter: selectedChapter.value,
    verse,
  })

  resetSelection()

  nextTick(() => {
    scrollToCurrentBook()
  })
}

const goBack = () => {
  if (selectedChapter.value) {
    selectedChapter.value = null
    return
  }

  search.value = ''
  selectedBook.value = null
}

const resetSelection = () => {
  selectedBook.value = null
  selectedChapter.value = null
}

const scrollToCurrentBook = () => {
  if (!props.currentBook || !selectionContainerRef.value) return

  const activeButton = selectionContainerRef.value.querySelector('.btn-active') as HTMLElement
  if (!activeButton) return

  scrollToTop(activeButton.offsetTop - 200)
}

onMounted(() => {
  scrollToCurrentBook()
})

defineExpose({
  scrollToCurrentBook,
})
</script>

<template>
  <section ref="selectionContainerRef" class="p-5 pt-0 overflow-y-auto h-full">
    <!-- Book selection view -->
    <template v-if="!selectedBook">
      <div class="pt-5 bg-base-100 sticky top-0 z-10">
        <label class="input mb-2 h-12 w-full border-0 bg-base-200">
          <Icon icon="search" :size="20" class="text-base-content/60" />
          <input
            type="search"
            class="search-input text-base-content"
            placeholder="Pesquise um livro"
            @input="handleSearchInput"
          />
        </label>
      </div>
      <div class="flex flex-col gap-1 text-start">
        <button
          v-for="book in filteredBooks"
          :key="book.abbreviation"
          class="btn btn-ghost justify-start w-full text-[1.0625rem] font-medium"
          :class="{ 'btn-active': currentBook === book.abbreviation }"
          @click="selectBook(book.abbreviation)"
        >
          {{ book.name }}
        </button>
      </div>
    </template>

    <!-- Chapter selection view -->
    <template v-else-if="selectedBookData && !selectedChapter">
      <div class="pt-5 bg-base-100 sticky top-0 z-10">
        <button
          class="btn btn-ghost w-full justify-start text-lg font-bold mb-2"
          @click="goBack"
        >
          <Icon icon="chevron_left" :size="20" />
          {{ selectedBookData.name }}
        </button>
      </div>
      <div class="grid grid-cols-[repeat(auto-fill,minmax(3.5rem,1fr))] gap-1.5">
        <button
          v-for="chapter in selectedBookData.chapters"
          :key="chapter.number"
          class="btn btn-ghost border-0 bg-base-200 hover:bg-base-300"
          @click="selectChapter(chapter.number)"
        >
          {{ chapter.number }}
        </button>
      </div>
    </template>

    <!-- Verse selection view (only when selectVerse prop is true) -->
    <template v-else-if="selectedBookData && selectedChapter">
      <div class="pt-5 bg-base-100 sticky top-0 z-10">
        <button
          class="btn btn-ghost w-full justify-start text-lg font-bold mb-2"
          @click="goBack"
        >
          <Icon icon="chevron_left" :size="20" />
          {{ selectedBookData.name }} {{ selectedChapter }}
        </button>
      </div>
      <div class="grid grid-cols-[repeat(auto-fill,minmax(3.5rem,1fr))] gap-1.5">
        <button
          v-for="verse in selectedChapterVerses"
          :key="verse"
          class="btn btn-ghost border-0 bg-base-200 hover:bg-base-300"
          @click="selectVerseNumber(verse)"
        >
          {{ verse }}
        </button>
      </div>
    </template>
  </section>
</template>
