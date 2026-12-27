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

export function useCloseWatcher({ enabled, onClose }: CloseWatcherOptions) {
  onMounted(() => {
    watch(enabled, (isEnabled, _, onCleanup) => {
      const { CloseWatcher } = window
      if (!isEnabled || !CloseWatcher) return

      let watcher: InstanceType<typeof CloseWatcher> | null = null

      // The newest watcher closes first, so one created under an open <dialog> would close before it.
      const start = () => {
        if (watcher || document.querySelector('dialog[open]')) return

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
