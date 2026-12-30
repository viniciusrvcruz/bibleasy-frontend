import { useEventListener } from '@vueuse/core'
import { isDialogOpenOver, useCloseWatcher } from '~/composables/useCloseWatcher'

interface PopoverCloseWatcherOptions {
  isOpen: () => boolean
  onClose: () => void
}

export function usePopoverCloseWatcher({ isOpen, onClose }: PopoverCloseWatcherOptions) {
  const instance = getCurrentInstance()

  useCloseWatcher({ enabled: isOpen, onClose })

  // Captured to run before PrimeVue: if it closed first, the browser would also close what is behind.
  useEventListener(() => isOpen() ? document : null, 'keydown', (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || isDialogOpenOver(instance?.proxy?.$el)) return

    event.preventDefault()
    // PrimeVue checks `event.code`, so it misses an Escape remapped to another key, like CapsLock.
    onClose()
  }, { capture: true })
}
