<script setup lang="ts">
import { useSelectedVersesContext } from '~/composables/bible/useSelectedVersesContext'
import { useVerseImages } from '~/composables/bible/useVerseImages'
import { buildPassageId } from '~/utils/bible/passageId'
import VerseImageModal from '~/components/bible/verse_images/VerseImageModal.vue'

const props = defineProps<{
  reference: string
}>()

const versionStore = useVersionStore()
const { selectedVerses, bookAbbreviation, chapterNumber } = useSelectedVersesContext()
const modalRef = useTemplateRef('modalRef')
const titleId = useId()

const passage = computed(() =>
  buildPassageId(bookAbbreviation.value, chapterNumber.value, selectedVerses.value)
)

const { images, status, hasLoaded, hasImages } = useVerseImages(
  passage,
  () => versionStore.currentVersion?.language
)

const selectedIndex = ref(0)

const modalReference = computed(() =>
  [props.reference, versionStore.currentVersion?.abbreviation].filter(Boolean).join(' · ')
)

const imagesReference = ref('')

// Post flush, so a change of selection has already set `status` to `pending`.
watch([status, modalReference], ([current, reference]) => {
  if (current === 'success') imagesReference.value = reference
}, { flush: 'post' })

const openImage = (index: number) => {
  selectedIndex.value = index
  nextTick(() => modalRef.value?.open())
}
</script>

<template>
  <section :aria-labelledby="titleId">
    <h3
      :id="titleId"
      class="mb-2 flex items-center justify-between text-sm font-bold text-base-content/70"
    >
      Imagens
      <span v-if="hasImages" class="font-semibold text-base-content/60">{{ images.length }}</span>
    </h3>

    <div v-if="hasImages" class="grid grid-cols-3 gap-2">
      <button
        v-for="(image, index) in images"
        :key="image.id"
        type="button"
        class="aspect-square cursor-pointer overflow-hidden rounded-control bg-base-200 transition-transform duration-200 hover:scale-[1.04] motion-reduce:transition-none"
        :aria-label="`Abrir imagem ${index + 1} de ${images.length}`"
        @click="openImage(index)"
      >
        <img :src="image.urls.thumb" alt="" loading="lazy" class="size-full object-contain">
      </button>
    </div>
    <p v-else-if="hasLoaded" class="text-sm text-base-content/60">
      Nenhuma imagem para esta seleção.
    </p>

    <VerseImageModal
      v-if="hasLoaded"
      ref="modalRef"
      :images="images"
      :initial-index="selectedIndex"
      :reference="imagesReference"
    />
  </section>
</template>
