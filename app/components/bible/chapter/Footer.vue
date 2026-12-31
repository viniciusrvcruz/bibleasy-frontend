<script setup lang="ts">
const supportModal = useSupportModal()
</script>

<template>
  <footer class="pb-8 text-center text-sm text-base-content/80 max-w-4xl mx-auto">
    <p class="mb-3">
      O Bibleasy existe para que a leitura da Bíblia faça parte do seu dia.
    </p>
    <div class="py-2 px-4 inline-block">
      <p class="text-sm text-base-content/80 text-center">
        <Icon icon="info" :size="16" class="text-base-content/70 inline-block align-text-bottom mr-1 icon-info" />
        Encontrou algum problema de tradução ou erro no texto?
        <button
          type="button"
          class="underline font-medium transition-colors ml-1 cursor-pointer"
          @click="supportModal.open"
        >
          Reporte aqui
        </button>
      </p>
    </div>
  </footer>
</template>

<style scoped>
.icon-info {
  vertical-align: -0.180em;
}
</style>