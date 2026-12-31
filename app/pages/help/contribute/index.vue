<script setup lang="ts">
const title = 'Como Contribuir'
const socialTitle = `${title} | Bibleasy`
const description = 'Veja como ajudar o Bibleasy: avise sobre erros no texto, sugira melhorias e conheça os repositórios do projeto.'

useSeoMeta({
  title,
  description,
  ogTitle: socialTitle,
  ogDescription: description,
  ogType: 'website',
  twitterTitle: socialTitle,
  twitterDescription: description,
})

useSchemaOrg([
  defineWebPage({
    '@type': 'WebPage',
    name: 'Como contribuir',
    description,
  }),
])

const supportModal = useSupportModal()
</script>

<template>
  <main class="flex-1 container mx-auto px-4 py-8 max-w-4xl">
    <div class="text-center mb-12">
      <h1 class="text-4xl font-bold mb-4">
        Como contribuir
      </h1>
      <p class="mx-auto max-w-xl text-base-content/70 text-lg">
        O Bibleasy é um projeto gratuito e independente. Veja abaixo como você pode ajudar.
      </p>
    </div>

    <div class="space-y-8">
      <section class="card bg-base-100">
        <div class="card-body">
          <h2 class="card-title text-2xl mb-4">
            <Icon icon="message_circle" :size="28" />
            Conte o que você encontrou
          </h2>
          <p>
            Viu um erro no texto de um versículo, algo que não funciona ou tem uma ideia que ajudaria na sua leitura? Escreva para nós.
          </p>
          <div class="mt-4">
            <button type="button" class="btn btn-primary gap-2" @click="supportModal.open">
              <Icon icon="edit" :size="18" />
              Enviar feedback
            </button>
          </div>
        </div>
      </section>

      <section class="card bg-base-100">
        <div class="card-body">
          <h2 class="card-title text-2xl mb-4">
            <Icon icon="github" :size="28" />
            Código do projeto
          </h2>
          <p>
            O código do Bibleasy é aberto, com licença MIT, e fica em dois repositórios: o site que você está usando (frontend) e a API que entrega os textos bíblicos (backend). O README de cada um explica como rodar o projeto e enviar uma alteração.
          </p>
          <SharedSocialLinks class="mt-4 justify-start!" />
        </div>
      </section>
    </div>

    <div class="mt-8 text-center">
      <RouterLink to="/help" class="btn border-0 bg-base-100 hover:bg-base-200">
        <Icon icon="chevron_left" :size="20" />
        Ir para a Central de Ajuda
      </RouterLink>
    </div>
  </main>
</template>
