<script setup lang="ts">
useSeoMeta({
  title: 'Bíblia Online Gratuita para Ler Todos os Dias',
  description: 'Leia a Bíblia online e de graça, no seu ritmo. Compare versões, ajuste a letra e continue de onde parou, no celular ou no computador.',
  ogTitle: 'Bibleasy - Bíblia Online Gratuita para Ler Todos os Dias',
  ogDescription: 'Abra a Bíblia hoje e continue amanhã. Um capítulo leva poucos minutos, e o Bibleasy guarda onde você parou.',
  ogType: 'website',
  twitterTitle: 'Bibleasy - Bíblia Online Gratuita para Ler Todos os Dias',
  twitterDescription: 'Abra a Bíblia hoje e continue amanhã. Um capítulo leva poucos minutos, e o Bibleasy guarda onde você parou.',
})

const { lastChapterUrl } = useNavigateToBible()

const siteUrl = useSiteConfig().url ?? 'https://bibleasy.com'

useSchemaOrg([
  defineWebSite({
    name: 'Bibleasy',
    description: 'Bíblia online e gratuita para ler todos os dias, no seu ritmo.',
  }),
  defineWebPage({
    '@type': 'WebPage',
    name: 'Página Inicial',
    description: 'Comece a ler a Bíblia ou continue do capítulo em que você parou.',
  }),
  defineItemList({
    name: 'Navegação principal',
    itemListElement: [
      defineListItem({ position: 1, name: 'Início', item: siteUrl }),
      defineListItem({ position: 2, name: 'Bíblia', item: `${siteUrl}/${lastChapterUrl}` }),
      defineListItem({ position: 3, name: 'Central de Ajuda', item: `${siteUrl}/help` }),
    ],
  }),
])
</script>

<template>
  <main class="flex flex-1 flex-col bg-ground">
    <HomeHeroSection />
    <HomeVerseOfTheDaySection />
    <HomeQuickAccessSection />
    <HomeFeaturesSection />
    <HomeCtaSection />
    <HomePageFooter />
  </main>
</template>
