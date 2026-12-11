<script setup lang="ts">
import type { BookAbbreviationType } from '~/utils/bible/book'
import type { BookWithChapters } from '~/types/book/Book.type'
import { matchesBookSearchPrefix } from '~/utils/bible/bookSearch'
import { useNavigateToBible } from '~/composables/useNavigateToBible'

const { goToChapter } = useNavigateToBible()
const versionStore = useVersionStore()

const modalRef = useModalRef('modalRef')
const bookInputRef = useTemplateRef<HTMLInputElement>('bookInputRef')
const chapterInputRef = useTemplateRef<HTMLInputElement>('chapterInputRef')
const verseInputRef = useTemplateRef<HTMLInputElement>('verseInputRef')
const bookSuggestionsListRef = useTemplateRef<HTMLElement>('bookSuggestionsListRef')

const bookSearch = ref('')
const chapterSearch = ref('')
const verseSearch = ref('')

const selectedBook = ref<BookAbbreviationType | null>(null)
const selectedChapter = ref<number | null>(null)
const highlightedBookIndex = ref(0)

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
  if (!bookSearch.value) return []

  return versionStore.currentVersionBooks
    .filter(book => matchesBookSearchPrefix(book.name, bookSearch.value))
    .slice(0, 10)
})

const isBookSuggestionsOpen = computed(() => {
  return Boolean(bookSearch.value && filteredBooks.value.length > 0 && !selectedBook.value)
})

const highlightedBookOptionId = computed(() => {
  if (!isBookSuggestionsOpen.value) return undefined

  return `search-book-option-${highlightedBookIndex.value}`
})

const canNavigate = computed(() => {
  return selectedBook.value !== null && selectedChapter.value !== null
})

watch(filteredBooks, (books) => {
  highlightedBookIndex.value = 0

  // Auto-selects the book if there is only one result in the search
  if (books.length === 1 && !selectedBook.value) {
    const book = books[0]

    if (!book) return

    selectBook(book)
  }
})

/**
 * Opens the modal
 */
 const open = (initialChar?: string) => {
  // Resets all fields
  bookSearch.value = initialChar || ''
  chapterSearch.value = ''
  verseSearch.value = ''
  clearBookSelection()
  selectedChapter.value = null

  modalRef.value?.open()

  // Focuses on the book field after opening
  nextTick(() => bookInputRef.value?.focus())
}

/**
 * Closes the modal
 */
const close = () => {
  modalRef.value?.close()
}

/**
 * Focuses an input after the next tick
 */
const focusInput = (ref: Ref<HTMLInputElement | null | undefined>) => {
  nextTick(() => ref.value?.focus())
}

/**
 * Focuses an input and selects its contents
 */
const selectInput = (el: HTMLInputElement | null | undefined) => {
  el?.select()
}

/**
 * Validates if a key is invalid for number input
 */
const isInvalidNumberKey = (key: string): boolean => {
  return ['e', 'E', '+', '-', '.'].includes(key)
}

/**
 * Clears the chapter selection
 */
const clearChapterSelection = () => {
  selectedChapter.value = null
}

/**
 * Clears the book selection and its related chapters
 */
const clearBookSelection = () => {
  selectedBook.value = null
  highlightedBookIndex.value = 0
}

/**
 * Keeps the highlighted suggestion visible inside the scrollable list
 */
const scrollHighlightedBookIntoView = () => {
  const list = bookSuggestionsListRef.value

  if (!list) return

  const option = list.querySelector<HTMLElement>(
    `[data-book-option-index="${highlightedBookIndex.value}"]`,
  )

  option?.scrollIntoView({ block: 'nearest' })
}

/**
 * Moves the book suggestion highlight within the visible list (clamped)
 */
const moveBookHighlight = (delta: number) => {
  if (!isBookSuggestionsOpen.value) return

  const maxIndex = filteredBooks.value.length - 1

  highlightedBookIndex.value = Math.min(
    maxIndex,
    Math.max(0, highlightedBookIndex.value + delta),
  )

  nextTick(() => scrollHighlightedBookIntoView())
}

/**
 * Checks if a number can be part of a larger valid number
 * Ex: if the user typed "1" and the max is 50, it can be "1", "10", "11", etc.
 */
const canBePartOfLargerNumber = (chapterNum: number, maxChapters: number): boolean => {
  return (chapterNum * 10) <= maxChapters
}

/**
 * Processes the chapter search and updates the state
 */
const processChapterSearch = (chapterNum: number | null) => {
  if (!selectedBookData.value || chapterNum === null || chapterNum < 1) {
    return clearChapterSelection()
  }

  const maxChapters = selectedBookData.value.chapters.length

  if(chapterNum < 1 || chapterNum > maxChapters) return clearChapterSelection()

  // If the number equals the maximum, selects and moves to verse
  if (chapterNum === maxChapters) {
    selectedChapter.value = chapterNum

    return focusInput(verseInputRef)
  }

  // Valid chapter
  selectedChapter.value = chapterNum

  if(canBePartOfLargerNumber(chapterNum, maxChapters)) return

  // If it cannot be part of a larger number, moves focus to verse
  nextTick(() => focusInput(verseInputRef))
}

/**
 * Processes the verse search and updates the state
 */
const processVerseSearch = (verseNum: number | null) => {
  if (!selectedChapter.value || verseNum === null || verseNum < 1) return

  // If the request hasn't finished yet, uses 176 as default
  const maxVerses = selectedChapterVerses.value || 176

  if(verseNum < 1 || verseNum > maxVerses) return

  // If the number equals the maximum, keeps it selected
  if (verseNum === maxVerses) {
    return navigate()
  }

  if(canBePartOfLargerNumber(verseNum, maxVerses)) return

  navigate()
}

/**
 * Handler for book input
 */
const handleBookInput = () => {
  // If there's no value, clears the selection
  if (!bookSearch.value) {
    clearBookSelection()
    return
  }

  if(!selectedBookData.value) return

  // If it no longer matches, clears the selection
  if (!matchesBookSearchPrefix(selectedBookData.value.name, bookSearch.value)) {
    clearBookSelection()
  }
}

/**
 * Handler for chapter input
 */
const handleChapterInput = (e: Event) => {
  const value = (e.target as HTMLInputElement).value

  chapterSearch.value = value

  const chapterNum = Number(value)

  processChapterSearch(chapterNum)
}

/**
 * Handler for verse input
 */
const handleVerseInput = (e: Event) => {
  const value = (e.target as HTMLInputElement).value

  verseSearch.value = value

  const verseNum = Number(value)

  processVerseSearch(verseNum)
}

/**
 * Handler for keys in the book field
 */
const handleBookKeydown = (e: KeyboardEvent) => {
  if (e.key === 'ArrowDown') {
    e.preventDefault()

    if (isBookSuggestionsOpen.value) {
      moveBookHighlight(1)
    } else if (selectedBook.value) {
      selectInput(chapterInputRef.value)
    }

    return
  }

  if (e.key === 'ArrowUp') {
    if (!isBookSuggestionsOpen.value) return

    e.preventDefault()
    moveBookHighlight(-1)
    return
  }

  if (e.key !== 'Enter' && e.key !== 'Tab') return

  if (isBookSuggestionsOpen.value) {
    e.preventDefault()

    const book = filteredBooks.value[highlightedBookIndex.value]

    if (book) selectBook(book)

    return
  }

  if (selectedBook.value) {
    e.preventDefault()
    selectInput(chapterInputRef.value)
  }
}

/**
 * Handler for keys in the chapter field
 */
const handleChapterKeydown = (e: KeyboardEvent) => {
  if (isInvalidNumberKey(e.key)) {
    return e.preventDefault()
  }

  // Arrow keys move between fields instead of changing the number
  if (e.key === 'ArrowUp') {
    e.preventDefault()
    return selectInput(bookInputRef.value)
  }

  if (e.key === 'ArrowDown') {
    e.preventDefault()

    if (selectedChapter.value) {
      selectInput(verseInputRef.value)
    }

    return
  }

  // Empty backspace: goes back to book
  if (!chapterSearch.value && e.key === 'Backspace' && selectedBook.value) {
    e.preventDefault()

    return selectInput(bookInputRef.value)
  }

  // Enter: goes to verse
  if (e.key === 'Enter' && chapterSearch.value) {
    e.preventDefault()
    selectInput(verseInputRef.value)
  }
}

/**
 * Handler for keys in the verse field
 */
const handleVerseKeydown = (e: KeyboardEvent) => {
  if (isInvalidNumberKey(e.key)) {
    return e.preventDefault()
  }

  // Arrow keys move between fields instead of changing the number
  if (e.key === 'ArrowUp') {
    e.preventDefault()
    return selectInput(chapterInputRef.value)
  }

  if (e.key === 'ArrowDown') {
    e.preventDefault()
    return
  }

  // Empty backspace: goes back to chapter
  if (!verseSearch.value && e.key === 'Backspace' && selectedChapter.value) {
    e.preventDefault()
    return selectInput(chapterInputRef.value)
  }

  // Enter: navigates to the reference
  if (e.key === 'Enter') {
    e.preventDefault()
    return navigate()
  }
}

/**
 * Selects a book
 */
const selectBook = (book: BookWithChapters | undefined) => {
  if (!book) return

  selectedBook.value = book.abbreviation
  bookSearch.value = book.name

  // If the book has only 1 chapter, selects it automatically
  if (book.chapters.length === 1) {
    selectedChapter.value = 1
    chapterSearch.value = '1'
    focusInput(verseInputRef)
  } else {
    focusInput(chapterInputRef)
  }
}

/**
 * Navigates to the selected biblical reference
 */
const navigate = () => {
  if (!selectedBook.value || !selectedChapter.value) return

  const verse = parseInt(verseSearch.value)

  goToChapter(selectedBook.value, selectedChapter.value, verse)

  close()
}

defineExpose({
  open
})
</script>

<template>
  <SharedModal
    ref="modalRef"
    title="Pesquisar Referência Bíblica"
    title-id="search-modal-title"
    close-aria-label="Fechar modal de pesquisa"
  >
    <!-- Search fields -->
    <div class="space-y-4">
      <!-- Book field -->
      <div class="form-control">
        <label class="label">
          <span class="label-text font-semibold">Livro</span>
        </label>
        <div class="relative">
          <input
            ref="bookInputRef"
            v-model="bookSearch"
            type="text"
            role="combobox"
            placeholder="Digite o nome do livro..."
            class="input input-bordered w-full"
            aria-autocomplete="list"
            aria-controls="search-book-suggestions"
            :aria-expanded="isBookSuggestionsOpen"
            :aria-activedescendant="highlightedBookOptionId"
            @input="handleBookInput"
            @keydown="handleBookKeydown"
          />
          <!-- Suggestions list -->
          <div
            v-if="isBookSuggestionsOpen"
            id="search-book-suggestions"
            ref="bookSuggestionsListRef"
            role="listbox"
            class="absolute z-10 w-full mt-1 p-1 bg-base-200 rounded-group shadow-xl max-h-60 overflow-y-auto"
          >
            <button
              v-for="(book, index) in filteredBooks"
              :id="`search-book-option-${index}`"
              :key="book.abbreviation"
              type="button"
              role="option"
              :data-book-option-index="index"
              :aria-selected="index === highlightedBookIndex"
              class="w-full text-left px-4 py-2.5 rounded-control transition-colors"
              :class="index === highlightedBookIndex ? 'bg-base-300' : 'hover:bg-base-300'"
              @mouseenter="highlightedBookIndex = index"
              @click="selectBook(book)"
            >
              {{ book.name }}
            </button>
          </div>
        </div>
      </div>

      <!-- Chapter field -->
      <div class="form-control">
        <label class="label">
          <span class="label-text font-semibold">Capítulo</span>
          <span v-if="selectedBookData" class="label-text-alt text-base-content/60">
            (máx: {{ selectedBookData.chapters.length }})
          </span>
        </label>
        <input
          ref="chapterInputRef"
          type="number"
          class="input input-bordered w-full"
          :value="chapterSearch"
          :min="1"
          :max="selectedBookData?.chapters.length"
          :placeholder="selectedBookData ? `Digite o capítulo (1-${selectedBookData.chapters.length})...` : 'Selecione um livro primeiro'"
          :disabled="!selectedBook"
          @input="handleChapterInput"
          @keydown="handleChapterKeydown"
        />
      </div>

      <!-- Verse field -->
      <div class="form-control">
        <label class="label">
          <span class="label-text font-semibold">Versículo (opcional)</span>
          <span v-if="selectedChapterVerses > 0" class="label-text-alt text-base-content/60">
            (máx: {{ selectedChapterVerses }})
          </span>
        </label>
        <input
          ref="verseInputRef"
          type="number"
          class="input input-bordered w-full"
          :value="verseSearch"
          :min="1"
          :max="selectedChapterVerses || 176"
          :placeholder="selectedChapter ? `Digite o versículo (1-${selectedChapterVerses || 176})...` : 'Selecione um capítulo primeiro'"
          :disabled="!selectedChapter"
          @input="handleVerseInput"
          @keydown="handleVerseKeydown"
        />
      </div>
    </div>

    <template #footer>
      <div class="modal-action">
        <button
          class="btn btn-ghost"
          @click="close"
        >
          Cancelar
        </button>
        <button
          class="btn btn-primary"
          :disabled="!canNavigate"
          @click="navigate"
        >
          Navegar
        </button>
      </div>
    </template>
  </SharedModal>
</template>
