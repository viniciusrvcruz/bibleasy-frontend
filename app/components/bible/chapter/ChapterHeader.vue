<script setup lang="ts">
import type { Version } from '~/types/version/Version.type'
import { useFullscreen } from '~/composables/bible/useBibleFullscreen'
import { useVerseSelectorContext } from '~/composables/bible/useVerseSelectorContext'

defineProps<{
  bookName: string
  chapterNumber: number
}>()

const emit = defineEmits<{
  'version-select': [version: Version]
}>()

const fontSize = defineModel<number>('fontSize', { required: true })
const lineHeight = defineModel<number>('lineHeight', { required: true })
const fontFamily = defineModel<string>('fontFamily', { required: true })

const versionStore = useVersionStore()
const { isFullscreen, toggle } = useFullscreen()
const { openVerseSelector } = useVerseSelectorContext()
const historyModalRef = ref()
const versionModalRef = ref()
const shouldAnimate = ref(false)

const fullscreenLabel = computed(() => isFullscreen.value ? 'Sair da tela cheia' : 'Tela cheia')

const handleVersionSelect = (version: Version) => {
  emit('version-select', version)
}

watch(isFullscreen, (newValue, oldValue) => {
  if (newValue && !oldValue) {
    shouldAnimate.value = true
  }
})
</script>

<template>
  <!-- Fullscreen exit button (outside header when in fullscreen) -->
  <div v-if="isFullscreen" class="sticky top-0 z-2">
    <button
      v-tooltip.bottom="fullscreenLabel"
      class="btn btn-square absolute top-2 z-3 right-2 border-0 bg-base-200 hover:bg-base-300 lg:right-4 transition-transform duration-300 ease-in-out"
      :class="{'animate-pulse-scale': shouldAnimate}"
      :aria-label="fullscreenLabel"
      @click="toggle"
    >
      <Icon icon="fullscreen_exit" :size="20" />
      <span class="sr-only">
        {{ fullscreenLabel }}
      </span>
    </button>
    <!-- Medium screens have no chapter dock, so fullscreen needs its own way to the verse selector -->
    <button
      type="button"
      class="btn absolute top-2 left-2 z-3 hidden gap-1.5 border-0 bg-base-200 px-3 font-display font-bold hover:bg-base-300 tablet:flex lg:hidden"
      aria-label="Selecionar versículo"
      @click="openVerseSelector"
    >
      {{ bookName }} {{ chapterNumber }}
      <Icon icon="chevron_down" :size="18" class="text-base-content/60" />
    </button>
    <div class="hidden px-6 py-2 bg-base-100 sticky top-0 z-2 lg:block">
      <span class="font-display text-sm font-bold text-base-content/70">
        {{ bookName }} {{ chapterNumber }}
      </span>
    </div>
  </div>

  <div v-else class="flex items-center gap-2 p-2 bg-base-100 sticky top-0 z-2 hide-on-scroll-chapter-header transition-transform duration-300 ease-out motion-reduce:transition-none">
    <span class="hidden px-3 font-display font-bold text-lg lg:inline">
      {{ bookName }} {{ chapterNumber }}
    </span>

    <button
      type="button"
      class="btn hidden h-13 gap-1.5 rounded-group border-0 bg-base-200 px-4 font-display text-lg font-bold hover:bg-base-300 tablet:flex lg:hidden"
      aria-label="Selecionar versículo"
      @click="openVerseSelector"
    >
      {{ bookName }} {{ chapterNumber }}
      <Icon icon="chevron_down" :size="18" class="text-base-content/60" />
    </button>

    <div class="ms-auto flex items-center gap-2">
      <!-- Tooltips on top: the dropdowns open below in the top layer, above any tooltip -->
      <div class="flex gap-0.5 rounded-group bg-base-200 p-1">
        <button
          v-tooltip.top="'Histórico de versículos'"
          type="button"
          class="btn btn-square btn-ghost border-0 hover:bg-base-300"
          aria-label="Abrir histórico de versículos"
          @click="historyModalRef?.open()"
        >
          <Icon icon="history" :size="20" />
          <span class="sr-only">Histórico de versículos</span>
        </button>

        <BibleChapterFontConfigDropdown
          v-model:font-size="fontSize"
          v-model:line-height="lineHeight"
          v-model:font-family="fontFamily"
        />

        <BibleChapterMoreMenuDropdown />
      </div>

      <button
        v-tooltip.top="'Selecionar versão'"
        type="button"
        class="btn h-13 gap-2 rounded-group border-0 bg-base-200 px-4 hover:bg-base-300"
        aria-label="Selecionar versão da Bíblia"
        @click="versionModalRef?.open()"
      >
        <Icon icon="globe" :size="18" />
        <span class="font-extrabold">
          {{ versionStore.currentVersion?.abbreviation ?? '-' }}
        </span>
        <span class="sr-only">
          Versão atual: {{ versionStore.currentVersion?.abbreviation ?? '-' }}
        </span>
      </button>
    </div>
  </div>

  <BibleChapterHistoryModal ref="historyModalRef" />
  <BibleChapterVersionModal
    ref="versionModalRef"
    @select="handleVersionSelect"
  />
</template>

<style scoped>
@keyframes chapter-header-pulse-scale {
  0%, 100% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.25);
  }
}

.animate-pulse-scale {
  animation: chapter-header-pulse-scale .5s ease-in-out 1;
}
</style>
