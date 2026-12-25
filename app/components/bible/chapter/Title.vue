<script setup lang="ts">
import type { VerseTitle } from '~/types/verseTitle/verseTitle.type'
import type { VerseReference } from '~/types/verseReference/VerseReference.type'
import { useProcessedVerseParts } from '~/composables/bible/useProcessedVerseParts'
import { VerseTitlePositionEnum, VerseTitleTypeEnum } from '~/types/verseTitle/verseTitle.schema'

const props = defineProps<{
  title: VerseTitle
  references?: VerseReference[]
}>()

const { processedText } = useProcessedVerseParts(
  () => props.title.text,
  () => props.references,
)

// Inside a verse the table header must stay inline: the selection line and the highlight
// of the verse are drawn on an inline box, which skips block children.
const isInline = computed(() =>
  props.title.type === VerseTitleTypeEnum.TABLE_HEADER && props.title.position === VerseTitlePositionEnum.CUSTOM
)

const tag = computed(() => {
  if (isInline.value) return 'span'

  // A table header labels the lines below it, so it is not a heading of the chapter.
  return props.title.type === VerseTitleTypeEnum.TABLE_HEADER ? 'p' : 'h2'
})
</script>

<template>
  <component
    :is="tag"
    :class="[
      `${title.position !== VerseTitlePositionEnum.CUSTOM ? 'mb-[1em] mt-[1.3em]' : 'mb-0'}`,
      {'text-[1.15em] font-bold': title.type === VerseTitleTypeEnum.SECTION},
      // Reference lines read as part of the text, so they keep the reader's font.
      {'font-[inherit] tracking-normal text-[0.850em] font-bold italic': title.type === VerseTitleTypeEnum.REFERENCE},
      {'font-bold': title.type === VerseTitleTypeEnum.TABLE_HEADER},
      // The highlight does not cover a block, so its contrast color must not reach it.
      {'text-base-content': !isInline},
    ]"
  >
    <template v-for="(part, index) in processedText" :key="index">
      <template v-if="part.type === 'text'">
        {{ part.content }}
      </template>
      <BibleChapterVerseReference
        v-else-if="part.type === 'reference'"
        :reference="part.reference"
      />
    </template>
    <br v-if="isInline">
  </component>
</template>
