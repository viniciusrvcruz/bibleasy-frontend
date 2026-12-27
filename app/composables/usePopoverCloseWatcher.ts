import { useEventListener } from '@vueuse/core'
import { useCloseWatcher } from '~/composables/useCloseWatcher'

interface PopoverCloseWatcherOptions {
  isOpen: () => boolean
  onClose: () => void
}

export function usePopoverCloseWatcher({ isOpen, onClose }: PopoverCloseWatcherOptions) {
  useCloseWatcher({ enabled: isOpen, onClose })

  // Captured to run before PrimeVue: if it closed first, the browser would also close what is behind.
  useEventListener(() => isOpen() ? document : null, 'keydown', (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || document.querySelector('dialog[open]')) return

    event.preventDefault()
    // PrimeVue checks `event.code`, so it misses an Escape remapped to another key, like CapsLock.
    onClose()
  }, { capture: true })
}
