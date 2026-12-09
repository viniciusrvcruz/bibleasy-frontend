<script setup lang="ts">
const versionStore = useVersionStore()

const versionsLabel = computed(() => {
  const count = versionStore.versions.length

  return `${count} ${count === 1 ? 'versão' : 'versões'}`
})
</script>

<template>
  <section class="mx-auto w-full max-w-6xl px-4 pt-10 md:pt-16">
    <div class="flex flex-col gap-12 lg:flex-row lg:items-center lg:gap-14">
      <div class="min-w-0 lg:flex-1">
        <p class="text-sm font-bold uppercase tracking-wider text-base-content/60">
          Bíblia online · Open source
        </p>

        <h1 class="mt-4 text-[2.5rem] font-bold leading-[1.04] tracking-tight sm:text-5xl lg:text-[4rem]">
          Leia a Bíblia de forma fácil e intuitiva.
        </h1>

        <p class="mt-5 max-w-md text-lg leading-relaxed text-base-content/70">
          O código é aberto: você pode usar, estudar e contribuir.
        </p>

        <div class="mt-8 flex flex-col gap-3 sm:flex-row">
          <BibleLastChapterLink class="btn btn-primary h-13 gap-2.5 border-0 px-6 text-[0.9375rem] font-extrabold">
            <Icon icon="book_open" :size="18" />
            Ir para a Bíblia
          </BibleLastChapterLink>
          <a
            href="https://github.com/viniciusrvcruz/bibleasy-frontend"
            target="_blank"
            rel="noopener noreferrer"
            class="btn h-13 gap-2.5 border-0 bg-base-100 px-6 text-[0.9375rem] font-bold hover:bg-base-200"
          >
            <Icon icon="github" :size="18" />
            Repositório
          </a>
        </div>

        <p class="mt-8 text-sm font-semibold text-base-content/60">
          {{ versionsLabel }} · Gratuito · Open source
        </p>
      </div>

      <!-- Echo of the reader: the same sheet, search field and tool group the app uses -->
      <div class="rounded-sheet bg-base-100 p-2 lg:w-[30rem] lg:shrink-0">
        <div class="flex h-13 items-center gap-3 rounded-group bg-base-200 ps-4 pe-2 text-sm font-semibold text-base-content/70">
          <Icon icon="search" :size="18" class="shrink-0" />
          <span class="flex-1">Pressione qualquer letra do teclado para abrir a busca</span>
          <kbd class="kbd border-0 bg-base-300 font-sans font-bold text-base-content" aria-hidden="true">A</kbd>
        </div>

        <div class="flex flex-col gap-6 p-6">
          <p class="font-display text-2xl font-bold leading-snug tracking-tight">
            Várias versões, tema e tipografia ajustáveis e busca rápida num leitor simples.
          </p>

          <div class="flex items-center gap-2" aria-hidden="true">
            <div class="flex gap-0.5 rounded-group bg-base-200 p-1">
              <span class="flex size-11 items-center justify-center rounded-control">
                <Icon icon="history" :size="20" />
              </span>
              <span class="flex size-11 items-center justify-center rounded-control bg-base-300">
                <Icon icon="letter_case" :size="20" />
              </span>
              <span class="flex size-11 items-center justify-center rounded-control">
                <Icon icon="more_horizontal" :size="20" />
              </span>
            </div>
            <span class="flex h-13 items-center gap-2 rounded-group bg-base-200 px-4 font-extrabold">
              <Icon icon="globe" :size="18" />
              {{ versionStore.currentVersion?.abbreviation }}
            </span>
          </div>

          <p class="flex items-center gap-2.5 text-sm font-semibold text-base-content/70">
            <Icon icon="globe" :size="18" class="shrink-0 text-primary" />
            Alterne entre diferentes versões da Bíblia.
          </p>
        </div>
      </div>
    </div>
  </section>
</template>
