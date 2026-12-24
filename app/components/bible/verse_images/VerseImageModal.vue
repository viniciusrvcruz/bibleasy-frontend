<script setup lang="ts">
import { useMediaQuery, usePreferredReducedMotion } from '@vueuse/core'
import type { VerseImage } from '~/types/verseImage/VerseImage.type'
import {
  copyImage,
  createImageBlobCache,
  detectPrimaryImageAction,
  downloadImage,
  shareImage,
  type VerseImagePrimaryAction,
} from '~/utils/bible/verseImageActions'
import VerseImageViewer from '~/components/bible/verse_images/VerseImageViewer.vue'

const props = defineProps<{
  images: VerseImage[]
  initialIndex: number
  reference: string
}>()

const COPIED_FEEDBACK_MS = 2000

const modalRef = useModalRef('modalRef')
const contentRef = useTemplateRef<HTMLElement>('contentRef')
const slidesRef = useTemplateRef<HTMLElement>('slidesRef')
const viewerRef = useTemplateRef('viewerRef')
const thumbnailsRef = useTemplateRef<HTMLElement>('thumbnailsRef')
const isWide = useMediaQuery('(min-width: 768px)')
const reducedMotion = usePreferredReducedMotion()
const titleId = useId()

const isOpen = ref(false)
// Copied on open: the parent may swap its images meanwhile, and a closed modal must not download any.
const shownImages = shallowRef<VerseImage[]>([])
const shownReference = ref('')
const currentIndex = ref(0)
const primaryAction = ref<VerseImagePrimaryAction | null>(null)
const copied = ref(false)
const feedback = ref('')
const blobs = createImageBlobCache()

let copiedTimer: ReturnType<typeof setTimeout> | undefined
let opener: HTMLElement | null = null
let dialog: HTMLDialogElement | null = null
let scrollTarget: number | null = null

const total = computed(() => shownImages.value.length)
const current = computed(() => shownImages.value[currentIndex.value])
const hasMany = computed(() => total.value > 1)
const counter = computed(() => `${currentIndex.value + 1} / ${total.value}`)
const altText = computed(() => `Imagem com ${shownReference.value}`)

const primaryIcon = computed(() => {
  if (copied.value) return 'check'

  return primaryAction.value === 'share' ? 'share' : 'copy'
})

const primaryLabel = computed(() => {
  if (primaryAction.value === 'share') return 'Compartilhar'

  return copied.value ? 'Imagem copiada' : 'Copiar imagem'
})

const resetFeedback = () => {
  clearTimeout(copiedTimer)
  copied.value = false
  feedback.value = ''
}

// `scroll-snap-stop` alone isn't enough: Chrome skips it when a fast swipe is released close to the next slide.
// Set on the elements, so a scroll right after it already sees the change.
const limitSnapTo = (center: number | null) => {
  for (const [index, slide] of Array.from(slidesRef.value?.children ?? []).entries()) {
    const isReachable = center === null || Math.abs(index - center) <= 1
    ;(slide as HTMLElement).style.scrollSnapAlign = isReachable ? '' : 'none'
  }
}

const scrollSlides = (index: number, behavior: ScrollBehavior) => {
  const slides = slidesRef.value
  if (!slides) return

  limitSnapTo(null)
  scrollTarget = behavior === 'smooth' ? index : null
  slides.scrollTo({ left: index * slides.clientWidth, behavior })
}

const select = (index: number) => {
  if (total.value === 0) return

  const next = (index + total.value) % total.value
  if (next === currentIndex.value) return

  const isNeighbour = Math.abs(next - currentIndex.value) === 1

  currentIndex.value = next
  resetFeedback()
  scrollSlides(next, isNeighbour && reducedMotion.value !== 'reduce' ? 'smooth' : 'instant')
}

const handleSlidesScroll = () => {
  const slides = slidesRef.value
  if (!slides || slides.clientWidth === 0) return

  const index = Math.round(slides.scrollLeft / slides.clientWidth)

  // A programmatic smooth scroll passes over the slides in between; only its end counts.
  if (scrollTarget !== null) {
    if (index === scrollTarget) scrollTarget = null
    return
  }

  if (index !== currentIndex.value && shownImages.value[index]) {
    currentIndex.value = index
    resetFeedback()
  }
}

const handleSlidesPointerDown = () => {
  scrollTarget = null

  const slides = slidesRef.value
  if (slides && slides.clientWidth > 0) limitSnapTo(Math.round(slides.scrollLeft / slides.clientWidth))
}

const handleSlidesWheel = () => {
  scrollTarget = null
  limitSnapTo(null)
}

const handleKeydown = (event: KeyboardEvent) => {
  if (event.ctrlKey || event.altKey || event.shiftKey || event.metaKey) return

  if (event.key === 'ArrowLeft') {
    event.preventDefault()
    select(currentIndex.value - 1)
  } else if (event.key === 'ArrowRight') {
    event.preventDefault()
    select(currentIndex.value + 1)
  }
}

const open = () => {
  opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
  shownImages.value = props.images
  shownReference.value = props.reference
  currentIndex.value = Math.min(Math.max(props.initialIndex, 0), Math.max(total.value - 1, 0))
  resetFeedback()

  // The dialog focuses its first control when it opens, so the content has to be there already.
  nextTick(() => {
    if (!modalRef.value) return

    modalRef.value.open()
    isOpen.value = true
    scrollSlides(currentIndex.value, 'instant')
  })
}

const close = () => {
  modalRef.value?.close()
}

const openViewer = () => {
  viewerRef.value?.open()
}

const handleClose = () => {
  isOpen.value = false
  resetFeedback()
  blobs.clear()
  opener?.focus()
  opener = null
}

const isShowing = (image: VerseImage) => isOpen.value && current.value?.id === image.id

const handlePrimaryAction = async () => {
  const image = current.value
  if (!image) return

  resetFeedback()
  const blob = blobs.get(image.urls.full)

  if (primaryAction.value === 'share') {
    const result = await shareImage(blob, { reference: shownReference.value, position: currentIndex.value + 1 })

    if (result === 'failed' && isShowing(image)) feedback.value = 'Não foi possível compartilhar a imagem.'
    return
  }

  const wasCopied = await copyImage(blob)
  if (!isShowing(image)) return

  if (wasCopied) {
    copied.value = true
    copiedTimer = setTimeout(() => { copied.value = false }, COPIED_FEEDBACK_MS)
  } else {
    feedback.value = 'Não foi possível copiar a imagem.'
  }
}

const handleDownload = async () => {
  const image = current.value
  if (!image) return

  resetFeedback()
  const downloaded = await downloadImage(blobs.get(image.urls.full), {
    reference: shownReference.value,
    position: currentIndex.value + 1,
  })

  if (!downloaded && isShowing(image)) feedback.value = 'Não foi possível baixar a imagem.'
}

// Sharing loses the click's permission if it waits for the download, so the file is fetched ahead.
watch([isOpen, current], ([open, image]) => {
  if (open && image) blobs.get(image.urls.full)
})

watch([isOpen, currentIndex], ([open, index]) => {
  if (!open || !hasMany.value) return

  for (const offset of [-1, 1]) {
    const neighbour = shownImages.value[(index + offset + total.value) % total.value]
    if (neighbour) new Image().src = neighbour.urls.card
  }
})

watch([isOpen, currentIndex], ([open, index]) => {
  if (open) thumbnailsRef.value?.children[index]?.scrollIntoView({ block: 'nearest' })
}, { flush: 'post' })

watch(slidesRef, (slides) => {
  if (slides) scrollSlides(currentIndex.value, 'instant')
})

onMounted(() => {
  primaryAction.value = detectPrimaryImageAction()
  dialog = contentRef.value?.closest('dialog') ?? null
  dialog?.addEventListener('keydown', handleKeydown)
})

onBeforeUnmount(() => {
  dialog?.removeEventListener('keydown', handleKeydown)
  clearTimeout(copiedTimer)
})

defineExpose({
  open,
  close,
} satisfies SharedModalExposed)
</script>

<template>
  <SharedModal
    ref="modalRef"
    :title-id="titleId"
    box-class="max-sm:h-auto! max-md:flex max-md:flex-col md:max-w-[45rem]"
    @close="handleClose"
  >
    <div
      ref="contentRef"
      :class="isWide
        ? 'grid grid-cols-[minmax(0,21.25rem)_minmax(0,18.75rem)] gap-7'
        : 'flex min-h-0 flex-1 flex-col'"
    >
      <template v-if="current && isWide">
        <div>
          <div class="relative aspect-4/5 overflow-hidden rounded-group bg-base-200">
            <!-- The cached thumb shows at once; the card covers it when it arrives. -->
            <span :key="current.id" class="absolute inset-0">
              <img
                :src="current.urls.thumb"
                alt=""
                class="absolute inset-0 size-full object-contain"
              >
              <img
                :src="current.urls.card"
                :alt="altText"
                class="relative size-full cursor-zoom-in object-contain"
                @click="openViewer"
              >
            </span>
            <span
              v-if="hasMany"
              class="absolute left-3 top-3 rounded-chip bg-base-100/90 px-2.5 py-1 text-xs font-bold text-base-content"
            >{{ counter }}</span>
            <template v-if="hasMany">
              <button
                type="button"
                class="btn btn-square absolute left-2.5 top-1/2 -translate-y-1/2 border-0 bg-base-100/90 hover:bg-base-100"
                aria-label="Imagem anterior"
                @click="select(currentIndex - 1)"
              >
                <Icon icon="chevron_left" :size="20" />
              </button>
              <button
                type="button"
                class="btn btn-square absolute right-2.5 top-1/2 -translate-y-1/2 border-0 bg-base-100/90 hover:bg-base-100"
                aria-label="Próxima imagem"
                @click="select(currentIndex + 1)"
              >
                <Icon icon="chevron_right" :size="20" />
              </button>
            </template>
            <button
              type="button"
              class="btn btn-square absolute bottom-2.5 right-2.5 border-0 bg-base-100/90 hover:bg-base-100"
              aria-label="Ver em tela cheia"
              @click="openViewer"
            >
              <Icon icon="fullscreen" :size="18" />
            </button>
          </div>
          <p
            v-if="current.attribution"
            class="mt-2 text-right text-xs text-base-content/60"
          >
            {{ current.attribution }}
          </p>
        </div>

        <!-- Out of the flow, so the image column alone sets the height and the thumbnails scroll. -->
        <div class="relative min-w-0">
          <div class="absolute inset-0 flex flex-col">
            <div class="flex items-start justify-between gap-3">
              <div class="min-w-0">
                <h3 :id="titleId" class="font-display text-xl font-bold tracking-tight">
                  Imagens do versículo
                </h3>
                <p class="mt-1.5 text-sm text-base-content/70">
                  {{ shownReference }}
                </p>
              </div>
              <button
                type="button"
                class="btn btn-square shrink-0 border-0 bg-base-200 hover:bg-base-300"
                aria-label="Fechar"
                @click="close"
              >
                <Icon icon="close" :size="20" />
              </button>
            </div>

            <div
              v-if="hasMany"
              class="-mx-1.5 mt-4.5 min-h-0 overflow-y-auto overscroll-contain p-1.5 [scrollbar-width:thin]"
            >
              <div ref="thumbnailsRef" class="grid grid-cols-4 gap-2.5">
                <button
                  v-for="(image, index) in shownImages"
                  :key="image.id"
                  type="button"
                  class="aspect-square scroll-m-1.5 cursor-pointer overflow-hidden rounded-chip bg-base-200 outline-3 outline-offset-3"
                  :class="index === currentIndex ? 'outline-primary' : 'outline-transparent'"
                  :aria-label="`Ver imagem ${index + 1} de ${total}`"
                  :aria-current="index === currentIndex ? 'true' : undefined"
                  @click="select(index)"
                >
                  <img :src="image.urls.thumb" alt="" loading="lazy" class="size-full object-contain">
                </button>
              </div>
            </div>

            <div class="min-h-4 flex-1" />

            <p
              class="mb-2 text-sm text-base-content/70 empty:hidden"
              role="status"
            >{{ feedback }}</p>

            <div class="flex flex-col gap-2">
              <button
                v-if="primaryAction"
                type="button"
                class="btn h-12 gap-2 border-0 text-[0.9375rem] font-bold"
                :class="copied ? 'bg-success text-success-content' : 'btn-primary'"
                @click="handlePrimaryAction"
              >
                <Icon :icon="primaryIcon" :size="18" />
                {{ primaryLabel }}
              </button>
              <button
                type="button"
                class="btn h-12 gap-2 border-0 text-[0.9375rem] font-semibold"
                :class="primaryAction ? 'bg-base-200 hover:bg-base-300' : 'btn-primary'"
                @click="handleDownload"
              >
                <Icon icon="download" :size="18" />
                Baixar
              </button>
            </div>
          </div>
        </div>
      </template>

      <template v-else-if="current">
        <div class="flex items-center justify-between gap-3">
          <div class="min-w-0">
            <h3 :id="titleId" class="font-display text-lg font-bold tracking-tight">
              Imagens do versículo
            </h3>
            <p class="mt-0.5 text-sm text-base-content/70">
              {{ shownReference }}
            </p>
          </div>
          <button
            type="button"
            class="btn btn-square shrink-0 border-0 bg-base-200 hover:bg-base-300"
            aria-label="Fechar"
            @click="close"
          >
            <Icon icon="close" :size="20" />
          </button>
        </div>

        <div class="relative mt-4 aspect-4/5 min-h-48 overflow-hidden rounded-group bg-base-200">
          <div
            ref="slidesRef"
            class="absolute inset-0 flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            @scroll.passive="handleSlidesScroll"
            @pointerdown.passive="handleSlidesPointerDown"
            @wheel.passive="handleSlidesWheel"
          >
            <div
              v-for="(image, index) in shownImages"
              :key="image.id"
              class="relative size-full shrink-0 snap-center snap-always"
            >
              <img
                :src="image.urls.thumb"
                alt=""
                :loading="Math.abs(index - currentIndex) <= 1 ? 'eager' : 'lazy'"
                class="absolute inset-0 size-full object-contain"
              >
              <img
                :src="image.urls.card"
                :alt="index === currentIndex ? altText : ''"
                :loading="Math.abs(index - currentIndex) <= 1 ? 'eager' : 'lazy'"
                class="relative size-full object-contain"
                @click="openViewer"
              >
            </div>
          </div>
          <span
            v-if="hasMany"
            class="pointer-events-none absolute left-3 top-3 rounded-chip bg-base-100/90 px-2.5 py-1 text-xs font-bold text-base-content"
          >{{ counter }}</span>
          <template v-if="hasMany">
            <button
              type="button"
              class="btn btn-square absolute left-2.5 top-1/2 -translate-y-1/2 border-0 bg-base-100/90 hover:bg-base-100"
              aria-label="Imagem anterior"
              @click="select(currentIndex - 1)"
            >
              <Icon icon="chevron_left" :size="20" />
            </button>
            <button
              type="button"
              class="btn btn-square absolute right-2.5 top-1/2 -translate-y-1/2 border-0 bg-base-100/90 hover:bg-base-100"
              aria-label="Próxima imagem"
              @click="select(currentIndex + 1)"
            >
              <Icon icon="chevron_right" :size="20" />
            </button>
          </template>
          <button
            type="button"
            class="btn btn-square absolute bottom-2.5 right-2.5 border-0 bg-base-100/90 hover:bg-base-100"
            aria-label="Ver em tela cheia"
            @click="openViewer"
          >
            <Icon icon="fullscreen" :size="18" />
          </button>
        </div>

        <div class="mt-0.5 flex flex-wrap items-center justify-between gap-x-3">
          <div v-if="hasMany" class="flex min-w-0">
            <button
              v-for="(image, index) in shownImages"
              :key="image.id"
              type="button"
              class="grid h-11 w-7.5 cursor-pointer place-items-center"
              :aria-label="`Ir para a imagem ${index + 1} de ${total}`"
              :aria-current="index === currentIndex ? 'true' : undefined"
              @click="select(index)"
            >
              <span
                class="block h-2 rounded-full transition-[width] duration-200 motion-reduce:transition-none"
                :class="index === currentIndex ? 'w-5 bg-primary' : 'w-2 bg-base-content/25'"
              />
            </button>
          </div>
          <p
            v-if="current.attribution"
            class="ms-auto text-xs text-base-content/60"
            :class="hasMany ? 'py-1' : 'py-3'"
          >
            {{ current.attribution }}
          </p>
        </div>

        <div class="min-h-4 flex-1" />

        <p
          class="mb-2.5 text-center text-sm text-base-content/70 empty:hidden"
          role="status"
        >{{ feedback }}</p>

        <div class="flex gap-2">
          <button
            v-if="primaryAction"
            type="button"
            class="btn h-13 flex-1 gap-2 border-0 text-[0.9375rem] font-bold"
            :class="copied ? 'bg-success text-success-content' : 'btn-primary'"
            @click="handlePrimaryAction"
          >
            <Icon :icon="primaryIcon" :size="18" />
            {{ primaryLabel }}
          </button>
          <button
            v-if="primaryAction"
            type="button"
            class="btn btn-square size-13 shrink-0 border-0 bg-base-200 hover:bg-base-300"
            aria-label="Baixar imagem"
            @click="handleDownload"
          >
            <Icon icon="download" :size="20" />
          </button>
          <button
            v-else
            type="button"
            class="btn btn-primary h-13 flex-1 gap-2 border-0 text-[0.9375rem] font-bold"
            @click="handleDownload"
          >
            <Icon icon="download" :size="18" />
            Baixar
          </button>
        </div>
      </template>

      <VerseImageViewer
        v-if="current"
        ref="viewerRef"
        :image="current"
        :alt="altText"
        :counter="counter"
        :has-many="hasMany"
        @previous="select(currentIndex - 1)"
        @next="select(currentIndex + 1)"
      />
    </div>
  </SharedModal>
</template>
