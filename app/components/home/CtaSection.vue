<template>
  <section class="mx-auto mt-20 w-full max-w-6xl px-4">
    <!-- Same sheet as the rest of the home: a strong block clashed in some DaisyUI themes -->
    <div class="flex flex-col gap-8 rounded-sheet bg-base-100 px-6 py-10 md:flex-row md:items-center md:justify-between md:px-12 md:py-12">
      <div class="max-w-md">
        <h2 class="text-3xl font-bold md:text-4xl">
          Pronto para ler?
        </h2>
        <p class="mt-3 leading-relaxed text-base-content/70 md:text-lg">
          O projeto é aberto: código no GitHub, melhorias e ideias são bem-vindas.
        </p>
      </div>
      <div class="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
        <BibleLastChapterLink class="btn btn-primary h-13 gap-2.5 border-0 px-6 font-extrabold">
          <Icon icon="book_open" :size="18" />
          Ir para a Bíblia
        </BibleLastChapterLink>
        <a
          href="https://github.com/viniciusrvcruz/bibleasy-frontend"
          target="_blank"
          rel="noopener noreferrer"
          class="btn h-13 gap-2.5 border-0 bg-base-200 px-6 font-bold hover:bg-base-300"
        >
          <Icon icon="github" :size="18" />
          Repositório
        </a>
      </div>
    </div>
  </section>
</template>
