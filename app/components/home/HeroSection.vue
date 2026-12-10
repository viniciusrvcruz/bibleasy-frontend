<script setup lang="ts">
const versionStore = useVersionStore()

const versionsLabel = computed(() => {
  const count = versionStore.versions.length

  return `${count} ${count === 1 ? 'versão' : 'versões'}`
})
</script>

<template>
  <section class="mx-auto w-full max-w-6xl px-4 pt-6 sm:pt-10 md:pt-16">
    <div class="flex flex-col gap-12 lg:flex-row lg:items-center lg:gap-14">
      <div class="min-w-0 lg:flex-1">
        <p class="text-xs font-bold uppercase tracking-wider text-base-content/60 sm:text-sm">
          Bíblia online · Open source
        </p>

        <h1 class="mt-3 text-[2.25rem] font-bold leading-[1.04] tracking-tight sm:mt-4 sm:text-5xl lg:text-[4rem]">
          Leia a Bíblia de forma fácil e intuitiva.
        </h1>

        <p class="mt-3 max-w-md leading-relaxed text-base-content/70 sm:mt-5 sm:text-lg">
          O código é aberto: você pode usar, estudar e contribuir.
        </p>

        <!-- Side by side even on phones: the repository collapses to its icon there -->
        <div class="mt-6 flex gap-3 sm:mt-8">
          <BibleLastChapterLink class="btn btn-primary h-13 flex-1 gap-2.5 border-0 px-6 text-[0.9375rem] font-extrabold sm:flex-none">
            <Icon icon="book_open" :size="18" />
            Ir para a Bíblia
          </BibleLastChapterLink>
          <a
            href="https://github.com/viniciusrvcruz/bibleasy-frontend"
            target="_blank"
            rel="noopener noreferrer"
            class="btn h-13 w-13 gap-2.5 border-0 bg-base-100 px-0 text-[0.9375rem] font-bold hover:bg-base-200 sm:w-auto sm:px-6"
          >
            <Icon icon="github" :size="18" />
            <span class="sr-only sm:not-sr-only">Repositório</span>
          </a>
        </div>

        <p class="mt-8 hidden text-sm font-semibold text-base-content/60 sm:block">
          {{ versionsLabel }} · Gratuito · Open source
        </p>
      </div>

      <!-- Large screens only: on phones it would just push the content down -->
      <div class="hidden lg:block lg:w-[32rem] lg:shrink-0">
        <HomeReaderPreview />
      </div>
    </div>
  </section>
</template>
