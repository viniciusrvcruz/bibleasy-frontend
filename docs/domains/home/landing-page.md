# Landing page

Domínio **Home** — rota `/`, marketing e entrada para o produto.

## Rota e arquivo

| Rota | Arquivo |
|------|---------|
| `/` | `app/pages/index.vue` |

Layout compartilhado: [App shell](../../core/app-shell.md).

## Estrutura da page

Template compõe seções em ordem:

| Componente | Papel |
|------------|-------|
| `HomeHeroSection` | Hero principal, CTA, contagem de versões; no `lg+` mostra o `HomeReaderPreview` |
| `HomeVerseOfTheDaySection` | Versículo do dia — o destaque da página (folha maior, aspas e barra em `primary`; o selo fica neutro para não competir com o "Ir para a Bíblia") |
| `HomeQuickAccessSection` | Atalhos (incl. link Bible) |
| `HomeFeaturesSection` | Lista de features |
| `HomeCtaSection` | CTA final |
| `HomePageFooter` | Rodapé da landing |

Pasta: `app/components/home/`.

## Versículo do dia

| Arquivo | Papel |
|---------|-------|
| `app/data/verseOfTheDay.ts` | Lista estática `verses` com `day` (1–366) |
| `app/composables/bible/useVerseOfTheDay.ts` | `getTodayVerse()`, `parsePassageId()` |

Lógica Bible reutilizada na home — o versículo vem de dados estáticos.

### Imagens do versículo do dia

Quando a passagem do dia tem arte no idioma da versão atual, o card ganha imagens: pilha à direita no `md+` (`VerseImageStack`, em leque no `lg+` com mouse) e 3 miniaturas abaixo da referência no `< md`. As duas abrem o `VerseImageModal`. Sem imagens, o card fica como antes.

- A busca (`useVerseImages`) é só no cliente, depois do mount: nada da Images API vai para o HTML do SSR.
- Enquanto carregam, um skeleton ocupa o lugar delas, e no `md+` o card tem altura mínima fixa: o layout não pula quando as imagens chegam. Sem imagens, a coluna some.

Detalhes, regras da YouVersion e layout: [Verse images](../bible/verse-images.md).

`parsePassageId` usa `getBookAbbreviation` de `utils/bible/book.ts` — links gerados apontam para rotas Bible.

## Acoplamento com Bible

| Uso | Mecanismo |
|-----|-----------|
| Link “continuar lendo” / Bíblia no schema | `useNavigateToBible().lastChapterUrl` |
| Versículo do dia | Composable em `composables/bible/` |
| Imagens do versículo do dia | `useVerseImages` + `components/bible/verse_images/` |

A home **não** carrega catálogo por conta própria — depende do bootstrap global ([Bible overview](../bible/overview.md)).

## SEO

Em `pages/index.vue`:

- `useSeoMeta` — title/description pt-BR
- `useSchemaOrg` — `WebSite`, `WebPage`, `ItemList` com links Início / Bíblia / Ajuda

Detalhes: [SEO](../../core/seo.md).

## Estilo

A page fica sobre o fundo da marca (`bg-ground`) e as seções usam as superfícies e os raios do [sistema visual](../../core/components-and-ui.md#sistema-visual). Sem CSS por tema: nada de `:global(html[data-theme=...])`, gradientes decorativos ou grid de fundo.

`HomeReaderPreview` é uma "foto" do leitor: o markup e as classes do leitor num canvas de 1024×768 reduzido com `zoom: 0.5`, então tamanhos e espaçamentos ficam proporcionais ao real. Texto fixo, `aria-hidden` e `inert`, sem interação. Só aparece no `lg+`; em telas pequenas empurraria o conteúdo para baixo. Se o visual do leitor mudar, atualize a prévia junto.

## Adicionar seção na landing

1. Novo SFC em `components/home/<Nome>Section.vue`.
2. Importar na page (auto-import Nuxt).
3. Strings pt-BR; comentários inglês.
4. Se a seção precisar de API Bible, preferir composable existente ou link para `/bible` — evitar fetch pesado na `/`. Dado que não pode ir para o HTML (como as imagens de versículos), buscar só no cliente.

## Fora deste domínio

- Leitor, busca, catálogo → [Bible domain](../bible/overview.md)
- Temas, header → [Components and UI](../../core/components-and-ui.md)
