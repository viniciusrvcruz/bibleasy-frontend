<script setup lang="ts">
import { ref } from 'vue';

const themeGroups = [
  {
    title: 'Temas claros',
    themes: [
      'light', 'retro', 'cupcake', 'bumblebee', 'emerald', 'corporate',
      'valentine', 'garden', 'aqua', 'lofi', 'pastel', 'fantasy',
      'wireframe', 'cmyk', 'autumn', 'acid', 'lemonade', 'winter',
      'nord', 'cyberpunk',
    ],
  },
  {
    title: 'Temas escuros',
    themes: [
      'dark', 'synthwave', 'halloween', 'forest',
      'black', 'luxury', 'dracula', 'business',
      'night', 'coffee', 'dim', 'sunset',
    ],
  },
]

const colorMode = useColorMode()

const popover = ref()

const setTheme = (theme: string) => {
  document.documentElement.setAttribute('data-theme', theme)
  colorMode.preference = theme

  popover.value.hide()
}

const toggle = (event: Event) => {
  popover.value.toggle(event)
}

defineExpose({
  toggle,
})
</script>

<template>
  <Popover ref="popover">
    <div class="max-h-96 overflow-y-auto">
      <div class="grid grid-cols-2 gap-3">
        <div v-for="group in themeGroups" :key="group.title">
          <h3 class="text-sm font-bold mb-2 text-base-content/70">
            {{ group.title }}
          </h3>

          <div class="flex flex-col gap-2">
            <button
              v-for="theme in group.themes"
              :key="theme"
              type="button"
              :data-theme="theme"
              class="btn btn-sm justify-between gap-2 border-0 bg-base-100 text-base-content hover:bg-base-200"
              :aria-label="`Tema ${theme}`"
              :aria-pressed="colorMode.preference === theme"
              @click="setTheme(theme)"
            >
              <span class="flex items-center gap-1" aria-hidden="true">
                <Icon icon="letter_case" class="text-base-content" :size="18" />
                <span class="size-3 rounded-full bg-primary" />
                <span class="size-3 rounded-full bg-secondary" />
                <span class="size-3 rounded-full bg-accent" />
              </span>
              <Icon
                v-if="colorMode.preference === theme"
                icon="check"
                :size="18"
              />
            </button>
          </div>
        </div>
      </div>
    </div>
  </Popover>
</template>

