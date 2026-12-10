<script setup lang="ts">
import type { Chapter } from '~/types/chapter/Chapter.type'
import type { VerseTitle } from '~/types/verseTitle/verseTitle.type'
import type { Version } from '~/types/version/Version.type'
import { VerseTitlePositionEnum } from '~/types/verseTitle/verseTitle.schema'
import { useVerseFocus } from '~/composables/bible/useVerseFocus'
import { useSelectedVerses } from '~/composables/bible/useSelectedVerses'
import { provideSelectedVersesContext } from '~/composables/bible/useSelectedVersesContext'
import { provideVerseFocusContext } from '~/composables/bible/useVerseFocusContext'
import { useVerseHighlights } from '~/composables/bible/useVerseHighlights'
import { useChapterHistory } from '~/composables/bible/useChapterHistory'
import { useBookService } from '~/composables/services/useBookService'
import { useFullscreen } from '~/composables/bible/useBibleFullscreen'
import { useHideOnScroll } from '~/composables/bible/useHideOnScroll'
import { useChapterKeyboardNavigation } from '~/composables/bible/useChapterKeyboardNavigation'
import { useReaderTypography } from '~/composables/bible/useReaderTypography'
import { useChapterScrollFocus } from '~/composables/bible/useChapterScrollFocus'

const props = defineProps<{
  chapter: Chapter,
  isLoading: boolean,
}>()

const route = useRoute()
const { goToChapter, getChapterUrl } = useNavigateToBible()
const versionStore = useVersionStore()
const { addToHistory } = useChapterHistory()
const { isFullscreen } = useFullscreen()

const chapterContainerRef = ref<HTMLElement | null>(null)
const { reset: resetHideOnScroll } = useHideOnScroll(chapterContainerRef)
useChapterScrollFocus(chapterContainerRef, () => props.chapter)

const { fontSize, lineHeight, textStyle } = useReaderTypography()

// 1 year in seconds
const cookieMaxAge = 60 * 60 * 24 * 365
const fontFamily = useCookie<string>('bible-font-family', {
  // Literata (font-serif) is the brand's reading face; a stored choice still wins.
  default: () => 'font-serif',
  maxAge: cookieMaxAge,
})

const bookName = computed(() => {
  return props.chapter.book.name
})

const verseNumber = computed(() => {
  if (!route.hash) return null

  return parseInt(route.hash.slice(2))
})

// Returns the index of the current chapter
const currentChapterIndex = computed(() => {
  return versionStore.allChapters.findIndex(
    chapter => 
      chapter.book.abbreviation === props.chapter.book.abbreviation &&
      chapter.number === props.chapter.number
  )
})

// Returns the chapter by index
const getChapterByIndex = (index: number) => {
  return versionStore.allChapters[index] ?? null
}

// Returns the previous chapter data
const previousChapter = computed(() => {
  if (currentChapterIndex.value === -1) return null

  return getChapterByIndex(currentChapterIndex.value - 1)
})

// Returns the next chapter data
const nextChapter = computed(() => {
  if (currentChapterIndex.value === -1) return null

  return getChapterByIndex(currentChapterIndex.value + 1)
})

// Returns the link for the previous chapter
const previousChapterLink = computed(() => {
  if (!previousChapter.value) return null

  return getChapterUrl(
    previousChapter.value.book.abbreviation,
    previousChapter.value.number
  )
})

// Returns the link for the next chapter
const nextChapterLink = computed(() => {
  if (!nextChapter.value) return null

  return getChapterUrl(
    nextChapter.value.book.abbreviation,
    nextChapter.value.number
  )
})

useChapterKeyboardNavigation({
  previousLink: previousChapterLink,
  nextLink: nextChapterLink,
})

const clearHash = () => {
  history.replaceState(history.state, '', route.path)
}

const getTitlesByPosition = (
  titles: VerseTitle[] | undefined,
  position: VerseTitlePositionEnum
): VerseTitle[] => {
  const list = titles ?? []

  if (position === VerseTitlePositionEnum.START) {
    return list.filter(t => t.position === VerseTitlePositionEnum.START)
  }

  return list.filter(t => t.position === VerseTitlePositionEnum.END)
}

const {
  focusedVerseNumber,
  overlayHeight,
  handleScroll,
  handleVerseFocus,
  focusVerseByNumber,
  clearFocus
} = useVerseFocus(chapterContainerRef, verseNumber, clearHash)

const {
  selectedVerses,
  selectedVersesSet,
  hasSelection,
  toggleVerse,
  clearSelection,
  formattedReference,
  copySelectedVerses,
} = useSelectedVerses()

const chapterKey = `${props.chapter.book.abbreviation}.${props.chapter.number}.${versionStore.currentVersion?.abbreviation ?? ''}`

const {
  loadHighlights,
  getVerseHighlightColor,
  highlightVerses,
  removeHighlightsByColor,
  activeColors,
} = useVerseHighlights(chapterKey, selectedVerses)

const handleHighlight = (color: string) => {
  highlightVerses(selectedVerses.value, color)
  clearSelection()
}

const handleRemoveHighlight = (color: string) => {
  removeHighlightsByColor(selectedVerses.value, color)
  clearSelection()
}

const handleCopySelectedVerses = () =>
  copySelectedVerses({
    verses: props.chapter.verses,
    bookName: props.chapter.book.name,
    chapter: props.chapter.number,
    bookAbbreviation: props.chapter.book.abbreviation,
    versionAbbreviation: versionStore.currentVersion?.abbreviation ?? '',
  })

watch(
  () => [props.chapter.book.abbreviation, props.chapter.number],
  () => {
    resetHideOnScroll()
  },
)

onMounted(() => {
  if (!import.meta.client) return

  loadHighlights()
  addCurrentChapterToHistory()
  handleVerseFocus()
})

const addCurrentChapterToHistory = () => {
  const verseNumber = route.hash ? parseInt(route.hash.slice(2)) : undefined

  addToHistory({
    book: props.chapter.book.abbreviation,
    chapter: props.chapter.number,
    verse: verseNumber,
    versionName: versionStore.currentVersion?.abbreviation ?? '',
    timestamp: Date.now()
  })
}

const handleVersionSelect = (version: Version) => {
  const bookService = useBookService()

  versionStore.setCurrentVersion(version)
  // Load books for the new version
  bookService.index(version.id).then((books) => {
    versionStore.setCurrentVersionBooks(books)

    goToChapter(
      props.chapter.book.abbreviation,
      props.chapter.number,
      verseNumber.value ?? undefined
    )
  })
}

provideSelectedVersesContext({
  selectedVerses,
  bookAbbreviation: computed(() => props.chapter.book.abbreviation),
  chapterNumber: computed(() => props.chapter.number),
  bookName: computed(() => props.chapter.book.name),
})

provideVerseFocusContext({
  focusVerseByNumber,
  clearFocus,
})

</script>

<template>
  <!--
    Sticky only at lg+: below it the section fills the screen anyway, and sticky would
    open a stacking context that traps the selection panel under the bottom bar.
  -->
  <section
    class="flex-1 flex flex-col lg:flex-row lg:gap-3 overflow-hidden lg:sticky bg-ground"
    :class="{'h-screen-header top-header lg:px-3 lg:pb-3 hide-on-scroll-reader-column': !isFullscreen}"
  >
    <!--
      Reading sheet: the chapter sits on a rounded surface above the page ground,
      in fullscreen too, so the panels stay apart by tone.
      Its mx-2 is taken back from the text padding below sm:, so the text keeps its
      distance from the screen edge.
    -->
    <div
      class="flex-1 flex flex-col overflow-hidden relative min-h-0 bg-base-100 lg:rounded-sheet"
      :class="{'mx-2 mt-2 rounded-t-sheet lg:mx-0 lg:mt-0': !isFullscreen}"
    >
      <!-- Only chapter text scrolls; header stays sticky inside, footer chrome sits below -->
      <div
        ref="chapterContainerRef"
        tabindex="-1"
        class="flex flex-col overflow-y-auto flex-1 min-h-0 scroll-smooth relative outline-none"
        @scroll="handleScroll"
      >
        <!-- Desktop mini title while chrome is hidden (sticky inside scroll, like ChapterHeader) -->
        <div
          class="hide-on-scroll-compact-header sticky top-0 z-3 items-center px-6 bg-base-100"
        >
          <span class="font-display text-sm font-bold text-base-content/70">
            {{ bookName }} {{ chapter.number }}
          </span>
        </div>

        <BibleChapterHeader
          :book-name="bookName"
          :chapter-number="chapter.number"
          v-model:font-size="fontSize"
          v-model:line-height="lineHeight"
          v-model:font-family="fontFamily"
          @version-select="handleVersionSelect"
        />

        <!-- Focus overlay (only in chapter section) -->
        <div 
          v-if="focusedVerseNumber"
          class="absolute top-0 left-0 right-0 bg-black/20 z-1 cursor-pointer transition-opacity duration-300 ease-in-out"
          :style="{ height: `${overlayHeight}px` }"
          @click="clearFocus"
        />

        <!-- Main content -->
        <div
          class="flex-1 px-3 pb-[calc(var(--bottom-nav-space)+6rem)] sm:px-8 lg:px-20 lg:pb-52"
          :class="{
            'blur-xs': isLoading,
          }"
        >
          <h1 class="mt-6 font-sans text-lg font-bold tracking-normal text-center text-base-content/60">
            {{ bookName }}
          </h1>
          <h2 class="text-7xl font-extrabold leading-none tracking-tighter text-center sm:text-8xl">
            {{ chapter.number }}
          </h2>
          <div class="mx-auto mt-4 mb-10 h-1.5 w-10 rounded-full bg-primary" aria-hidden="true" />

          <div 
            :class="[
              'max-w-xl mx-auto px-2',
              fontFamily
            ]"
            :style="textStyle"
          >
            <template v-for="verse in chapter.verses" :key="verse.id">
              <!-- Titles with position "start" (or without position) appear before the verse -->
              <BibleChapterTitle
                v-for="(title, index) in getTitlesByPosition(verse.titles, VerseTitlePositionEnum.START)"
                :key="`${verse.id}-start-${index}`"
                :title="title"
                :references="verse.references"
              />

              <BibleChapterVerse
                :id="`v${verse.number}`"
                :verse="verse"
                :is-focused="verse.number === focusedVerseNumber"
                :is-selected="selectedVersesSet.has(verse.number)"
                :highlight-color="getVerseHighlightColor(verse.number)"
                @toggle-select="toggleVerse(verse.number)"
              />

              <!-- Titles with position "end" appear after the verse -->
              <BibleChapterTitle
                v-for="(title, index) in getTitlesByPosition(verse.titles, VerseTitlePositionEnum.END)"
                :key="`${verse.id}-end-${index}`"
                :title="title"
                :references="verse.references"
              />
            </template>
          </div>

          <!-- Version Copyright -->
          <div 
            v-if="versionStore.currentVersion?.copyright"
            v-html="versionStore.currentVersion.copyright"
            class="mt-12 mb-6 text-center text-sm text-base-content/60 max-w-xl mx-auto"
          />

          <div class="divider w-1/2 mx-auto" />

          <BibleChapterFooter />
        </div>
      </div>

      <!--
        Compact footer (below lg, while the chrome is hidden): floats over the bottom of
        the text, so the scroller always runs to the bottom of the screen and showing or
        hiding the chrome never resizes it.
      -->
      <div class="hide-on-scroll-compact-footer-slot absolute inset-x-0 bottom-0 z-2 lg:hidden">
        <div class="border-t border-base-200 bg-base-100 px-5 pt-1 pb-[calc(0.25rem+env(safe-area-inset-bottom))]">
          <label
            for="select_verse_modal"
            class="flex justify-center cursor-pointer py-1"
            aria-label="Selecionar versículo"
          >
            <span class="font-display text-lg font-bold text-base-content/70">
              {{ bookName }} {{ chapter.number }}
            </span>
          </label>
        </div>
      </div>

      <!-- Phones: one floating dock (prev · chapter · next) just above the menu bar -->
      <div
        class="absolute inset-x-0 bottom-[calc(var(--bottom-nav-space)+0.75rem)] z-2 mx-3 flex items-center gap-1 rounded-group bg-base-200 p-1 shadow-[0_12px_32px_-8px_rgb(0_0_0/0.45)] hide-on-scroll-nav transition-transform duration-300 ease-out motion-reduce:transition-none tablet:hidden"
      >
        <RouterLink
          v-if="previousChapterLink"
          :to="previousChapterLink"
          class="btn btn-square btn-ghost size-14 border-0 hover:bg-base-300"
          :aria-label="previousChapter ? `Ir para ${previousChapter.book.name} ${previousChapter.number}` : 'Capítulo anterior'"
        >
          <Icon icon="chevron_left" :size="28" />
        </RouterLink>

        <label
          for="select_verse_modal"
          class="btn btn-ghost h-14 flex-1 border-0 px-2 font-display text-lg font-bold hover:bg-base-300/60"
          aria-label="Selecionar versículo"
        >
          {{ bookName }} {{ chapter.number }}
        </label>

        <RouterLink
          v-if="nextChapterLink"
          :to="nextChapterLink"
          class="btn btn-square btn-ghost size-14 border-0 hover:bg-base-300"
          :aria-label="nextChapter ? `Ir para ${nextChapter.book.name} ${nextChapter.number}` : 'Próximo capítulo'"
        >
          <Icon icon="chevron_right" :size="28" />
        </RouterLink>
      </div>

      <!--
        Medium screens and up: prev/next as separate buttons.
        Medium: in the corners, just above the floating menu bar, hiding while scrolling
        like the rest of the chrome (the chapter button lives in the chapter header).
        Large: beside the text, always visible. The row is centered and sized from the text
        column (max-w-xl + room for both buttons), growing with wide sheets so the buttons
        also clear the footer divider; they follow the text instead of the sheet edge. On a
        narrow sheet the row shrinks and the text's lg:px-20 keeps them apart.
      -->
      <div
        class="pointer-events-none absolute inset-x-0 bottom-0 z-2 hidden justify-between hide-on-scroll-nav transition-transform duration-300 ease-out motion-reduce:transition-none tablet:flex lg:mx-auto lg:max-w-[max(56rem,60%)] lg:px-4"
      >
        <RouterLink
          v-if="previousChapterLink"
          :to="previousChapterLink"
          class="btn btn-square pointer-events-auto mb-[calc(var(--bottom-nav-space)+2rem)] ms-4 size-16 md:ms-10 rounded-group border-0 bg-base-200 shadow-[0_12px_32px_-8px_rgb(0_0_0/0.45)] hover:bg-base-300 lg:size-15 lg:shadow-none lg:ms-0 lg:mb-48 nav-btn"
          :aria-label="previousChapter ? `Ir para ${previousChapter.book.name} ${previousChapter.number}` : 'Capítulo anterior'"
        >
          <Icon icon="chevron_left" :size="28" />
        </RouterLink>

        <RouterLink
          v-if="nextChapterLink"
          :to="nextChapterLink"
          class="btn btn-square pointer-events-auto mb-[calc(var(--bottom-nav-space)+2rem)] me-4 ms-auto size-16 md:me-10 rounded-group border-0 bg-base-200 shadow-[0_12px_32px_-8px_rgb(0_0_0/0.45)] hover:bg-base-300 lg:size-15 lg:shadow-none lg:me-0 lg:mb-48 nav-btn"
          :aria-label="nextChapter ? `Ir para ${nextChapter.book.name} ${nextChapter.number}` : 'Próximo capítulo'"
        >
          <Icon icon="chevron_right" :size="28" />
        </RouterLink>
      </div>
    </div>

    <Transition name="selected-verses">
      <BibleSelectedVerses
        v-if="hasSelection"
        :reference-label="formattedReference(bookName, chapter.number)"
        :copy-fn="handleCopySelectedVerses"
        :active-colors="Array.from(activeColors)"
        @clear="clearSelection"
        @highlight="handleHighlight"
        @remove-highlight="handleRemoveHighlight"
      />
    </Transition>
  </section>
</template>

<style scoped>
/* Panel: smooth transition when opening/closing */
:deep(.selected-verses-enter-active) {
  transition:
    opacity 0.45s cubic-bezier(0.22, 1, 0.36, 1),
    transform 0.45s cubic-bezier(0.22, 1, 0.36, 1);
}

:deep(.selected-verses-leave-active) {
  transition:
    opacity 0.3s cubic-bezier(0.55, 0.09, 0.68, 0.53),
    transform 0.3s cubic-bezier(0.55, 0.09, 0.68, 0.53);
}

:deep(.selected-verses-enter-from),
:deep(.selected-verses-leave-to) {
  opacity: 0;
}

:deep(.selected-verses-enter-from) {
  transform: translateX(1.25rem) scale(0.98);
}

:deep(.selected-verses-leave-to) {
  transform: translateX(1.25rem) scale(0.98);
}

@media (max-width: 1023px) {
  :deep(.selected-verses-enter-from) {
    transform: translateY(1rem) scale(0.98);
  }

  :deep(.selected-verses-leave-to) {
    transform: translateY(1rem) scale(0.98);
  }
}

/* Navigation buttons: smooth transition when the panel opens/closes + hover/active */
.nav-btn {
  transition:
    transform 0.2s cubic-bezier(0.22, 1, 0.36, 1),
    background-color 0.2s ease,
    margin-left 0.35s cubic-bezier(0.22, 1, 0.36, 1),
    margin-right 0.35s cubic-bezier(0.22, 1, 0.36, 1);
}

.nav-btn:active {
  transform: scale(0.97);
  transition-duration: 0.1s;
}
</style>