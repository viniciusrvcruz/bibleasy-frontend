export default defineNuxtPlugin(() => {
  const colorMode = useColorMode()
  const themeColor = ref('#ffffff')

  function syncFromCss() {
    const colorBase = getComputedStyle(document.documentElement)
      // The app header sits on the page ground, so the browser chrome matches it.
      .getPropertyValue('--app-ground')
      .trim()

    themeColor.value = colorBase || '#ffffff'
  }

  useHead({
    meta: [{ name: 'theme-color', content: themeColor }],
  })

  watch(
    () => colorMode.value,
    syncFromCss,
    { immediate: true }
  )
})
