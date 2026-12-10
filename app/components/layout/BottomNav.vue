<script setup lang="ts">
import HelpDropdown from './header/HelpDropdown.vue'
import MoreSheet from './MoreSheet.vue'
import { useMainNavigation } from '~/composables/useMainNavigation'

const { lastChapterUrl, isHomeActive, isBibleActive, isHelpActive } = useMainNavigation()

const helpDropdownRef = useTemplateRef('helpDropdownRef')
const moreSheetRef = useTemplateRef('moreSheetRef')

const itemClass = (active: boolean) => [
  'flex h-14 flex-1 cursor-pointer flex-col items-center justify-center gap-1 rounded-control text-xs font-semibold transition-colors tablet:w-20 tablet:flex-none',
  active
    ? 'bg-base-300 text-base-content'
    : 'text-base-content/70 hover:bg-base-300/60 hover:text-base-content',
]
</script>

<template>
  <!--
    App-style menu below lg (the top header takes over from lg up).
    Phones: glued to the bottom edge. Medium screens: floats, as wide as its buttons.
    In the reader it slides away with hide-on-scroll (.hide-on-scroll-bottom-nav).
  -->
  <nav
    class="hide-on-scroll-bottom-nav fixed inset-x-0 bottom-0 z-20 flex gap-1 bg-base-200 p-1 pb-[calc(0.25rem+env(safe-area-inset-bottom))] transition-transform duration-300 ease-out motion-reduce:transition-none tablet:bottom-[calc(1rem+env(safe-area-inset-bottom))] tablet:mx-auto tablet:w-fit tablet:rounded-group tablet:pb-1 tablet:shadow-[0_12px_32px_-8px_rgb(0_0_0/0.45)] lg:hidden"
    aria-label="Navegação principal"
  >
    <RouterLink
      to="/"
      :class="itemClass(isHomeActive)"
      :aria-current="isHomeActive ? 'page' : undefined"
    >
      <Icon icon="home" :size="22" />
      Início
    </RouterLink>

    <RouterLink
      :to="lastChapterUrl"
      :class="itemClass(isBibleActive)"
      :aria-current="isBibleActive ? 'page' : undefined"
    >
      <Icon icon="book_open" :size="22" />
      Bíblia
    </RouterLink>

    <!-- Same menu as the header's help button: feedback + help center -->
    <button
      type="button"
      :class="itemClass(isHelpActive)"
      aria-haspopup="true"
      @click="helpDropdownRef?.toggle($event)"
    >
      <Icon icon="circle_question" :size="22" />
      Ajuda
    </button>

    <button
      type="button"
      :class="itemClass(false)"
      aria-haspopup="dialog"
      :aria-expanded="moreSheetRef?.isOpen ?? false"
      @click="moreSheetRef?.open()"
    >
      <Icon icon="menu" :size="22" />
      Mais
    </button>
  </nav>

  <HelpDropdown ref="helpDropdownRef" />
  <MoreSheet ref="moreSheetRef" />
</template>
