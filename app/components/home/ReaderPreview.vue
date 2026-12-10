<script setup lang="ts">
const versionStore = useVersionStore()

const books = ['Mateus', 'Marcos', 'Lucas', 'João', 'Atos', 'Romanos', '1 Coríntios', '2 Coríntios', 'Gálatas', 'Efésios', 'Filipenses']

const verses = [
  'No princípio era o Verbo, e o Verbo estava com Deus, e o Verbo era Deus.',
  'Ele estava no princípio com Deus.',
  'Todas as coisas foram feitas por ele, e sem ele nada do que foi feito se fez.',
  'Nele estava a vida, e a vida era a luz dos homens.',
  'E a luz resplandece nas trevas, e as trevas não a compreenderam.',
  'Houve um homem enviado de Deus, cujo nome era João.',
  'Este veio para testemunho, para que testificasse da luz, para que todos cressem por ele.',
  'Não era ele a luz, mas para que testificasse da luz.',
  'Ali estava a luz verdadeira, que alumia a todo o homem que vem ao mundo.',
]

// A verse highlighted with one of the reader's own marking colors.
const HIGHLIGHTED_VERSE = 4
const HIGHLIGHT_COLOR = '#FFC37A'
const highlightTextClass = getContrastTextColor(HIGHLIGHT_COLOR)
// Verse after which the reader shows a reference (note) button.
const REFERENCE_AFTER_VERSE = 2
</script>

<template>
  <!--
    A picture of the reader, not a screenshot: the reader's markup and classes at a
    real desktop size (1024×768), scaled down with zoom so every size and gap keeps
    its proportion. Decorative only: hidden from assistive tech and never interactive.
  -->
  <div
    class="pointer-events-none aspect-[4/3] w-full select-none overflow-hidden rounded-sheet ring-1 ring-base-content/10"
    aria-hidden="true"
    inert
  >
    <div class="reader-preview-canvas flex h-[768px] w-[1024px] flex-col bg-ground text-base-content">
      <!-- App header -->
      <div class="flex h-16 shrink-0 items-center gap-3 px-6">
        <span class="me-2 flex items-center gap-2.5">
          <SharedLogoMark class="size-8" />
          <span class="font-display text-[1.375rem] font-extrabold tracking-tight">Bibleasy</span>
        </span>
        <span class="flex gap-1 rounded-group bg-base-100 p-1">
          <span class="flex h-10 items-center rounded-control px-4 text-[0.9375rem] font-semibold text-base-content/70">Início</span>
          <span class="flex h-10 items-center gap-2 rounded-control bg-base-300 px-4 text-[0.9375rem] font-semibold">
            <Icon icon="book_open" :size="18" />
            Bíblia
          </span>
        </span>
        <span class="flex-1" />
        <span class="flex items-center gap-2.5 text-sm font-medium text-base-content/70">
          <kbd class="kbd kbd-sm border-0 bg-base-100 font-sans font-bold text-base-content">A</kbd>
          Pressione qualquer letra para pesquisar
        </span>
        <span class="flex-1" />
        <span class="flex items-center gap-2">
          <span class="btn btn-square border-0 bg-base-100"><Icon icon="circle_question" :size="20" /></span>
          <span class="btn btn-square border-0 bg-base-100"><Icon icon="palette" :size="20" /></span>
          <span class="btn btn-square btn-neutral border-0"><Icon icon="user" :size="20" /></span>
        </span>
      </div>

      <div class="flex min-h-0 flex-1 gap-3 px-3 pb-3">
        <!-- Verse selector -->
        <div class="w-3/12 shrink-0 overflow-hidden rounded-sheet bg-base-100 p-5">
          <span class="input mb-2 h-12 w-full border-0 bg-base-200">
            <Icon icon="search" :size="20" class="text-base-content/60" />
            <span class="text-base-content/50">Pesquise um livro</span>
          </span>
          <div class="flex flex-col gap-1">
            <span
              v-for="book in books"
              :key="book"
              class="btn btn-ghost w-full justify-start text-[1.0625rem] font-medium"
              :class="{ 'btn-active': book === 'João' }"
            >
              {{ book }}
            </span>
          </div>
        </div>

        <!-- Reading sheet -->
        <div class="relative flex min-w-0 flex-1 flex-col overflow-hidden rounded-sheet bg-base-100">
          <div class="flex items-center gap-2 p-2">
            <span class="px-3 font-display text-lg font-bold">João 1</span>
            <span class="ms-auto flex items-center gap-2">
              <span class="flex gap-0.5 rounded-group bg-base-200 p-1">
                <span class="btn btn-square btn-ghost border-0"><Icon icon="history" :size="20" /></span>
                <span class="btn btn-square btn-ghost border-0"><Icon icon="letter_case" :size="20" /></span>
                <span class="btn btn-square btn-ghost border-0"><Icon icon="more_horizontal" :size="20" /></span>
              </span>
              <span class="btn h-13 gap-2 rounded-group border-0 bg-base-200 px-4">
                <Icon icon="globe" :size="18" />
                <span class="font-extrabold">{{ versionStore.currentVersion?.abbreviation ?? '-' }}</span>
              </span>
            </span>
          </div>

          <div class="reader-preview-fade flex-1 overflow-hidden px-20">
            <p class="mt-6 text-center text-lg font-bold text-base-content/60">João</p>
            <p class="text-center font-display text-8xl font-extrabold leading-none tracking-tighter">1</p>
            <div class="mx-auto mt-4 mb-10 h-1.5 w-10 rounded-full bg-primary" />

            <div class="mx-auto max-w-xl px-2 font-serif text-[18px]">
              <template v-for="(text, index) in verses" :key="index">
                <span
                  class="inline p-1 leading-[1.9]"
                  :class="[
                    { 'ps-2': index === 0 },
                    index + 1 === HIGHLIGHTED_VERSE && ['rounded-md box-decoration-clone', highlightTextClass],
                  ]"
                  :style="index + 1 === HIGHLIGHTED_VERSE ? { backgroundColor: HIGHLIGHT_COLOR } : undefined"
                >
                  <span
                    class="me-2 align-super font-sans text-[0.7em] leading-0 font-extrabold"
                    :class="index + 1 === HIGHLIGHTED_VERSE ? highlightTextClass : 'text-base-content/60'"
                  >{{ index + 1 }}</span>{{ text }}
                </span>
                <span
                  v-if="index + 1 === REFERENCE_AFTER_VERSE"
                  class="relative -top-1 mx-1.5 inline-flex p-1.5 align-middle text-base-content/60"
                >
                  <Icon icon="file_text" class="h-[1em] w-[1em]" />
                </span>
              </template>
            </div>
          </div>

          <span class="btn btn-square absolute bottom-48 left-10 size-15 rounded-group border-0 bg-base-200">
            <Icon icon="chevron_left" :size="24" />
          </span>
          <span class="btn btn-square absolute right-10 bottom-48 size-15 rounded-group border-0 bg-base-200">
            <Icon icon="chevron_right" :size="24" />
          </span>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* 1024px canvas → the 32rem (512px) frame the hero gives it */
.reader-preview-canvas {
  zoom: 0.5;
}

/* The chapter keeps going below the sheet instead of ending on a hard cut. */
.reader-preview-fade {
  mask-image: linear-gradient(to bottom, black 75%, transparent);
}
</style>
