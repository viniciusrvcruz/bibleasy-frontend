<script setup lang="ts">
const features = [
  { icon: 'book_open' as const, title: 'Navegação Intuitiva', desc: 'Encontre qualquer livro, capítulo ou versículo em segundos. Interface limpa e organizada para você focar na leitura.' },
  { icon: 'compare' as const, title: 'Múltiplas Versões', desc: 'Acesse diferentes traduções da Bíblia. Troque entre versões a qualquer momento.' },
  { icon: 'palette' as const, title: 'Personalização Total', desc: 'Escolha entre dezenas de temas e cores. Ajuste fonte e tamanho do texto ao seu gosto.' },
  { icon: 'search' as const, title: 'Busca Instantânea', desc: 'Encontre qualquer passagem pelo livro, capítulo e versículo. Digite o nome do livro e navegue em segundos.' },
  { icon: 'globe' as const, title: 'Leia em Qualquer Lugar', desc: 'Funciona perfeitamente em celular, tablet ou computador. Leia a qualquer hora, em qualquer lugar.' },
  { icon: 'history' as const, title: 'Histórico de Leitura', desc: 'Continue de onde parou automaticamente. Acesse seu histórico de capítulos lidos recentemente.' },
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
          Tudo que você precisa
        </h2>
        <p class="mt-3 leading-relaxed text-base-content/70">
          Uma plataforma completa para sua leitura bíblica diária.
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
