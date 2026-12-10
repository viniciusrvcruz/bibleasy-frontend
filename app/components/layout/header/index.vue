<script setup lang="ts">
import ThemeSelectorPopover from './ThemeSelectorPopover.vue'
import UserDropdown from './UserDropdown.vue'
import HelpDropdown from './HelpDropdown.vue'
import { useMainNavigation } from '~/composables/useMainNavigation'

const themeSelectorPopoverRef = useTemplateRef('themeSelectorPopoverRef')
const userDropdownRef = useTemplateRef('userDropdownRef')
const helpDropdownRef = useTemplateRef('helpDropdownRef')
const { lastChapterUrl, isHomeActive, isBibleActive } = useMainNavigation()
</script>

<template>
  <!-- lg+ only: below lg the menu is the bottom bar (LayoutBottomNav) -->
  <div class="hidden sticky top-0 z-20 hide-on-scroll-app-header transition-transform duration-300 ease-out motion-reduce:transition-none lg:block">
    <div class="h-header w-full flex items-center gap-3 bg-ground px-6">
      <RouterLink
        to="/"
        class="flex items-center gap-2.5 me-2 rounded-control"
        aria-label="Bibleasy, página inicial"
      >
        <SharedLogoMark class="size-8" />
        <span class="font-display text-[1.375rem] font-extrabold tracking-tight">Bibleasy</span>
      </RouterLink>

      <nav class="flex gap-1 rounded-group bg-base-100 p-1" aria-label="Navegação principal">
        <RouterLink
          to="/"
          class="flex h-10 items-center rounded-control px-4 text-[0.9375rem] font-semibold transition-colors"
          :class="isHomeActive ? 'bg-base-300 text-base-content' : 'text-base-content/70 hover:bg-base-200 hover:text-base-content'"
          :aria-current="isHomeActive ? 'page' : undefined"
        >
          Início
        </RouterLink>
        <RouterLink
          :to="lastChapterUrl"
          class="flex h-10 items-center gap-2 rounded-control px-4 text-[0.9375rem] font-semibold transition-colors"
          :class="isBibleActive ? 'bg-base-300 text-base-content' : 'text-base-content/70 hover:bg-base-200 hover:text-base-content'"
          :aria-current="isBibleActive ? 'page' : undefined"
        >
          <Icon icon="book_open" :size="18" />
          Bíblia
        </RouterLink>
      </nav>

      <div class="flex-1" />

      <p class="flex items-center gap-2.5 text-sm font-medium text-base-content/70">
        <kbd class="kbd kbd-sm border-0 bg-base-100 font-sans font-bold text-base-content" aria-hidden="true">A</kbd>
        Pressione qualquer letra para pesquisar
      </p>

      <div class="flex-1" />

      <div class="flex items-center gap-2">
        <button
          v-tooltip.bottom="'Ajuda'"
          type="button"
          class="btn btn-square border-0 bg-base-100 hover:bg-base-200"
          aria-label="Ajuda"
          @click="helpDropdownRef?.toggle"
        >
          <Icon icon="circle_question" :size="20" />
        </button>
        <button
          v-tooltip.bottom="'Temas'"
          type="button"
          class="btn btn-square border-0 bg-base-100 hover:bg-base-200"
          aria-label="Selecionar tema"
          @click="themeSelectorPopoverRef?.toggle"
        >
          <Icon icon="palette" :size="20" />
        </button>
        <button
          type="button"
          class="btn btn-square btn-neutral border-0"
          aria-label="Menu do usuário"
          @click="userDropdownRef?.toggle"
        >
          <Icon icon="user" :size="20" />
        </button>
      </div>
    </div>

    <ThemeSelectorPopover ref="themeSelectorPopoverRef" />
    <UserDropdown ref="userDropdownRef" />
    <HelpDropdown ref="helpDropdownRef" />
  </div>
</template>
