<template>
  <footer class="mt-20">
    <div class="mx-auto max-w-6xl border-t-2 border-base-100 px-4 py-10">
      <div class="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
        <div>
          <span class="flex items-center gap-2.5">
            <SharedLogoMark class="size-8" />
            <span class="font-display text-lg font-extrabold tracking-tight text-base-content">Bibleasy</span>
          </span>
          <p class="mt-4 max-w-xs text-sm leading-relaxed text-base-content/65">
            Um lugar tranquilo para ler a Bíblia todos os dias, um capítulo de cada vez.
          </p>
        </div>
        <nav class="flex flex-col gap-3 text-sm font-semibold text-base-content/70 sm:flex-row sm:gap-5" aria-label="Rodapé">
          <BibleLastChapterLink class="transition-colors hover:text-base-content">
            Bíblia
          </BibleLastChapterLink>
          <RouterLink to="/help" class="transition-colors hover:text-base-content">
            Central de ajuda
          </RouterLink>
          <a
            href="https://github.com/viniciusrvcruz/bibleasy-frontend"
            target="_blank"
            rel="noopener noreferrer"
            class="transition-colors hover:text-base-content"
          >
            Repositório
          </a>
        </nav>
      </div>

      <p class="mt-10 border-t-2 border-base-100 pt-6 text-xs leading-relaxed text-base-content/60">
        Bibleasy é um projeto independente. Algumas versões da Bíblia estão protegidas por direitos autorais; cada versão segue as regras de uso e os créditos definidos pelos seus editores e licenciadores.
      </p>
    </div>
  </footer>
</template>
