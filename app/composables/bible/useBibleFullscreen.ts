const isFullscreen = ref(false)

/**
 * Puts the whole page in browser fullscreen (like F11). Must run inside a user
 * gesture. Where the API is missing (iPhone Safari) or the request is denied,
 * the in-app fullscreen layout still applies — that is the fallback.
 */
function enterDocumentFullscreen() {
  if (!import.meta.client || document.fullscreenElement) return

  const root = document.documentElement
  if (typeof root.requestFullscreen !== 'function') return

  root.requestFullscreen().catch(() => {})
}

function exitDocumentFullscreen() {
  if (!import.meta.client || !document.fullscreenElement) return

  document.exitFullscreen().catch(() => {})
}

/** The browser left fullscreen on its own (Esc, F11, system gesture): follow it. */
function onDocumentFullscreenChange() {
  if (!document.fullscreenElement) {
    isFullscreen.value = false
  }
}

export const useFullscreen = () => {
  const enable = () => {
    isFullscreen.value = true
    enterDocumentFullscreen()
  }

  const disable = () => {
    isFullscreen.value = false
    exitDocumentFullscreen()
  }

  const toggle = () => {
    if (isFullscreen.value) disable()
    else enable()
  }

  return {
    isFullscreen: readonly(isFullscreen),
    toggle,
    enable,
    disable,
  }
}

/**
 * Keeps the reader's fullscreen state in step with the browser's while the
 * reader is mounted. Call from the Bible page setup.
 */
export const useDocumentFullscreenSync = () => {
  onMounted(() => {
    document.addEventListener('fullscreenchange', onDocumentFullscreenChange)
  })

  onBeforeUnmount(() => {
    document.removeEventListener('fullscreenchange', onDocumentFullscreenChange)
  })
}
