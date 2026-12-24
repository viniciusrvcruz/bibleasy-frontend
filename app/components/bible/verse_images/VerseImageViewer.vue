<script setup lang="ts">
import type { VerseImage } from '~/types/verseImage/VerseImage.type'
import { useImageZoom } from '~/composables/bible/useImageZoom'

const props = defineProps<{
  image: VerseImage
  alt: string
  counter: string
  hasMany: boolean
}>()

const emit = defineEmits<{
  previous: []
  next: []
}>()

const dialogRef = useTemplateRef<HTMLDialogElement>('dialogRef')
const containerRef = useTemplateRef<HTMLElement>('containerRef')
const imageRef = useTemplateRef<HTMLElement>('imageRef')

const {
  isZoomed,
  isTouching,
  transform,
  toggle,
  reset,
  hasMoved,
  onWheel,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onImageClick,
} = useImageZoom(containerRef, imageRef)

const isOpen = ref(false)

let opener: HTMLElement | null = null

const open = () => {
  opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
  reset()
  isOpen.value = true
  dialogRef.value?.showModal()
}

const close = () => {
  dialogRef.value?.close()
}

const handleBackdropClick = () => {
  if (!hasMoved()) close()
}

const handleClose = () => {
  isOpen.value = false
  reset()
  opener?.focus()
  opener = null
}

watch(() => props.image.id, reset)

defineExpose({
  open,
  close,
} satisfies SharedModalExposed)
</script>

<template>
  <dialog
    ref="dialogRef"
    class="m-0 h-dvh max-h-none w-dvw max-w-none overflow-hidden bg-black/70 p-0 text-white backdrop-blur-md"
    aria-label="Imagem em tela cheia"
    @close="handleClose"
  >
    <div class="flex h-full flex-col">
      <div class="z-10 flex shrink-0 items-center justify-end gap-2 px-3 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <button
          type="button"
          class="btn btn-square border-0 bg-base-100/90 hover:bg-base-100"
          :aria-label="isZoomed ? 'Reduzir imagem' : 'Ampliar imagem'"
          @click="toggle()"
        >
          <Icon :icon="isZoomed ? 'zoom_out' : 'zoom_in'" :size="20" />
        </button>
        <button
          type="button"
          class="btn btn-square border-0 bg-base-100/90 hover:bg-base-100"
          aria-label="Fechar tela cheia"
          @click="close"
        >
          <Icon icon="close" :size="20" />
        </button>
      </div>

      <div
        ref="containerRef"
        class="relative min-h-0 flex-1 touch-none"
        @wheel.prevent="onWheel"
        @pointerdown="onPointerDown"
        @pointermove="onPointerMove"
        @pointerup="onPointerUp"
        @pointercancel="onPointerUp"
        @click.self="handleBackdropClick"
      >
        <img
          v-if="isOpen"
          :key="image.id"
          ref="imageRef"
          :src="image.urls.full"
          :alt="alt"
          draggable="false"
          class="absolute inset-0 m-auto max-h-full max-w-full select-none"
          :class="[
            isZoomed ? 'cursor-zoom-out' : 'cursor-zoom-in',
            { 'transition-transform duration-150 ease-out motion-reduce:transition-none': !isTouching },
          ]"
          :style="{ transform }"
          @click="onImageClick"
        >
      </div>

      <div class="z-10 grid shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-3 px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div
          v-if="hasMany"
          class="col-start-2 flex items-center gap-4"
        >
          <button
            type="button"
            class="btn btn-square border-0 bg-base-100/90 hover:bg-base-100"
            aria-label="Imagem anterior"
            @click="emit('previous')"
          >
            <Icon icon="chevron_left" :size="20" />
          </button>
          <span class="min-w-14 rounded-chip bg-base-100/90 px-2.5 py-1 text-center text-sm font-bold text-base-content">{{ counter }}</span>
          <button
            type="button"
            class="btn btn-square border-0 bg-base-100/90 hover:bg-base-100"
            aria-label="Próxima imagem"
            @click="emit('next')"
          >
            <Icon icon="chevron_right" :size="20" />
          </button>
        </div>
        <p
          v-if="image.attribution"
          class="col-start-3 justify-self-end rounded-chip bg-base-100/90 px-2.5 py-1 text-right text-xs text-base-content"
        >
          {{ image.attribution }}
        </p>
      </div>
    </div>
  </dialog>
</template>
