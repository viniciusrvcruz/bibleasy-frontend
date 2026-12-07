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

### Cópia plain text

`stripVersePlaceholders()` antes do clipboard.

## Seleção — `useSelectedVerses`

| API | Descrição |
|-----|-----------|
| `toggleVerse(n)` | Toggle seleção |
| `hasSelection` | Painel `BibleSelectedVerses` |
| `formattedReference(book, chapter)` | Ex.: `João 3:16-18` |
| `copySelectedVerses(params)` | Texto + ref + URL |

`formatVerseReference([1,2,3,5])` → `"1-3,5"` — testes em `test/unit/`.

## Comparar versões — `useCompareChapterVersions`

`app/composables/bible/useCompareChapterVersions.ts`, usado por `SelectedVersesCompareVersions.vue` (dentro do painel de seleção).

- Busca o mesmo capítulo em outra versão sob demanda: `loadVersion(versionId)` via `chapterService.show` (imperativo, client).
- Estado por versão: `loading` | `loaded` | `error` — a UI precisa tratar os três.
- Não refaz fetch de versão já carregada ou em andamento.
- `getVersePlainText(versionId, n)` devolve o texto sem placeholders.
- Livro/capítulo/seleção vêm do `useSelectedVersesContext()` ([Chapter reader](./chapter-reader.md#contextos-provideinject)).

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
| Highlight | `useVerseHighlightService`, UI de cores |
| Tooltip ref | `VerseReference.vue` |
