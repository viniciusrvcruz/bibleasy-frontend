# Imagens de versículos

Imagens com o texto do versículo (arte da YouVersion) em dois lugares:

- **Versículo do dia** na home (`HomeVerseOfTheDaySection`).
- **Painel de seleção de versículos** no leitor (`BibleSelectedVerses`), com imagens da passagem selecionada.

Os dois abrem **o mesmo modal**, com carrossel, **Compartilhar** (ou **Copiar imagem**) e **Baixar**.

O endpoint e o adapter têm doc próprio no backend: `docs/modules/verse-images/youversion.md` no [bibleasy-backend](https://github.com/viniciusrvcruz/bibleasy-backend).

## Fonte: YouVersion Platform

Guias: [Verse Images](https://developers.youversion.com/guides/images), [Caching responses](https://developers.youversion.com/guides/caching), [Error codes](https://developers.youversion.com/error-codes).

As regras abaixo moldam o resto da feature:

| Regra da YouVersion | Consequência aqui |
|---------------------|-------------------|
| Respostas da Images API são `private`: só cache por usuário/sessão, *"never in a cache that other users read from"* | Nenhum cache compartilhado: sem `Cache::remember` no Laravel, sem `routeRules` (`swr`/`isr`/`prerender`) com esses dados, sem regra da Cloudflare que ignore `Cache-Control`, sem guardar URLs no build |
| Arquivos no CDN (`cdn.youversion.com`) têm cabeçalho próprio (ex.: `public, max-age=86400`) e CORS `*` | O navegador pode cachear o arquivo e baixá-lo como blob (necessário para copiar, compartilhar e baixar) |
| Tamanhos só por preset: `?size=thumb` (320px), `card` (1200px), `full` (até 2048px) | `thumb` nas miniaturas, `card` no palco do modal, `full` para compartilhar/copiar/baixar |
| Proporção varia por imagem (`aspect_ratio`: `1.0`, `0.562`…) e a arte tem texto | Nunca cortar: moldura fixa + `object-contain` + faixas neutras |
| `language_ranges[]` em BCP 47; `/images` **não** faz fallback de região (`pt-BR` não acha arte `pt`); `/verse-of-the-days` faz | Mapeamento de idioma no adapter do backend, por endpoint |
| IDs podem deixar de existir (`404 Image not found`) | Não guardar IDs/URLs a longo prazo |
| Limite de requisições **por App Key**, sem números publicados; um `429` no navegador vem sem CORS (ilegível) | Chamadas passam pelo backend; busca só quando a imagem vai aparecer |
| `attribution` (ex.: `© YouVersion`) é opcional pelo guia | Exibido sempre abaixo da imagem no modal, porque os Termos proíbem remover avisos; omitido só se vier vazio |

## Termos de Uso

[YouVersion Platform Terms of Use](https://platform.youversion.com/terms), versão de 17/08/2026. O que afeta esta feature:

- **A App Key é confidencial.** *"access keys … which You agree to keep confidential and not share with any third-party"*. Ela fica só no backend (`YOUVERSION_APP_KEY`).
- **As regras de cada ferramenta são contratuais.** Os Termos incorporam as "YVP Terms" (regras específicas de cada ferramenta publicadas na plataforma) e dizem que elas prevalecem em conflito. Por isso a regra de cache `private` do guia de imagens não é sugestão.
- **Marcas.** Não usar "YouVersion", "The Bible App" e similares na interface, salvo quando as regras da ferramenta permitem. O nome só aparece no `attribution` vindo da API. Nada de rótulos como "Imagens da YouVersion", e nada que sugira parceria ou endosso.
- **Não alterar.** É proibido *"copy, modify, or create derivative works"* e *"remove, delete, or alter any notices"*. A imagem é exibida e entregue intacta: moldura com faixa neutra, sem corte, desfoque ou sobreposição, e com o crédito exibido.
- **O serviço pode acabar sem aviso.** A YouVersion pode encerrar ou mudar as ferramentas *"at any time, with or without notice"*. Qualquer falha vira lista vazia, e a interface volta ao layout sem imagens.
- **Baixar e compartilhar pelo usuário final** não são permitidos nem proibidos de forma explícita. As restrições valem para o desenvolvedor *"nor permit others"* e incluem *"copy … distribute, publish"* do "YV IP"; por outro lado, o guia de imagens, que prevalece em conflito, indica o tamanho `full` para *"Sharing, wallpapers"*.
- **Cláusula de concorrência.** É proibido usar o material para *"provide services that replicate or compete with … the YouVersion Bible App"*, a critério deles.
- **Relatórios de uso.** Os Termos exigem *"enable and maintain any usage reporting mechanisms built into YV IP"*. O guia de imagens não cita nenhum, e a integração chama a API REST direto, sem SDK.
- **Dados de usuário.** Como o Laravel faz a intermediação, nenhum dado de usuário (IP, conta) chega à YouVersion.

## Arquitetura

```mermaid
flowchart LR
  B[Navegador] -->|GET /verse-images| CF[Cloudflare]
  CF --> L[Laravel]
  L -->|X-YVP-App-Key| YV[YouVersion API]
  B -->|arquivos jpg| CDN[cdn.youversion.com]
```

### Decisões

1. **Laravel faz a intermediação**, em vez de o navegador chamar a YouVersion direto:
   - a App Key fica no servidor, como os Termos exigem;
   - o `429` é tratável no servidor;
   - o frontend recebe um formato próprio, que valida com Zod sem conhecer a YouVersion;
   - segue a regra do projeto de "só via `$api`".
2. **Busca só no cliente**, como o versículo do dia já faz. `useVerseImages` começa a observar no `onMounted`, então nada roda no SSR:
   - robôs e crawlers não gastam chamadas da App Key;
   - o tempo de resposta inicial (TTFB) da home não depende da YouVersion;
   - o HTML nunca carrega dados de imagem. Se um dia a home ganhar cache de HTML (Cloudflare "Cache Everything" ou `routeRules`), nada da Images API passa a ser compartilhado.
3. **Sem cache compartilhado.** O Laravel não guarda as respostas e repassa `Cache-Control: private, max-age=<valor da YouVersion>` (ou `no-store`). Quem guarda é o navegador, o que é permitido. Para a Cloudflare, `private` significa "não guarde": o cache dela é indexado pela URL, não por quem pede. Para conferir em produção:

   ```bash
   curl -sI "<api>/verse-images?passage=PSA.23.1&language=pt_br" | grep -iE "cf-cache-status|cache-control"
   ```

   O esperado é `DYNAMIC`/`BYPASS`, nunca `HIT`, com `cache-control: private, …` ou `no-store`.
4. **Nada de pré-buscar a lista** (num cron, no build): é o cache compartilhado que a doc proíbe, IDs removidos viram 404, não serve para a seleção, que é arbitrária, e o gargalo é baixar o arquivo, não a lista.
5. **O idioma da arte segue a versão atual** (`Version.language`): uma versão em inglês mostra arte em inglês. O frontend observa o **idioma**, não o ID da versão, então trocar ARA por NVI (ambas `pt_br`) não refaz a busca.

## Contrato da API

```http
GET /verse-images?passage=PSA.23.1-3&language=pt_br
```

| Parâmetro | Regra |
|-----------|-------|
| `passage` | Um versículo (`JHN.3.16`) ou intervalo contínuo no mesmo capítulo (`1CO.13.4-7`). Mesmo formato do `passage_id` de `app/data/verseOfTheDay.ts`. Capítulo inteiro, versículos soltos e intervalo invertido dão `422`. A YouVersion não aceita mais de uma passagem por requisição |
| `language` | `pt_br` ou `en` (`VersionLanguageEnum` no backend) |

Resposta: **array puro**, sem `data`, como os outros Resources. Chaves em `snake_case`. Validada por `VerseImageListSchema`.

```json
[
  {
    "id": "string",
    "passage_id": "PSA.23.1-3",
    "urls": { "thumb": "https://…?size=thumb", "card": "https://…?size=card", "full": "https://…?size=full" },
    "width": 1280,
    "height": 1280,
    "aspect_ratio": 1.0,
    "attribution": "© YouVersion"
  }
]
```

- `passage_id` é o da imagem, que pode cobrir só parte da passagem pedida.
- `attribution` vem `null` quando a origem manda vazio.
- **Falha não derruba a página.** `204` (sem arte), `429`, `5xx` e erro de conexão da YouVersion viram `[]` no backend, com log. Um `5xx` nunca é guardado.
- No máximo 20 imagens. Sem paginação.

## Frontend

| O quê | Onde |
|-------|------|
| Schema Zod + tipo | `app/types/verseImage/VerseImage.schema.ts` / `VerseImage.type.ts` |
| Chamada à API | `app/composables/services/useVerseImageService.ts` (`useApi()`, cliente; aceita `AbortSignal`) |
| Passagem da seleção | `app/utils/bible/passageId.ts` (`buildPassageId`) |
| Lógica reativa | `app/composables/bible/useVerseImages.ts` |
| Compartilhar / copiar / baixar | `app/utils/bible/verseImageActions.ts` |
| Arraste do painel `< lg` | `app/composables/bible/useBottomSheetExpansion.ts` + `app/utils/bible/bottomSheet.ts` |
| Componentes | `app/components/bible/verse_images/`: `VerseImageModal.vue` (compartilhado), `VerseImageViewer.vue` (tela cheia), `VerseImageStack.vue` (home `md+`), `VerseImageGrid.vue` (painel de seleção) |
| Zoom da tela cheia | `app/composables/bible/useImageZoom.ts` |
| Preconnect | `<link rel="preconnect" href="https://cdn.youversion.com">` em `app.head` (`nuxt.config.ts`) |

### `useVerseImages(passage, language)`

Recebe a passagem e o idioma da versão atual (ref ou getter) e devolve `images`, `status` (`idle` | `pending` | `success`), `hasLoaded` (já houve uma resposta) e `hasImages`.

- **Sem passagem ou sem idioma:** não busca, lista vazia, `idle`. A home passa o `passage_id` fixo do dia; o painel passa `buildPassageId(...)`, que devolve `null` só para seleção vazia.
- **Seleção salteada** (v. 1 e 3, ou 3, 7, 12): `buildPassageId` manda o intervalo que a cobre (`GEN.1.1-3`, `PSA.23.3-12`), porque a YouVersion só aceita um versículo ou um intervalo por requisição. A lista pode trazer arte de um versículo do meio que não foi selecionado.
- **Mudanças:** cada mudança vai para `pending` e espera `VERSE_IMAGES_DEBOUNCE_MS` (300ms) após a última. As imagens atuais ficam na tela até as novas chegarem, para o painel não pular a cada clique; nesse intervalo, `VerseImageGrid` mantém também a referência delas. Uma nova mudança cancela o timer e aborta a requisição anterior (`AbortController`); uma resposta atrasada é ignorada.
- **Idioma:** só passagem e idioma disparam busca; trocar de versão com o mesmo idioma, não.
- **Falha:** mesma coisa que "sem imagens" (`success` com lista vazia), sem estado de erro visível.
- **Cleanup:** para o watch, o timer e a requisição no `onBeforeUnmount`.

Ao selecionar versículos um a um, cada seleção parcial é uma passagem válida (só o v. 1) e gera uma busca se o clique seguinte demorar mais de 300ms. É esperado.

### Layout

**Molduras fixas.** Miniaturas e pilha são quadradas; o palco do modal é 4:5. A imagem fica inteira (`object-contain`), e a sobra ganha a faixa `bg-base-200`, que segue o tema. **Sem desfoque nem qualquer alteração na imagem.**

- Faixa, contador, selo e "+N" usam os tons `base-*` do tema. Não use `bg-neutral`: ele contrasta com o tema (creme no `dark` da marca, marrom-escuro no `light`).
- Tudo que abre ou troca imagem tem `cursor-pointer`: o preflight do Tailwind v4 deixa `button` com o cursor padrão.

**Home — versículo do dia** (no `md+` o card tem altura mínima fixa: `min-h-130`, `lg:min-h-140`):

| Tela | Layout | Interação |
|------|--------|-----------|
| `lg+` com `(hover: hover)` | Texto à esquerda, pilha de até 3 cartas à direita (coluna de 25rem) | A pilha abre em leque no hover ou no foco de teclado; a carta sob o cursor só cresce um pouco (`scale(1.03)`), sem passar na frente das outras; o clique abre o modal nela |
| `md+` sem leque | Igual; no `md` a coluna tem 13.125rem | A pilha é um único botão, abre na 1ª imagem e tem selo "N imagens" |
| `< md` | 3 miniaturas entre a referência e os botões; a 3ª mostra "+N" se houver mais | Toque abre o modal naquela imagem |

- **Gatilho do leque:** `useMediaQuery('(min-width: 1024px) and (hover: hover)')` em `VerseImageStack`. Conta a capacidade de hover do aparelho, não só a largura: um tablet grande sem mouse fica com a pilha simples.
- **Carregando:** skeleton no lugar da pilha (`md+`) e das 3 miniaturas (`< md`), já no HTML do SSR, porque quase todo versículo do dia tem arte. Se vier sem imagens, a coluna some.
- **Quantidade:** com 1 imagem, sem leque nem selo; com 0, o layout sem coluna de imagens.
- **Movimento reduzido:** com `prefers-reduced-motion`, o leque não anima.
- **Área de hover fixa:** um `::before` 2rem maior que a pilha. Sem ela, o cursor na ponta de uma carta de trás abre o leque, a carta foge do cursor, o leque fecha e a carta volta, em loop.
- **Foco visível, não `:focus-within`:** o leque abre com `:has(:focus-visible)`. Ao fechar o modal, o foco volta à carta; depois de um clique esse foco não é visível, e com `:focus-within` o leque ficava aberto até clicar em outro lugar.

**Painel de seleção** (`BibleSelectedVerses` + `VerseImageGrid`):

- Título "Imagens" com a contagem **abaixo dos botões de ação**, e grade de 3 colunas.
- O bloco fica sempre visível, sem skeleton. Sem arte, mostra "Nenhuma imagem para esta seleção."; antes da primeira resposta, só o título, porque ainda não se sabe se há imagens.
- `< lg` (bottom sheet de `h-[min(21rem,50dvh)]`): a altura não depende do conteúdo, para o painel não mudar de tamanho quando as imagens chegam ou somem. `21rem` deixa o título "Imagens" e o começo da grade à vista.
  - **Cabeçalho fixo:** a barra, a referência e o "x" ficam fora da área que rola, para continuarem à vista. Como o cabeçalho não rola, a referência é cortada em 2 linhas (4 no `lg+`), para uma seleção longa não empurrar as ações para fora do painel.
  - **Arrasta pelo painel todo:** o cabeçalho sempre move o painel. No conteúdo, o toque é dividido com a rolagem, e quem fica com o gesto é decidido no começo dele e vale até soltar o dedo:

    | Gesto no conteúdo | Quem responde |
    |-------------------|---------------|
    | Para cima, na altura normal | Painel (expande) |
    | Para cima, expandido | Rolagem |
    | Para baixo, com o conteúdo no topo | Painel |
    | Para baixo, com o conteúdo rolado | Rolagem |
    | Para os lados (faixa de cores) | Rolagem |

    O mouse só arrasta pelo cabeçalho.
  - **Sem recarregar a página:** arrastar para baixo acionaria o "puxar para atualizar" do navegador. Por isso o `touchmove` é cancelado quando o gesto é do painel (também no próprio elemento tocado, que pode sair da página no meio do gesto quando chegam novas imagens), e `overscroll-contain` segura a rolagem no topo quando é dela.
  - **Botão voltar do celular:** limpa a seleção em vez de voltar uma página ([App shell](../../core/app-shell.md#botão-voltar-do-celular)).
  - **Movimento por `translate`, não por altura:** enquanto o painel se move (arraste ou animação), ele fica na altura expandida, empurrado para baixo; assim o navegador não refaz layout nem pintura a cada quadro. Parado, volta à altura do estado, para o conteúdo rolar até o fim.
  - **Arrastar** segue o dedo. Ao soltar, `settleSheet` decide pela distância (um quarto do caminho) ou pela velocidade:

    | Altura atual | Gesto | Resultado |
    |--------------|-------|-----------|
    | Normal | Para cima | Expande até `calc(100dvh - 4rem)`, a mesma altura do `Modal.vue` em tela pequena |
    | Normal | Para baixo | Limpa a seleção e o painel fecha |
    | Expandido | Para baixo | Volta à altura normal |
    | Expandido | Para baixo com força (≥ 2px/ms), ou até bem abaixo da altura normal | Limpa a seleção e o painel fecha |

  - **Barra:** também é um botão, que expande e recolhe por toque ou teclado. Tem `aria-expanded` e rótulo "Expandir painel" / "Recolher painel".
  - **Clique no fim de um arraste** não conta: `onClickCapture` o barra antes que chegue à barra ou ao "x". O ponteiro é capturado pelo elemento pressionado, não pelo cabeçalho; senão o clique no "x" iria para o cabeçalho.
- `lg+` (painel lateral): altura máxima igual à da coluna (`lg:max-h-full`, ou `lg:max-h-dvh` em tela cheia) com rolagem própria, para a grade não passar do fim da tela.

### Modal compartilhado (`VerseImageModal`)

- **Interface mínima:** recebe só `images`, `initialIndex` e `reference` (`"Salmos 23:1-3 · ARA"`) e expõe `open`/`close`. Não sabe de onde veio.
- **Foto do momento da abertura:** `open()` guarda as imagens e a referência, e o modal só mostra essa cópia. Assim, uma busca que termina com ele aberto não troca nem apaga a imagem na tela, e um modal nunca aberto não baixa nenhum arquivo. Pelo mesmo motivo, quem o usa não o desmonta quando a lista fica vazia: usa `v-if="hasLoaded"`, que também o mantém fora do SSR (o layout depende do tamanho da tela e quebraria a hidratação).
- **Base:** usa `SharedModal`, que é `<dialog>`. Assim `isModalOpen()` bloqueia os atalhos globais (letras → busca; `←`/`→` de capítulo).
- **`md+`:** palco 4:5 à esquerda com setas, contador "2 / 7" e botão de tela cheia (canto inferior direito) sobre a imagem, `attribution` abaixo. À direita: título "Imagens do versículo", referência, miniaturas e ações. A coluna da imagem define a altura do modal; as miniaturas rolam dentro da delas, e a atual é rolada para a vista.
- **`< md`:** bottom sheet com swipe (`scroll-snap`), setas, contador e botão de tela cheia sobre a imagem, um ponto por imagem (sempre numa linha só: com muitas, eles encolhem e a `attribution` desce para a linha de baixo), `attribution` e ações no rodapé. O modal tem a altura do conteúdo, em vez da altura fixa do `SharedModal` no celular. O palco é 4:5, mas encolhe em tela baixa para as ações caberem sem rolar.
- **Um swipe, uma imagem:** `scroll-snap-stop: always` não basta, porque o Chrome o ignora quando um gesto rápido é solto já perto do próximo slide. Por isso, ao tocar, só o slide atual e os vizinhos continuam como pontos de encaixe (`limitSnapTo`). A rodinha e as trocas por botão liberam todos de novo; sem isso, ir para uma imagem distante voltaria para a vizinha.
- **Troca instantânea:** o palco empilha a `thumb` (já em cache pelas miniaturas) sob o `card`. Ao trocar de imagem a `thumb` aparece na hora, e o `card` a cobre quando chega. O modal também pré-carrega o `card` da imagem anterior e da próxima.
- **Teclado:** `←`/`→` trocam a imagem (circular), com o listener no próprio `<dialog>`, não em `window` ([atalhos](../../core/app-shell.md#atalhos-de-teclado)). Como a tela cheia fica dentro desse `<dialog>`, as setas também funcionam nela. Esc fecha, e o foco volta ao elemento que abriu.
- **Tela cheia (`VerseImageViewer`):** abre pelo botão ou clicando na imagem. É um segundo `<dialog>` dentro do modal, com o tamanho `full` sobre um véu escuro translúcido com blur (o blur é só do fundo, nunca da arte). Setas e contador ficam abaixo da imagem. Esc ou um clique fora da imagem fecha só a tela cheia. O `<img>` só existe com a tela cheia aberta, para não baixar o `full` à toa.
- **Zoom (`useImageZoom`), de 1× a 5×:**
  - **Mouse:** a rodinha (ou a pinça do trackpad) amplia no ponto do cursor, e a imagem ampliada acompanha o movimento do mouse, sem clicar e arrastar. Clique alterna entre 1× e 2,5×.
  - **Toque:** pinça amplia, um dedo move, toque duplo alterna. O gesto é próprio (`touch-action: none`), porque a pinça nativa ampliaria a página inteira, com os botões.
  - O botão de lupa faz o mesmo pelo teclado.
- **`alt` pela referência** ("Imagem com Salmos 23:1-3 · ARA"). A API não devolve o texto escrito na imagem, que pode ser de outra tradução.
- **Textos sem a marca.** Título, rótulos e `aria-label`s não citam "YouVersion"; o nome só aparece no `attribution`.

### Compartilhar, copiar, baixar

`detectPrimaryImageAction()` roda no `onMounted` do modal (`navigator` não existe no SSR) e escolhe o botão principal:

1. `navigator.canShare({ files: [png] })` → **Compartilhar** (menu do sistema com o arquivo `full`). Fechar o menu sem compartilhar não mostra erro.
2. Senão, se existem `ClipboardItem` e `clipboard.write` (e `ClipboardItem.supports('image/png')`, quando existe) → **Copiar imagem** → "Imagem copiada" (verde, 2s, mesmo padrão do "Copiar" do painel).
3. Senão, o botão principal some e fica só **Baixar**.

Falhas mostram uma mensagem curta (`role="status"`) abaixo das ações.

Pegadinhas:

- **A área de transferência só aceita PNG**, e a YouVersion entrega JPG. `toPngBlob` converte via canvas antes de copiar. Muda o formato, não os pixels.
- **Safari exige a chamada dentro do clique.** `copyImage` passa uma `Promise<Blob>` ao `ClipboardItem` em vez de esperar o `fetch`. O compartilhamento também perde a permissão do clique se demorar, então o modal **pré-baixa o `full` da imagem atual** assim que ela fica selecionada (`createImageBlobCache`: limpo ao fechar; um download que falhou é descartado e refeito no clique).
- **`<a download>` é ignorado em URL de outro domínio.** `downloadImage` baixa como blob, cria uma URL local, clica e só chama `revokeObjectURL` 40s depois (`BLOB_URL_LIFETIME_MS`), porque o Safari pode ainda estar lendo o arquivo. O nome do arquivo vem da referência (`salmos-23-1-3-ara-2.jpg`).

## Testes

| Arquivo | Cobre |
|---------|-------|
| `test/unit/utils/bible/passageId.test.ts` | Versículo único, intervalo, seleção vazia, intervalo que cobre a seleção salteada |
| `test/unit/utils/bible/bottomSheet.test.ts` | Limites do arraste e destino ao soltar, por distância e velocidade |
| `test/nuxt/composables/services/useVerseImageService.test.ts` | Query, `signal` e schema |
| `test/nuxt/composables/bible/useVerseImages.test.ts` | Cada guarda: sem passagem/idioma, espera, imagens mantidas durante a busca, cancelamento, resposta atrasada, só idioma, falha, cleanup |
| `test/nuxt/utils/bible/verseImageActions.test.ts` | Cada ramo da ordem do botão principal, PNG, compartilhar/cancelar, copiar, baixar, cache |
| `test/nuxt/components/bible/verse_images/*.test.ts` | Modal (navegação, teclado no dialog, foco, ações, `thumb` sob o `card`, pré-carga, tela cheia), tela cheia (zoom, navegação, foco), pilha e grade |
| `test/nuxt/components/home/VerseOfTheDaySection.test.ts` | Skeleton enquanto carrega, troca pelas imagens, coluna some sem arte |
| `test/nuxt/composables/bible/useImageZoom.test.ts` | Rodinha e pinça mantendo o ponto, limites, mover com o mouse, arrastar com o dedo, toque duplo |
| `test/nuxt/composables/bible/useBottomSheetExpansion.test.ts` + `SelectedVerses.test.ts` | Toque, arraste pelo cabeçalho e pelo conteúdo, fechar pelo gesto e pelo botão voltar, cabeçalho fixo e a grade no painel |

Nenhum teste chama a API real: o backend usa `Http::fake`, e o frontend mocka o service.
