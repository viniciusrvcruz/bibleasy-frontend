<script setup lang="ts">
const features = [
  { icon: 'book_open' as const, title: 'Só você e o texto', desc: 'Abra o capítulo em tela cheia e leia sem nada em volta disputando sua atenção.' },
  { icon: 'compare' as const, title: 'O mesmo versículo em outras palavras', desc: 'Travou em um trecho difícil? Compare as traduções e veja o que cada uma ajuda a entender.' },
  { icon: 'palette' as const, title: 'Confortável para os olhos', desc: 'Aumente a letra, troque a fonte e escolha um tema claro para a manhã ou escuro para antes de dormir.' },
  { icon: 'search' as const, title: 'Ache a passagem a tempo', desc: 'Alguém citou um versículo no culto ou no estudo? Busque pelo livro, capítulo e número e acompanhe a leitura.' },
  { icon: 'globe' as const, title: 'Cabe nos intervalos do dia', desc: 'No ônibus, na fila ou na mesa do café: abra no navegador do celular, do tablet ou do computador e leia.' },
  { icon: 'history' as const, title: 'Continue de onde parou', desc: 'Ao voltar, você cai no último capítulo aberto. O histórico guarda os que você leu recentemente.' },
]
</script>

<template>
  <section class="mx-auto mt-20 w-full max-w-6xl px-4">
    <div class="flex flex-col gap-10 lg:flex-row lg:gap-16">
      <div class="lg:w-72 lg:shrink-0">
        <p class="text-sm font-bold text-primary">
          Recursos
        </p>
        <h2 class="mt-2 text-3xl font-bold leading-tight md:text-4xl">
          Menos distração, mais leitura
        </h2>
        <p class="mt-3 leading-relaxed text-base-content/70">
          O hábito de ler a Bíblia se constrói aos poucos. Estes recursos ajudam você a voltar todos os dias.
        </p>
      </div>

      <ul class="grid min-w-0 flex-1 gap-x-10 gap-y-8 sm:grid-cols-2">
        <li
          v-for="feat in features"
          :key="feat.title"
          class="flex gap-4"
        >
          <span
            class="flex size-11 shrink-0 items-center justify-center rounded-control bg-base-100 text-primary"
            aria-hidden="true"
          >
            <Icon :icon="feat.icon" :size="20" />
          </span>
          <div class="min-w-0">
            <h3 class="font-bold text-base-content">
              {{ feat.title }}
            </h3>
            <p class="mt-1.5 text-[0.9375rem] leading-relaxed text-base-content/70">
              {{ feat.desc }}
            </p>
          </div>
        </li>
      </ul>
    </div>
  </section>
</template>
