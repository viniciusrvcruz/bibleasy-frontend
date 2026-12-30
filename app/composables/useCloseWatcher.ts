declare global {
  interface Window {
    // Missing in Safari and in TypeScript's DOM types.
    CloseWatcher?: new () => EventTarget & { destroy: () => void }
  }
}

interface CloseWatcherOptions {
  enabled: () => boolean
  onClose: () => void
}

/** A dialog that contains the element is behind it, not over it. */
export function isDialogOpenOver(element: Node | null | undefined): boolean {
  return Array.from(document.querySelectorAll('dialog[open]'))
    .some(dialog => !element || !dialog.contains(element))
}

export function useCloseWatcher({ enabled, onClose }: CloseWatcherOptions) {
  const instance = getCurrentInstance()

  onMounted(() => {
    watch(enabled, (isEnabled, _, onCleanup) => {
      const { CloseWatcher } = window
      if (!isEnabled || !CloseWatcher) return

      let watcher: InstanceType<typeof CloseWatcher> | null = null

      // The newest watcher closes first, so one created behind an open <dialog> would close before it.
      const start = () => {
        if (watcher || isDialogOpenOver(instance?.proxy?.$el)) return

        watcher = new CloseWatcher()
        watcher.addEventListener('close', onClose)
      }

      start()
      // Captured because a dialog's `close` does not bubble.
      document.addEventListener('close', start, true)
      onCleanup(() => {
        document.removeEventListener('close', start, true)
        watcher?.destroy()
      })
    }, { immediate: true })
  })
}
