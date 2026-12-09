<script setup lang="ts">
import {
  FONT_SIZE_SCALE,
  LINE_HEIGHT_SCALE,
  isAtScaleMax,
  isAtScaleMin,
  isDefaultTypography,
  snapToScale,
  stepOnScale,
} from '~/utils/bible/readerTypography'

const fontFamilies = [
  { label: 'Sans Serif', value: 'font-sans' },
  { label: 'Serif', value: 'font-serif' },
  { label: 'Mono', value: 'font-mono' },
  { label: 'Arial', value: 'font-arial' },
]

const selectedFontSize = defineModel<number>('fontSize', { required: true })
const selectedLineHeight = defineModel<number>('lineHeight', { required: true })
const selectedFontFamily = defineModel<string | null>('fontFamily', { required: true })

const isMinFontSize = computed(() => isAtScaleMin(selectedFontSize.value, FONT_SIZE_SCALE))
const isMaxFontSize = computed(() => isAtScaleMax(selectedFontSize.value, FONT_SIZE_SCALE))
const isMinLineHeight = computed(() => isAtScaleMin(selectedLineHeight.value, LINE_HEIGHT_SCALE))
const isMaxLineHeight = computed(() => isAtScaleMax(selectedLineHeight.value, LINE_HEIGHT_SCALE))
const isDefault = computed(() => isDefaultTypography(selectedFontSize.value, selectedLineHeight.value))

const changeFontSize = (direction: 1 | -1) => {
  selectedFontSize.value = stepOnScale(selectedFontSize.value, FONT_SIZE_SCALE, direction)
}

const changeLineHeight = (direction: 1 | -1) => {
  selectedLineHeight.value = stepOnScale(selectedLineHeight.value, LINE_HEIGHT_SCALE, direction)
}

const rangeValue = (event: Event) => Number((event.target as HTMLInputElement).value)

const onFontSizeInput = (event: Event) => {
  selectedFontSize.value = snapToScale(rangeValue(event), FONT_SIZE_SCALE)
}

const onLineHeightInput = (event: Event) => {
  selectedLineHeight.value = snapToScale(rangeValue(event), LINE_HEIGHT_SCALE)
}

const resetTypography = () => {
  selectedFontSize.value = FONT_SIZE_SCALE.default
  selectedLineHeight.value = LINE_HEIGHT_SCALE.default
}

const setFontFamily = (fontValue: string) => {
  selectedFontFamily.value = fontValue
}
</script>

<template>
  <div>
    <button
      v-tooltip.bottom="'Configurações de texto'"
      type="button"
      class="btn btn-square btn-ghost border-0 hover:bg-base-300"
      aria-label="Configurações de texto"
      popovertarget="font-config-popover"
      :style="{ anchorName: '--font-config-anchor' }"
    >
      <Icon icon="letter_case" :size="20" />
      <span class="sr-only">Configurações de texto</span>
    </button>

    <div
      id="font-config-popover"
      popover="auto"
      class="dropdown menu bg-base-200 rounded-box w-64 p-4 shadow-xl text-base-content m-0 top-0.75!"
      :style="{ positionAnchor: '--font-config-anchor', inset: 'auto', positionArea: 'bottom' }"
    >
      <div class="flex items-center justify-between gap-2 mb-4">
        <h3 class="font-bold text-lg">
          Configurações de Texto
        </h3>
        <!-- Not v-tooltip: PrimeVue mounts it on <body>, behind the popover's top layer -->
        <div
          class="reset-tooltip tooltip tooltip-bottom shrink-0"
          :class="{ invisible: isDefault }"
          data-tip="Restaurar padrão"
          data-testid="reset-typography"
        >
          <button
            type="button"
            class="btn btn-ghost btn-xs btn-square"
            aria-label="Restaurar tamanho e espaçamento padrão"
            @click="resetTypography"
          >
            <Icon icon="reset" :size="16" />
          </button>
        </div>
      </div>

      <div class="mb-4">
        <label for="font-size-range" class="label">
          <span class="label-text font-semibold">
            Tamanho da Fonte
          </span>
        </label>
        <div class="flex items-center gap-2">
          <button
            type="button"
            class="btn btn-ghost btn-sm btn-square text-sm"
            :class="{ 'opacity-45': isMinFontSize }"
            aria-label="Diminuir tamanho da fonte"
            :aria-disabled="isMinFontSize"
            @click="changeFontSize(-1)"
          >
            A-
          </button>
          <input
            id="font-size-range"
            type="range"
            class="range range-xs flex-1"
            :min="FONT_SIZE_SCALE.min"
            :max="FONT_SIZE_SCALE.max"
            :step="FONT_SIZE_SCALE.step"
            :value="selectedFontSize"
            @input="onFontSizeInput"
          >
          <button
            type="button"
            class="btn btn-ghost btn-sm btn-square text-lg font-semibold"
            :class="{ 'opacity-45': isMaxFontSize }"
            aria-label="Aumentar tamanho da fonte"
            :aria-disabled="isMaxFontSize"
            @click="changeFontSize(1)"
          >
            A+
          </button>
        </div>
      </div>

      <div class="mb-4">
        <label for="line-height-range" class="label">
          <span class="label-text font-semibold">
            Espaçamento entre Linhas
          </span>
        </label>
        <div class="flex items-center gap-2">
          <button
            type="button"
            class="btn btn-ghost btn-sm btn-square"
            :class="{ 'opacity-45': isMinLineHeight }"
            aria-label="Diminuir espaçamento entre linhas"
            :aria-disabled="isMinLineHeight"
            @click="changeLineHeight(-1)"
          >
            <Icon icon="line_height_decrease" :size="18" />
          </button>
          <input
            id="line-height-range"
            type="range"
            class="range range-xs flex-1"
            :min="LINE_HEIGHT_SCALE.min"
            :max="LINE_HEIGHT_SCALE.max"
            :step="LINE_HEIGHT_SCALE.step"
            :value="selectedLineHeight"
            @input="onLineHeightInput"
          >
          <button
            type="button"
            class="btn btn-ghost btn-sm btn-square"
            :class="{ 'opacity-45': isMaxLineHeight }"
            aria-label="Aumentar espaçamento entre linhas"
            :aria-disabled="isMaxLineHeight"
            @click="changeLineHeight(1)"
          >
            <Icon icon="line_height_increase" :size="18" />
          </button>
        </div>
      </div>

      <!-- Font family selection -->
      <div>
        <label class="label">
          <span class="label-text font-semibold">
            Fonte
          </span>
        </label>
        <div class="grid grid-cols-2 gap-2">
          <button
            v-for="font in fontFamilies"
            :key="font.value"
            class="btn btn-sm justify-start border-0 bg-base-100 hover:bg-base-300"
            :class="{
              'bg-base-300 ring-2 ring-inset ring-primary': selectedFontFamily === font.value
            }"
            @click="setFontFamily(font.value)"
          >
            <span :class="font.value">{{ font.label }}</span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Centered, the bubble overflows the popover's right edge and gets clipped */
.reset-tooltip[data-tip]::before {
  inset: var(--tt-off) 0 auto auto;
  transform: translateY(var(--tt-pos, -0.25rem));
}
</style>
