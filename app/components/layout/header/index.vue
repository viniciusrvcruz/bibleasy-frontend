<script setup lang="ts">
import ThemeSelectorPopover from './ThemeSelectorPopover.vue'
import UserDropdown from './UserDropdown.vue'
import HelpDropdown from './HelpDropdown.vue'
import { isBibleRoutePath } from '~/utils/bible/chapterUrl'

const themeSelectorPopoverRef = useTemplateRef('themeSelectorPopoverRef')
const userDropdownRef = useTemplateRef('userDropdownRef')
const helpDropdownRef = useTemplateRef('helpDropdownRef')
const { lastChapterUrl } = useNavigateToBible()
const route = useRoute()

const isHomeActive = computed(() => route.path === '/')
const isBibleActive = computed(() => isBibleRoutePath(route.path))

const closeDrawer = () => {
  document.getElementById('drawer')?.click()
}

</script>

<template>
  <div class="drawer sticky top-0 z-20 hide-on-scroll-app-header transition-transform duration-300 ease-out motion-reduce:transition-none">
    <input
      id="drawer"
      type="checkbox"
      class="drawer-toggle"
      aria-label="Abrir ou fechar menu de navegação"
    />

    <div class="drawer-content flex flex-col">
      <div class="h-header w-full flex items-center gap-3 bg-ground px-3 lg:px-6">
        <label
          for="drawer"
          aria-label="Abrir menu de navegação"
          class="btn btn-square border-0 bg-base-100 hover:bg-base-200 lg:hidden"
        >
          <Icon icon="menu" :size="22" />
        </label>

        <RouterLink
          to="/"
          class="hidden items-center gap-2.5 me-2 rounded-control lg:flex"
          aria-label="Bibleasy, página inicial"
        >
          <SharedLogoMark class="size-8" />
          <span class="font-display text-[1.375rem] font-extrabold tracking-tight">Bibleasy</span>
        </RouterLink>

        <nav class="hidden gap-1 rounded-group bg-base-100 p-1 lg:flex" aria-label="Navegação principal">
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

        <p class="hidden items-center gap-2.5 text-sm font-medium text-base-content/70 sm:flex">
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
    </div>

    <div class="drawer-side">
      <label for="drawer" aria-label="Fechar menu de navegação" class="drawer-overlay" />
      <aside class="flex min-h-full w-72 flex-col bg-ground p-3 md:w-80">
        <div class="flex items-center justify-between gap-2 p-2">
          <RouterLink to="/" class="flex items-center gap-2.5 rounded-control" @click="closeDrawer">
            <SharedLogoMark class="size-8" />
            <span class="font-display text-xl font-extrabold tracking-tight">Bibleasy</span>
          </RouterLink>
          <label
            for="drawer"
            aria-label="Fechar menu de navegação"
            class="btn btn-square border-0 bg-base-100 hover:bg-base-200"
          >
            <Icon icon="close" :size="20" />
          </label>
        </div>

        <nav class="mt-3 flex flex-col gap-1 rounded-group bg-base-100 p-1" aria-label="Navegação principal">
          <RouterLink
            to="/"
            class="flex h-12 items-center gap-3 rounded-control px-4 font-semibold transition-colors"
            :class="isHomeActive ? 'bg-base-300' : 'hover:bg-base-200'"
            :aria-current="isHomeActive ? 'page' : undefined"
            @click="closeDrawer"
          >
            <Icon icon="home" :size="20" />
            Início
          </RouterLink>
          <RouterLink
            :to="lastChapterUrl"
            class="flex h-12 items-center gap-3 rounded-control px-4 font-semibold transition-colors"
            :class="isBibleActive ? 'bg-base-300' : 'hover:bg-base-200'"
            :aria-current="isBibleActive ? 'page' : undefined"
            @click="closeDrawer"
          >
            <Icon icon="book_open" :size="20" />
            Bíblia
          </RouterLink>
        </nav>

        <div class="flex-1" />

        <div class="p-3 text-sm text-base-content/70">
          <SharedSocialLinks
            class="flex-col items-start! justify-start! gap-2"
            remove-separators
            :icon-size="18"
          />
        </div>
      </aside>
    </div>

    <ThemeSelectorPopover ref="themeSelectorPopoverRef" />
    <UserDropdown ref="userDropdownRef" />
    <HelpDropdown ref="helpDropdownRef" />
  </div>
</template>
