<script setup lang="ts">
import { useMediaQuery } from '@vueuse/core'
import type { VerseImage } from '~/types/verseImage/VerseImage.type'

const props = defineProps<{
  images: VerseImage[]
}>()

const emit = defineEmits<{
  open: [index: number]
}>()

const MAX_CARDS = 3

// The fan follows the device's hover capability, not the width: a touch tablet in landscape gets the pile.
const canFan = useMediaQuery('(min-width: 1024px) and (hover: hover)')

const total = computed(() => props.images.length)
const cards = computed(() => props.images.slice(0, MAX_CARDS))
const countLabel = computed(() => (total.value === 1 ? '1 imagem' : `${total.value} imagens`))
</script>

<template>
  <div class="flex flex-col items-center gap-6 lg:gap-8">
    <div
      v-if="canFan"
      class="verse-image-fan relative size-55"
      :class="{ 'is-fanned': total > 1 }"
    >
      <button
        v-for="(image, index) in cards"
        :key="image.id"
        type="button"
        class="verse-image-card absolute inset-0 cursor-pointer overflow-hidden rounded-group bg-base-200 ring-4 ring-base-100"
        :class="`card-${index}`"
        :aria-label="`Abrir imagem ${index + 1} de ${total}`"
        @click="emit('open', index)"
      >
        <img :src="image.urls.thumb" alt="" class="size-full object-contain">
      </button>
    </div>

    <button
      v-else
      type="button"
      class="relative size-44 cursor-pointer transition-transform duration-150 active:scale-[0.98] motion-reduce:transition-none"
      :aria-label="total === 1 ? 'Abrir a imagem do versículo' : `Abrir as ${total} imagens do versículo`"
      @click="emit('open', 0)"
    >
      <span
        v-for="(image, index) in cards"
        :key="image.id"
        class="verse-image-pile-card absolute inset-0 overflow-hidden rounded-group bg-base-200 ring-4 ring-base-100"
        :class="`card-${index}`"
      >
        <img :src="image.urls.thumb" alt="" class="size-full object-contain">
      </span>
      <span
        v-if="total > 1"
        class="absolute bottom-2.5 left-2.5 z-4 inline-flex items-center gap-1.5 rounded-chip bg-base-100/90 px-2 py-1 text-xs font-bold text-base-content"
      >
        <Icon icon="image" :size="14" />
        {{ countLabel }}
      </span>
    </button>

    <p
      class="flex items-center gap-2 text-center text-[0.8125rem] font-semibold text-base-content/60"
    >
      <Icon v-if="canFan" icon="image" :size="16" />
      {{ canFan ? `${countLabel} · clique para ampliar e compartilhar` : 'Toque para ver e compartilhar' }}
    </p>
  </div>
</template>

<style scoped>
/*
 * A still hover area around the stack: without it, a cursor on the edge of a back card opens the fan,
 * the card slides away from the cursor, the fan closes and the card comes back, over and over.
 */
.verse-image-fan::before {
  content: '';
  position: absolute;
  inset: -2rem;
}

.verse-image-card {
  transition: transform 0.35s cubic-bezier(0.2, 0.8, 0.2, 1);
}

.verse-image-card.card-0 { z-index: 3; }
.verse-image-card.card-1 { z-index: 2; transform: translate(-18px, -8px) rotate(-7deg); }
.verse-image-card.card-2 { z-index: 1; transform: translate(18px, -8px) rotate(7deg); }

/* :focus-visible, not :focus-within: the focus the modal hands back after a mouse close must not keep the fan open. */
.is-fanned:hover .card-1,
.is-fanned:has(:focus-visible) .card-1 { transform: translateX(-58%) rotate(-10deg); }

.is-fanned:hover .card-2,
.is-fanned:has(:focus-visible) .card-2 { transform: translateX(58%) rotate(10deg); }

/* The card under the cursor only grows a little and keeps its place in the stack. */
.verse-image-card.card-0:hover,
.verse-image-card.card-0:focus-visible { transform: scale(1.03); }

.is-fanned .card-1:hover,
.is-fanned .card-1:focus-visible { transform: translateX(-58%) rotate(-10deg) scale(1.03); }

.is-fanned .card-2:hover,
.is-fanned .card-2:focus-visible { transform: translateX(58%) rotate(10deg) scale(1.03); }

.verse-image-pile-card.card-0 { z-index: 3; }
.verse-image-pile-card.card-1 { z-index: 2; transform: translate(-14px, -8px) rotate(-6deg); }
.verse-image-pile-card.card-2 { z-index: 1; transform: translate(14px, -8px) rotate(6deg); }

@media (prefers-reduced-motion: reduce) {
  .verse-image-card {
    transition: none;
  }
}
</style>
