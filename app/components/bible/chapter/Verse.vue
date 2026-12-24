<script setup lang="ts">
import type { Verse } from '~/types/verse/Verse.type'
import { useProcessedVerseParts } from '~/composables/bible/useProcessedVerseParts'
import { formatVerseNumber } from '~/utils/bible/verseRange'
import { getContrastTextColor } from '~/utils/color'

const props = defineProps<{
  verse: Verse
  isFocused: boolean
  isSelected?: boolean
  highlightColor?: string | null
}>()

const emit = defineEmits<{
  toggleSelect: []
}>()

const contrastTextClass = computed(() =>
  props.highlightColor
    ? getContrastTextColor(props.highlightColor)
    : null
)

// Processes verse text: {{slug}} → reference, [[slug]] → title
const { processedText, trailingLineBreaksCount } = useProcessedVerseParts(
  () => props.verse.text,
  () => props.verse.references,
  () => props.verse.titles
)

const onClick = (event: MouseEvent) => {
  const target = event.target as HTMLElement

  if (target.closest('button')) return
  if (document.querySelector('.verse-reference-popover')) return

  emit('toggleSelect')
}

</script>

<template>
  <div class="inline">
    <div
      class="verse-content p-1 inline leading-(--reader-line-height,1.9) whitespace-pre-line wrap-break-word cursor-pointer transition-colors duration-300 ease-out"
      :class="[
        {
          'relative bg-base-100 rounded-chip shadow-lg z-1': isFocused,
          'border-b-3 border-dotted': isSelected,
          // On a highlight the line keeps the text's contrast color (currentColor);
          // a fixed muted color vanishes on light marks in dark themes.
          'border-base-content/60': isSelected && !highlightColor,
          'rounded': !!highlightColor,
        },
        contrastTextClass
      ]"
      :style="highlightColor ? { backgroundColor: highlightColor } : undefined"
      @click="onClick"
    >
      <!-- e.g. the Hebrew letter that opens each stanza of Lamentations -->
      <span v-if="verse.prefix" class="verse-prefix me-2">{{ verse.prefix }}</span>
      <span
        class="font-sans text-[0.7em] align-super leading-0 font-extrabold me-2 transition-colors duration-300 ease-out"
        :class="highlightColor ? contrastTextClass : 'text-base-content/60'"
      >
        {{ formatVerseNumber(verse) }}
      </span>
      <div
        class="inline leading-(--reader-line-height,1.9) transition-colors duration-300 ease-out"
        :class="contrastTextClass"
      >
        <template v-for="(part, index) in processedText" :key="index">
          <template v-if="part.type === 'text'">
            {{ part.content }}
          </template>
          <BibleChapterTitle
            v-else-if="part.type === 'title'"
            :title="part.title"
            :references="verse.references"
            class="text-base-content"
          />
          <BibleChapterVerseReference
            v-else-if="part.type === 'reference'"
            :reference="part.reference"
            :verse-number="verse.number"
          />
        </template>
      </div>
    </div>
    <br v-for="lineBreak in trailingLineBreaksCount" :key="lineBreak">
  </div>
</template>

<style scoped>
.inline:first-child > .verse-content, /* 1. first verse of the entire list */
h2 + .inline > .verse-content, /* 2. previous element is a h2 */
.inline:has(> br:last-child) + .inline > .verse-content /* 3. previous element is a wrapper with a <br> as the last child */
{
  padding-inline-start: .5rem;
}

/*
 * An inline background covers the font's content area, and Literata's is tall (1.5em):
 * with the full p-1 a highlight bled into the next line at the default line height.
 */
.font-serif .verse-content {
  padding-block: 0.125rem;
}
</style>
