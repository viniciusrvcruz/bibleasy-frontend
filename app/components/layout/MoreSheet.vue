<script setup lang="ts">
import { useMediaQuery } from '@vueuse/core'
import ThemeSelectorPopover from './header/ThemeSelectorPopover.vue'
import UserDropdown from './header/UserDropdown.vue'

const dialogRef = useTemplateRef<HTMLDialogElement>('dialogRef')
const themeSelectorPopoverRef = useTemplateRef('themeSelectorPopoverRef')
const userDropdownRef = useTemplateRef('userDropdownRef')
const isOpen = ref(false)
const pageScrollY = ref(0)

const open = () => {
  pageScrollY.value = window.scrollY
  dialogRef.value?.showModal()
  isOpen.value = true
}

const close = () => {
  dialogRef.value?.close()
}

// The dialog is hidden on lg+, but while open it would still block the page.
// rem, like Tailwind's lg: px would drift from lg:hidden when the browser font size isn't 16px.
const isLargeScreen = useMediaQuery('(min-width: 64rem)')
watch(isLargeScreen, (large) => {
  if (large) close()
})

defineExpose({
  open,
  isOpen: readonly(isOpen),
})
</script>

<template>
  <dialog
    ref="dialogRef"
    class="modal modal-bottom lg:hidden"
    aria-labelledby="more-menu-title"
    @close="isOpen = false"
  >
    <div class="modal-box rounded-t-sheet bg-ground p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] tablet:mx-auto tablet:mb-[calc(1rem+env(safe-area-inset-bottom))] tablet:max-w-md tablet:rounded-sheet tablet:pb-3">
      <div class="flex items-center justify-between gap-2 p-2">
        <h2 id="more-menu-title" class="flex items-center gap-2.5 text-xl font-extrabold tracking-tight">
          <SharedLogoMark class="size-8" />
          Bibleasy
        </h2>
        <button
          type="button"
          class="btn btn-square border-0 bg-base-100 hover:bg-base-200"
          aria-label="Fechar menu"
          @click="close"
        >
          <Icon icon="close" :size="20" />
        </button>
      </div>

      <div class="mt-2 flex flex-col gap-1 rounded-group bg-base-100 p-1">
        <button
          type="button"
          class="flex h-14 w-full cursor-pointer items-center gap-3 rounded-control px-4 text-left font-semibold transition-colors hover:bg-base-200"
          aria-haspopup="true"
          @click="themeSelectorPopoverRef?.toggle($event)"
        >
          <Icon icon="palette" :size="20" />
          <span class="flex-1">Tema</span>
          <Icon icon="chevron_right" :size="18" class="text-base-content/50" />
        </button>
        <button
          type="button"
          class="flex h-14 w-full cursor-pointer items-center gap-3 rounded-control px-4 text-left font-semibold transition-colors hover:bg-base-200"
          aria-haspopup="true"
          @click="userDropdownRef?.toggle($event)"
        >
          <Icon icon="user" :size="20" />
          <span class="flex-1">
            Conta
            <span class="block text-xs font-medium text-base-content/60">Convidado</span>
          </span>
          <Icon icon="chevron_right" :size="18" class="text-base-content/50" />
        </button>
      </div>

      <div class="p-3 pt-5 text-sm text-base-content/70">
        <SharedSocialLinks
          class="flex-col items-start! justify-start! gap-2"
          remove-separators
          :icon-size="18"
        />
      </div>
    </div>

    <form method="dialog" class="modal-backdrop">
      <button aria-label="Fechar">close</button>
    </form>

    <!--
      Inside the dialog: on <body> the popovers would be inert and behind it.
      PrimeVue adds the page scroll to their position, but the dialog is fixed, so it is taken back here.
    -->
    <div v-if="isOpen" class="absolute left-0 w-full" :style="{ top: `${-pageScrollY}px` }">
      <ThemeSelectorPopover ref="themeSelectorPopoverRef" append-to="self" />
      <UserDropdown ref="userDropdownRef" append-to="self" />
    </div>
  </dialog>
</template>
