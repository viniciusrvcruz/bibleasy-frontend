# Chapter reader

Fluxo da rota `/bible/[reference]` e componente `BibleChapter`.

## Page — `pages/bible/[reference]/index.vue`

1. Parse — [urls-and-references.md](./urls-and-references.md)
2. Sync versão URL ↔ `versionStore` — [catalog-and-metadata.md](./catalog-and-metadata.md)
3. Fetch — `useChapterService().useShow`
4. `lastChapterStore.setLastChapter` — [reading-history.md](./reading-history.md)
5. SEO dinâmico (`useSeoMeta`, `useSchemaOrg`)
6. Template: seletor + `BibleChapter` ou `ChapterNotFound`

| Condição | UI |
|----------|-----|
| `chapterData` ok | `BibleChapter` |
| `chapterData` null | `BibleChapterNotFound` |
| Troca de rota | `isLoading` + blur |

### SEO do capítulo

- Title: `{Livro} {Cap} | {Versão}`
- Schema: `WebPage` + `Article`, `inLanguage: 'pt-BR'`

## Componente `BibleChapter`

`app/components/bible/chapter/index.vue` → `<BibleChapter>`

### Props

```ts
{ chapter: Chapter, isLoading: boolean }
```

### Subcomponentes

| Componente | Papel |
|------------|-------|
| `BibleChapterHeader` | Título, versão, fonte |
| `BibleChapterVerse` | Versículo (seleção, highlight, foco) |
| `BibleChapterTitle` | Títulos start/end |
| `BibleChapterFooter` | Rodapé |
| `BibleSelectedVerses` | Painel de seleção |
| `BibleVerseSelectorResponsivePanel` | Nav livro/cap — [search-and-selector.md](./search-and-selector.md) |

### Prev / next

`versionStore.allChapters` → índice → `getChapterUrl()` sem versão. Botões no overlay inferior (`hide-on-scroll-nav`): em telas pequenas uma barra flutuante (anterior · livro/capítulo · próximo) logo acima da barra de menu; em telas médias (`tablet:`) dois botões nos cantos, logo acima da linha da barra de menu, e o capítulo (com seta para baixo, abre a seleção) vai para a esquerda do header do capítulo — em tela cheia, no canto oposto ao botão de sair; no desktop dois botões ao lado do texto, numa linha centralizada com a largura da coluna do texto mais o espaço dos botões (cresce em telas largas, encolhe até a largura do sheet), para nunca cobrirem o texto; somem quando não há capítulo anterior/próximo (Gênesis 1, Apocalipse 22).

### Atalhos `←` / `→` — `useChapterKeyboardNavigation`

`BibleChapter` passa `previousChapterLink` / `nextChapterLink` ao composable, que faz `router.push` do link correspondente. Sem link (Gênesis 1, Apocalipse 22) a tecla é ignorada.

Além das guardas comuns a todo atalho ([App shell](../../core/app-shell.md#atalhos-de-teclado)), ignora tecla segurada (`repeat`), para não pular vários capítulos, e eventos que outro listener já tratou (`defaultPrevented`).

Fica num composable, e não no SFC, para ser testável sem montar o capítulo inteiro.

### Rolagem pelo teclado — `useChapterScrollFocus`

O texto rola dentro do container do capítulo (`chapterContainerRef`, `overflow-y-auto`), não na página. As teclas de rolagem (`↑` `↓` `PageUp` `PageDown` `Espaço` `Home` `End`) só agem no scroller que contém o foco; com o foco no `<body>` — o normal ao abrir a página ou depois de trocar de capítulo — elas não fazem nada.

- O container tem `tabindex="-1"` (focável por código, fora da ordem do Tab) e `outline-none`.
- Ao montar e a cada troca de capítulo, recebe o foco com `preventScroll: true` (não desfaz o salto para `#v<n>`).
- Não move o foco se ele já está dentro do container, com campo editável focado ou com modal aberto.
- Se o layout passar a rolar a janela (em vez de um container), isso deixa de ser necessário.

### Hide on scroll — `useHideOnScroll`

Esconde o header global, o header do capítulo e a nav inferior quando o leitor rola para baixo; reaparece ao rolar para cima (com limiar de velocidade), no topo e no fim do capítulo.

| Peça | Onde |
|------|------|
| Decisão pura (thresholds, velocidade) | `app/utils/bible/hideOnScroll.ts` — `computeHideOnScroll` |
| Estado + bind no container de scroll | `app/composables/bible/useHideOnScroll.ts` (singleton de módulo) |
| Classes no `<html>` | `reader-chrome-hidden` (transform) e `reader-layout-expanded` (layout) |
| CSS | `app/assets/css/main.css` — `.hide-on-scroll-*` |
| Preferência do usuário | cookie `bible-hide-on-scroll` (default `true`), toggle em `MoreMenuDropdown` |

- `BibleChapter` chama `useHideOnScroll(chapterContainerRef)`; o menu chama `useHideOnScroll()` sem container só para ler/escrever `enabled`.
- Bloqueado (chrome sempre visível) em fullscreen, com um popover do chrome aberto (ex.: configurações de texto) ou com a preferência desligada.
- Por que o popover bloqueia: mudar tamanho/espaçamento reflui o texto e o *scroll anchoring* do navegador dispara um scroll "para baixo", que esconderia o header com o menu aberto. Enquanto bloqueado, o baseline do scroll continua sendo atualizado, então fechar o menu não esconde o chrome no próximo movimento pequeno.
- Esconder/mostrar não pode mudar a altura acima do texto. Se mudasse, o *scroll anchoring* do navegador mexeria no scroll para compensar, o hide-on-scroll leria isso como gesto do usuário e desfaria a troca (perto do topo, o scroll voltava para a zona "no topo" e o chrome reaparecia). Por isso, no desktop, o header do capítulo desliza para fora (como no mobile) em vez de colapsar, e o título compacto (`hide-on-scroll-compact-header`) flutua sobre ele com margem negativa igual à própria altura. Como rede de segurança, depois de cada troca os eventos de scroll são ignorados até o layout assentar (dois frames) e a posição assentada vira o novo baseline.
- Com o chrome escondido, as colunas ganham no desktop um respiro em cima igual ao de baixo (`hide-on-scroll-reader-column`).
- Abaixo do `lg` o chrome de baixo (barra de menu `hide-on-scroll-bottom-nav`, prev/next e, nas telas pequenas, a barra do capítulo — `hide-on-scroll-nav`) desliza para fora pela borda de baixo. Tudo isso **flutua sobre o texto**: o scroller vai sempre até o fim da tela, e o texto tem `padding-bottom` suficiente para passar por cima do chrome. Assim, mostrar/esconder nunca redimensiona o scroller. O rodapé compacto (nome do capítulo, `hide-on-scroll-compact-footer-slot`) também flutua e só aparece com o chrome escondido. Escondido, ele fica logo abaixo da borda da folha, por isso ela usa `overflow-clip`: com `overflow-hidden`, o `scrollIntoView` de um versículo no fim do capítulo rolaria a própria folha, cortando o header e deixando uma faixa vazia embaixo.
- Header, barra do capítulo e barra de menu inferior escondidos recebem `aria-hidden` + `inert` (`HIDE_ON_SCROLL_A11Y_SELECTOR`). Os botões de anterior/próximo (`hide-on-scroll-nav`) só se escondem abaixo do `lg`, então saem do Tab e da árvore de acessibilidade pelo CSS (`visibility: hidden` no fim do slide, dentro da media query) e não pelo `inert`, que também os desativaria no desktop.
- Troca de capítulo chama `reset()`; testes usam `resetHideOnScrollState()`.
- Por que duas classes no `<html>`: elas sempre mudam juntas (um único estado, `areHeadersVisible`); são separadas só para o CSS ficar legível — `reader-chrome-hidden` para o que desliza, `reader-layout-expanded` para o que muda de layout (no `lg+`, o leitor ganha os 4rem do header). Como o layout muda, ao reaparecer no fim do capítulo o scroll é "fixado" no fundo após o reflow.
- Por que singleton: o capítulo (que rola) e o menu (que liga/desliga) precisam do mesmo estado sem prop drilling.

### Preferências (cookies)

| Cookie | Default | Valores |
|--------|---------|---------|
| `bible-font-size` | `18` | px, de 12 a 40, passo 2 |
| `bible-line-height` | `1.9` | sem unidade, de 1.5 a 3.1, passo 0.2 |
| `bible-font-family` | `font-serif` (Literata) | classe Tailwind |

- Tamanho e espaçamento ficam em `useReaderTypography` (cookies) + `app/utils/bible/readerTypography.ts` (escalas, normalização); o menu é o `FontConfigDropdown`.
- Os cookies guardam **números puros**. Na leitura, qualquer valor fora do formato vira o default e números fora da escala são encaixados no passo mais próximo.
- `bible-font-size` guardava classes (`text-sm` … `text-3xl`); elas ainda são lidas e convertidas para px, para não perder a preferência de quem já tinha escolhido. A conversão é preguiçosa: o cookie só é regravado como número quando o usuário muda o tamanho.
- O tamanho vai inline como `rem` (respeita o tamanho base do navegador). O espaçamento escolhido vai pela variável CSS `--reader-line-height`, lida só pelo `Verse.vue`.
- O bloco do texto mantém o `line-height` que as classes `text-*` do Tailwind davam (`baseLineHeightFor`, interpolado entre os tamanhos do Tailwind). Ele define os títulos e as linhas em branco entre parágrafos (`<br>`); por isso o default e os 6 tamanhos antigos ficam idênticos ao que eram.
- O menu não mostra números: slider + botões nas pontas, e um botão de restaurar padrão (tamanho e espaçamento) que só aparece quando algo mudou.

### Troca de versão in-page

`handleVersionSelect`: set version → `bookService.index` → reload books → `goToChapter` (mesmo livro/cap/verse).

### Fullscreen

`useBibleFullscreen` — estado singleton de módulo (`toggle` / `enable` / `disable`), em duas camadas:

- **Tela cheia do navegador** (igual ao F11): `enable` chama `document.documentElement.requestFullscreen()` e `disable` chama `document.exitFullscreen()`. Precisa vir de um clique (gesto do usuário).
- **Layout de tela cheia**: a page aplica `fixed inset-0 z-50 bg-ground` no `<main>`, sem header; no `lg+` os painéis mantêm o espaçamento e os cantos de folha, para continuarem separados pelo tom. É o fallback onde a API não existe (Safari do iPhone) ou o pedido é negado.
- `useDocumentFullscreenSync()` (chamado na page) escuta `fullscreenchange`: se o navegador sair da tela cheia por conta própria (Esc, F11, gesto do sistema), o estado do leitor acompanha.
- Sair do leitor (home, ajuda) sai da tela cheia (`onBeforeRouteLeave` na page); trocar de capítulo não, porque continua numa rota da Bíblia.

### Contextos (provide/inject)

`BibleChapter` é dono do estado de seleção e de foco. Filhos profundos (painel de seleção, referência cruzada) acessam esse estado por provide/inject em vez de prop drilling: `provideSelectedVersesContext` / `useSelectedVersesContext` e `provideVerseFocusContext` / `useVerseFocusContext`.

Novo estado do capítulo que filhos distantes precisem: siga o mesmo par provide/use com `InjectionKey` tipada. O `use…` lança erro fora do provider, então em testes o host chama o `provide…`.

### Rastreamento de leitura (FUMS)

Algumas fontes de texto exigem, por licença, que cada exibição seja reportada. Hoje é o caso da Api.Bible (NVI e outras versões que não vêm do nosso banco), cujos termos exigem o **FUMS** (Fair Use Management System) em todo webapp. O backend devolve no capítulo:

```json
"tracking": { "provider": "fums", "token": "..." }
```

ou `"tracking": null` quando a fonte não exige nada.

- `useChapterViewTracking` (chamado na page) reporta a leitura **no navegador**, no `onMounted`, e de novo se o token mudar. No SSR não reporta nada.
- `useCompareChapterVersions` reporta cada versão carregada na comparação, porque o texto aparece assim que carrega.
- `trackChapterView` (`app/utils/bible/chapterViewTracking.ts`) mapeia o `provider` para um rastreador; provider desconhecido é ignorado, sem quebrar a leitura.
- `fumsTracker.ts` só carrega `https://pkg.api.bible/fumsV3.min.js` na primeira leitura que precisa dele, então versões do nosso banco nunca carregam o script de terceiro. Até o script carregar, o stub oficial enfileira as chamadas em `window.fumsData`. O script gera e guarda sozinho os ids anônimos de dispositivo e sessão.
- Não enviamos o id do usuário (`userId` é opcional no FUMS).
- O token vem do cache do backend e se repete entre leitores; cada leitura é distinguida pelos ids de dispositivo e sessão.

Nova fonte com exigência parecida: um rastreador novo no `Map` de `chapterViewTracking.ts`, com o nome de provider que o backend devolver.

## Tipos

`app/types/chapter/Chapter.schema.ts` — `verses[]` com `titles`, `references` → [verses-and-placeholders.md](./verses-and-placeholders.md); `tracking` → [rastreamento de leitura](#rastreamento-de-leitura-fums).

## Fluxo de dados

```mermaid
flowchart LR
  API[GET chapter] --> Page[reference/index.vue]
  Page --> BC[BibleChapter]
  BC --> VF[useVerseFocus]
  BC --> SV[useSelectedVerses]
  BC --> VH[useVerseHighlights]
  BC --> CH[useChapterHistory]
  BC --> HS[useHideOnScroll]
  BC --> KN[useChapterKeyboardNavigation]
  VS[versionStore.allChapters] --> BC
```

## Implementar no leitor

- Header → `ChapterHeader.vue`
- Ação por versículo → `Verse.vue` + composable
- Campo API novo → schemas Zod primeiro
- Highlights keyed por `chapterKey`; seleção reseta no remount
- Comportamento novo no capítulo → composable em `composables/bible/` testável isoladamente; o SFC só conecta (o `index.vue` já é grande)
