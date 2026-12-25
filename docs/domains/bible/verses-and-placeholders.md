# Verses and placeholders

Renderização, seleção, cópia e highlights de versículos.

## Placeholders no texto

| Marcador | Significado |
|----------|-------------|
| `{{slug}}` | Referência cruzada |
| `[[slug]]` | Título inline |

Fonte: `app/utils/bible/versePlaceholders.ts`

### `useProcessedVerseParts`

`app/composables/bible/useProcessedVerseParts.ts` → partes `text` | `reference` | `title`.

Usado em `Verse.vue`, `Title.vue`.

### Títulos de seção

`Verse.titles[]` com `position: 'start' | 'end'` → `BibleChapterTitle`.

O tipo `table_header` é o cabeçalho de uma tabela dentro do versículo (ex.: `Tribo: Chefe` em Números 1, NTLH): sai em negrito, com a fonte do texto, e não é um título do capítulo. Dentro do versículo ele é inline (`<span>`), para a linha da seleção e o fundo do highlight também o cobrirem; antes do primeiro versículo, é um `<p>`.

### Cópia plain text

`getPlainVerseText(verse)` na cópia, na comparação de versões e no versículo do dia: tira os marcadores, mas mantém o texto de `table_header`, que faz parte do versículo. Os outros títulos ficam de fora.

## Versículos agrupados

Algumas versões (ex.: NTLH) juntam versículos num bloco: `number: 5`, `number_end: 16`. Helpers em `app/utils/bible/verseRange.ts`.

- O elemento do bloco é `#v5`; um hash `#v9` foca o bloco que contém o 9.
- Selecionar o bloco seleciona 5 a 16, então highlights e comparação continuam por número.
- Nunca procure um versículo com `verse.number === n`: use `findVerseByNumber` ou `filterVersesInRange`.

## Seleção — `useSelectedVerses`

| API | Descrição |
|-----|-----------|
| `toggleVerse(n \| n[])` | Toggle seleção; um bloco passa todos os seus números |
| `hasSelection` | Painel `BibleSelectedVerses` |
| `formattedReference(book, chapter)` | Ex.: `João 3:16-18` |
| `copySelectedVerses(params)` | Texto + ref + URL |

`formatVerseReference([1,2,3,5])` → `"1-3,5"` — testes em `test/unit/`.

## Comparar versões — `useCompareChapterVersions`

`app/composables/bible/useCompareChapterVersions.ts`, usado por `SelectedVersesCompareVersions.vue` (dentro do painel de seleção).

- Busca o mesmo capítulo em outra versão sob demanda: `loadVersion(versionId)` via `chapterService.show` (imperativo, client).
- Estado por versão: `loading` | `loaded` | `error` — a UI precisa tratar os três.
- Não refaz fetch de versão já carregada ou em andamento.
- `getComparedVerses(versionId, numbers)` devolve `{ label, text }` sem placeholders; um bloco agrupado aparece uma vez só, e versículo inexistente vem com `text: null`.
- Livro/capítulo/seleção vêm do `useSelectedVersesContext()` ([Chapter reader](./chapter-reader.md#contextos-provideinject)).

## Imagens da seleção — `VerseImageGrid`

Abaixo dos botões de ação do painel, `VerseImageGrid` mostra as imagens da passagem selecionada no idioma da versão atual, e o clique abre o `VerseImageModal`.

- `buildPassageId(book, chapter, verses)` (`app/utils/bible/passageId.ts`) monta `PSA.23.1` / `PSA.23.1-3`. Seleção salteada vira o intervalo que a cobre (1 e 3 → `1-3`), porque a YouVersion só aceita uma passagem por requisição; seleção vazia → `null`.
- `useVerseImages` espera 300ms após a última mudança da seleção e cancela a requisição anterior. O bloco fica sempre visível, sem skeleton; sem arte, mostra um texto.
- No `< lg`, arrastar o cabeçalho do painel (`useBottomSheetExpansion`) para cima expande o bottom sheet; para baixo, volta à altura normal e, a partir dela, limpa a seleção.

Detalhes: [Verse images](./verse-images.md).

## Highlights

- Service: `useVerseHighlightService` (localStorage)
- Composable: `useVerseHighlights(chapterKey, selectedVerses)`
- Chave: `{book}.{chapter}.{version}` uppercase — ex. `JHN.3.ACF`
- Schema: `verseHighlightsStorageSchema` (tipo); a leitura valida cada destaque com `verseHighlightSchema` e descarta só os inválidos

Persistência: [Persistence patterns](../../core/persistence-patterns.md).

## Foco — hash `#vN`

`useVerseFocus` + `id="v{n}"` em `Verse.vue`. Ver [urls-and-references.md](./urls-and-references.md).

## Referências cruzadas

`VerseReference.vue` + tipo `VerseReference` → navega com `useNavigateToBible`.

## Diagrama

```mermaid
stateDiagram-v2
  [*] --> Idle
  Idle --> Selected: click
  Selected --> Highlighted: cor
  Idle --> Focused: hash #vN
  Focused --> Idle: scroll/overlay
```

## Onde mexer

| Feature | Arquivos |
|---------|----------|
| Novo placeholder | `versePlaceholders.ts`, `useProcessedVerseParts` |
| Painel seleção | `SelectedVerses.vue`, `useSelectedVerses` |
| Comparar versões | `SelectedVersesCompareVersions.vue`, `useCompareChapterVersions` |
| Imagens da seleção | `verse_images/VerseImageGrid.vue`, `useVerseImages`, `passageId.ts` |
| Expandir painel `< lg` | `useBottomSheetExpansion`, `utils/bible/bottomSheet.ts` |
| Highlight | `useVerseHighlightService`, UI de cores |
| Tooltip ref | `VerseReference.vue` |
