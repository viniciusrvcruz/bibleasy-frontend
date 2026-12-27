<script setup lang="ts">
import { useMediaQuery } from '@vueuse/core'
import { useCloseWatcher } from '~/composables/useCloseWatcher'
import ThemeSelectorPopover from './header/ThemeSelectorPopover.vue'
import UserDropdown from './header/UserDropdown.vue'

// A DaisyUI checkbox modal (not <dialog>): isModalOpen() finds it by .modal-toggle.
const MORE_MENU_TOGGLE_ID = 'more_menu_modal'
const isOpen = ref(false)
const closeButtonRef = useTemplateRef<HTMLButtonElement>('closeButtonRef')
const themeSelectorPopoverRef = useTemplateRef('themeSelectorPopoverRef')
const userDropdownRef = useTemplateRef('userDropdownRef')

let returnFocusTo: HTMLElement | null = null

const open = () => {
  returnFocusTo = document.activeElement instanceof HTMLElement ? document.activeElement : null
  isOpen.value = true
  nextTick(() => closeButtonRef.value?.focus())
}

const close = () => {
  isOpen.value = false
}

useCloseWatcher({
  enabled: () => isOpen.value,
  onClose: close,
})

const onEscape = (event: KeyboardEvent) => {
  if (event.defaultPrevented) return

  event.preventDefault()
  close()
}

// The sheet is hidden on lg+, but a checked toggle would come back on shrinking
// and keep isModalOpen() blocking the keyboard shortcuts.
const isLargeScreen = useMediaQuery('(min-width: 1024px)')
watch(isLargeScreen, (large) => {
  if (large) close()
})

// Closing by the backdrop flips the checkbox directly, so focus is restored here.
watch(isOpen, (opened) => {
  if (opened) return
  returnFocusTo?.focus()
  returnFocusTo = null
})

defineExpose({
  open,
  isOpen: readonly(isOpen),
})
</script>

<template>
  <input
    :id="MORE_MENU_TOGGLE_ID"
    v-model="isOpen"
    type="checkbox"
    class="modal-toggle"
    tabindex="-1"
    aria-hidden="true"
  />

  <div
    class="modal modal-bottom lg:hidden"
    role="dialog"
    aria-labelledby="more-menu-title"
    :aria-modal="isOpen"
    @keydown.esc="onEscape"
  >
    <div class="modal-box rounded-t-sheet bg-ground p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] tablet:mx-auto tablet:mb-[calc(1rem+env(safe-area-inset-bottom))] tablet:max-w-md tablet:rounded-sheet tablet:pb-3">
      <div class="flex items-center justify-between gap-2 p-2">
        <h2 id="more-menu-title" class="flex items-center gap-2.5 text-xl font-extrabold tracking-tight">
          <SharedLogoMark class="size-8" />
          Bibleasy
        </h2>
        <button
          ref="closeButtonRef"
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

    <label :for="MORE_MENU_TOGGLE_ID" class="modal-backdrop">Fechar</label>
  </div>

  <ThemeSelectorPopover ref="themeSelectorPopoverRef" />
  <UserDropdown ref="userDropdownRef" />
</template>
