<template>
  <section class="mx-auto mt-20 w-full max-w-6xl px-4">
    <!-- Leather block from the logo; inverse buttons keep contrast in every theme -->
    <div class="flex flex-col gap-8 rounded-sheet bg-accent px-6 py-10 text-accent-content md:flex-row md:items-center md:justify-between md:px-12 md:py-12">
      <div class="max-w-md">
        <h2 class="text-3xl font-bold md:text-4xl">
          Pronto para ler?
        </h2>
        <p class="mt-3 leading-relaxed text-accent-content/85 md:text-lg">
          O projeto é aberto: código no GitHub, melhorias e ideias são bem-vindas.
        </p>
      </div>
      <div class="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
        <BibleLastChapterLink class="btn h-13 gap-2.5 border-0 bg-accent-content px-6 font-extrabold text-accent hover:bg-accent-content/90">
          <Icon icon="book_open" :size="18" />
          Ir para a Bíblia
        </BibleLastChapterLink>
        <a
          href="https://github.com/viniciusrvcruz/bibleasy-frontend"
          target="_blank"
          rel="noopener noreferrer"
          class="btn btn-ghost h-13 gap-2.5 border-2 border-accent-content/30 px-6 font-bold text-accent-content hover:border-accent-content/50 hover:bg-accent-content/10"
        >
          <Icon icon="github" :size="18" />
          Repositório
        </a>
      </div>
    </div>
  </section>
</template>
