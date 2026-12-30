<script setup lang="ts">
import { BookAbbreviation, getDefaultBookChapterCount, getDefaultBookName } from '~/utils/bible/book'

const versionStore = useVersionStore()
const { getChapterUrl } = useNavigateToBible()

const POPULAR_ABBRS = [
  BookAbbreviation.gen,
  BookAbbreviation.psa,
  BookAbbreviation.pro,
  BookAbbreviation.mat,
  BookAbbreviation.jhn,
  BookAbbreviation.rom,
  BookAbbreviation.rev,
  BookAbbreviation.isa,
] as const

const popularBooks = computed(() =>
  POPULAR_ABBRS.map((abbr) => {
    const fromStore = versionStore.getBookByAbbreviation(abbr)
    return {
      abbr,
      name: fromStore?.name ?? getDefaultBookName(abbr),
      chapters: fromStore?.chapters.length ?? getDefaultBookChapterCount(abbr),
    }
  }),
)
</script>

<template>
  <section class="mx-auto mt-20 w-full max-w-6xl px-4">
    <div class="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <p class="text-sm font-bold text-primary">
          Atalhos
        </p>
        <h2 class="mt-2 text-3xl font-bold md:text-4xl">
          Por onde começar a leitura
        </h2>
        <p class="mt-2 max-w-md text-base-content/70">
          Gênesis conta como tudo começou, os Salmos ensinam a orar e João apresenta quem é Jesus. Escolha um e leia o primeiro capítulo.
        </p>
      </div>
      <BibleLastChapterLink class="btn gap-1 border-0 bg-base-100 pe-3 hover:bg-base-200">
        Abrir a Bíblia
        <Icon icon="chevron_right" :size="18" />
      </BibleLastChapterLink>
    </div>

    <div class="grid grid-cols-2 gap-2 rounded-sheet bg-base-100 p-2 sm:grid-cols-3 lg:grid-cols-4">
      <RouterLink
        v-for="book in popularBooks"
        :key="book.abbr"
        :to="getChapterUrl(book.abbr, 1)"
        class="group flex min-h-28 flex-col justify-between gap-4 rounded-group bg-base-200 p-4 transition-[background-color,scale] duration-150 hover:bg-base-300 active:scale-[0.98] motion-reduce:active:scale-100 sm:p-5"
      >
        <span class="flex items-start justify-between gap-2">
          <span class="font-display text-xl font-bold tracking-tight">
            {{ book.name }}
          </span>
          <Icon
            icon="arrow_right"
            :size="18"
            class="mt-1 shrink-0 text-base-content/50 transition-colors group-hover:text-primary"
          />
        </span>
        <span class="text-sm font-semibold text-base-content/60">
          {{ book.chapters }} capítulos
        </span>
      </RouterLink>
    </div>
  </section>
</template>
