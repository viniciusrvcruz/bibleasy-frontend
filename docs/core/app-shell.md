# App shell

O **shell** é tudo que envolve o conteúdo de cada page sem ser regra de negócio de um domínio específico.

Arquivo central: `app/layouts/default.vue`

## Responsabilidades da plataforma

| Responsabilidade | Onde |
|------------------|------|
| Estrutura visual (header + footer de slot) | Template do layout |
| Meta global (og:image, canonical) | `useSeoMeta` / `useHead` no layout |
| Modais registrados uma vez | Template + refs |
| Atalhos globais (client) | `onMounted` no layout — ver [Atalhos de teclado](#atalhos-de-teclado) |

## O que **não** deveria ser idealmente no shell

Hoje o layout também **bootstrapa o catálogo bíblico** (versões + livros). Isso acopla o domínio Bible à plataforma — documentado em [Bible overview](../domains/bible/overview.md). Ao adicionar features não-bíblicas, evite expandir esse acoplamento.

## Template

```vue
<div class="min-h-screen flex flex-col justify-between">
  <LayoutHeader />
  <slot />
  <div v-if="!isReaderRoute" class="h-(--bottom-nav-space) lg:hidden" />
  <LayoutBottomNav />
  <BibleSearchModal ref="searchModalRef" />
  <HelpSupportModal ref="supportModalRef" />
</div>
```

| Elemento | Domínio | Por que está no shell |
|----------|---------|------------------------|
| `LayoutHeader` | Core (`layout/header/`) | Menu no topo, só no `lg+` |
| `LayoutBottomNav` | Core (`layout/`) | Menu embaixo, abaixo do `lg` (estilo app) |
| `BibleSearchModal` | Bible | Atalho de teclado global — ver [Search and selector](../domains/bible/search-and-selector.md) |
| `HelpSupportModal` | Help | Aberto do header via `useSupportModal` |

## Menu: header no desktop, barra embaixo no mobile

| Largura | Menu |
|---------|------|
| `< tablet` (640px) | `LayoutBottomNav` colada na borda de baixo e nos cantos |
| `tablet` até `lg` (640–1023px) | `LayoutBottomNav` flutuando, do tamanho dos botões, com respiro da borda |
| `lg+` | `LayoutHeader` no topo |

- O breakpoint `tablet` é `--breakpoint-tablet` no `@theme` de `main.css`. Mudar a largura é mudar só esse valor: a variante `tablet:` e as regras de CSS acompanham.
- Barra: **Início**, **Bíblia**, **Ajuda** (mesmo menu do botão de ajuda do header: feedback, central de ajuda e como contribuir) e **Mais**. O ativo de cada item vem de `useMainNavigation()`, o mesmo que o header usa.
- **Mais** abre `LayoutMoreSheet`, um `<dialog>` que sobe de baixo (`modal-bottom`), com tema, conta e links dos repositórios. Tema e conta reaproveitam os popovers do header, renderizados dentro do `<dialog>` (`append-to="self"`): no `<body>` ficariam atrás dele e sem receber cliques.
- `--bottom-nav-space` é o espaço que a barra ocupa embaixo (0 no `lg+`). As pages ganham esse respiro pelo espaçador do layout; o leitor não, porque ocupa a tela inteira e calcula o próprio espaço. Quem flutua acima da barra usa essa variável.
- Fora do leitor a barra fica sempre visível; no leitor ela some com o hide-on-scroll ([Chapter reader](../domains/bible/chapter-reader.md)).
- O viewport tem `viewport-fit=cover` (`app.head.viewport` no `nuxt.config.ts`): a página vai até baixo do notch e da barra de gestos do iPhone. Por isso:
  - o `body` tem `padding-left/right` com `env(safe-area-inset-left/right)`, para o conteúdo não ficar sob o notch com o celular deitado;
  - **todo elemento `fixed` encostado numa borda da tela se afasta dela sozinho** com `env(safe-area-inset-*)`, porque `fixed` ignora o padding do `body`: barra de menu, "Mais", painel de versículos selecionados, `SharedModal` no celular, modal de seleção de versículo e tela cheia do leitor. Um novo elemento assim precisa fazer o mesmo;
  - `--bottom-nav-space` já inclui `env(safe-area-inset-bottom)`.
  Sem notch (desktop, a maioria dos Android) os `env()` valem 0 e nada muda.

## Atalhos de teclado

Todos os atalhos do app, em um lugar só. Listeners em `window` (ou no próprio `<dialog>`, quando o atalho só vale dentro de um modal), só no client (`onMounted`), com cleanup em `onBeforeUnmount`.

| Tecla | Ação | Escopo | Onde |
|-------|------|--------|------|
| `a-z`, `A-Z`, `1-3` | Abre a busca com o caractere digitado | Qualquer rota | `layouts/default.vue` |
| `←` | Capítulo anterior | `/bible/[reference]` | `useChapterKeyboardNavigation` |
| `→` | Próximo capítulo | `/bible/[reference]` | `useChapterKeyboardNavigation` |
| `↑` `↓` `PageUp` `PageDown` `Espaço` `Home` `End` | Rolam o capítulo (comportamento nativo; depende do foco no container) | `/bible/[reference]` | `useChapterScrollFocus` |
| `←` / `→` | Imagem anterior / próxima (circular) | Modal de imagens de versículos aberto, inclusive na tela cheia (listener no `<dialog>`) | `VerseImageModal` |
| `Esc` | Limpa a seleção e fecha o painel de versículos | `< lg`, com o painel aberto e nenhum modal, popover ou "Mais" por cima | `useCloseWatcher` em `SelectedVerses` |

Guardas que todo atalho global precisa ter:

1. Ignorar com foco em campo editável — `isInputFocused()` (`app/utils/helpers.ts`).
2. Ignorar com Ctrl/Alt/Shift/Meta — não sequestrar atalhos do navegador.
3. Ignorar com modal aberto, quando a tecla tem efeito fora do modal — `isModalOpen()` (`app/utils/helpers.ts`).
4. Não colidir com teclas desta tabela, e adicionar a nova linha aqui.

## Botão voltar do celular

No Android, o botão (ou gesto) de voltar fecha um `<dialog>` aberto em vez de voltar uma página. Para um elemento que não é `<dialog>` ter o mesmo comportamento, use `useCloseWatcher({ enabled, onClose })` (`app/composables/useCloseWatcher.ts`), como o painel de versículos selecionados.

- Usa a API `CloseWatcher` do navegador: o que abriu por último fecha primeiro, e o `Esc` também conta como pedido de fechar. Não cria entrada no histórico, então não interfere no `vue-router`.
- O navegador não conhece os `Popover` do PrimeVue. Um que possa abrir por cima de algo com `useCloseWatcher` precisa do seu próprio; senão, o pedido fecha o que está atrás dele. Também precisa cancelar o `Esc` que ele mesmo trata, porque o navegador só escolhe quem fechar depois do `keydown`, quando ele já fechou. `usePopoverCloseWatcher({ isOpen, onClose })` (`app/composables/usePopoverCloseWatcher.ts`) faz as duas coisas.
- Popover e `<dialog>` abertos juntos: quem está por cima fecha primeiro. Com o `<dialog>` por cima do popover, o `Esc` fica para o dialog; com o popover **dentro** do `<dialog>` (Tema e Conta no "Mais", filtro do "Comparar versões" no celular), fica para o popover. Quem decide é `isDialogOpenOver()` (`app/composables/useCloseWatcher.ts`), pela posição do componente no DOM.
- Onde a API não existe (Safari), voltar continua navegando.

## SEO global

No layout:

- `ogImage`, `twitterCard`, imagem fixa Bibleasy
- `canonical` = origin + `route.fullPath`

Meta **por page** (título, description, schema específico) ficam em cada `pages/*/index.vue`. Ver [SEO](./seo.md).

## Padrão: modal global sem prop drilling

Exemplo Help — replicável para outros modais cross-route:

1. Modal no layout com `ref`.
2. Composable `useSupportModal()` com `useState` guarda controller.
3. `onMounted` → `supportModal.registerRef(supportModalRef)`.
4. Qualquer componente chama `useSupportModal().open()`.

Arquivos: `composables/useSupportModal.ts`, `components/help/support/SupportModal.vue`.

## Falha cedo

Sem versões/livros da API, o layout chama `createAppError` — a app inteira para. E2E e dev local precisam de backend ou mocks. Ver [HTTP layer](./http-layer.md).

## Checklist: alterar o shell

- [ ] Novo modal global? Mesmo padrão ref + composable de registro.
- [ ] Novo fetch no layout? Questionar se é realmente cross-domain ou deveria ir a um domínio/layout aninhado.
- [ ] Novo atalho de teclado? Guardas da seção [Atalhos de teclado](#atalhos-de-teclado) + nova linha na tabela.
