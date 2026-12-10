# Components and UI

Convenções de UI **compartilhadas**. Componentes específicos de cada domínio estão em `app/components/<domínio>/`.

## Organização de pastas

```
app/components/
├── layout/header/   # Core — chrome global
├── shared/          # Core — widgets reutilizáveis
├── Icon.vue         # Core — ícones semânticos
├── home/            # Domain Home
├── help/            # Domain Help
└── bible/           # Domain Bible
```

Regra: novo componente vai na pasta do **domínio** da feature. Só `layout/`, `shared/` e `Icon.vue` são core (shared infra).

### Registro Nuxt

`components/bible/chapter/index.vue` → `<BibleChapter>`. Prefira `index.vue` em subpastas coesas.

## Bibliotecas

| Necessidade | Escolha |
|-------------|---------|
| Botões, layout, temas | **DaisyUI** |
| Dialogs/inputs complexos | **PrimeVue** (Aura global) |
| Ícones | **`Icon`** — nunca `NuxtIcon` direto em features |
| Animação | Tailwind + `<Transition>` |

Config: `nuxt.config.ts`, estilos globais: `app/assets/css/main.css`.

**Tooltip × dropdown nativo**: o `v-tooltip` do PrimeVue é montado no `<body>`, e os dropdowns com `popover` nativo (menus do leitor) ficam na *top layer* do navegador, acima de qualquer `z-index`. Um tooltip nunca aparece por cima de um dropdown aberto. Por isso os botões da barra do leitor usam `v-tooltip.top` (os menus abrem para baixo), e dentro de um popover a dica é feita em CSS, não com `v-tooltip`.

## Ícones

`Icon.vue` — mapa `ICON_MAP`. Nova chave semântica aqui; não espalhar strings Iconify.

- Preferir **Lucide** (traço). Todo ícone de traço sai com `stroke-width` 2.25 via `thickenIconStroke` (`app/utils/icon.ts`), passado como `customize` ao `NuxtIcon` — é o que deixa os ícones "encorpados".
- Ícone próprio, sem equivalente nos sets públicos: SVG em `app/assets/icons/` (coleção local `bibleasy`, registrada em `nuxt.config.ts`) e chave `bibleasy:<nome>` no `ICON_MAP`. Desenhe com `stroke-width="2"` no próprio `<path>` para herdar o engrossamento. Ex.: `menu` (linha de baixo mais curta).
- Logo: `SharedLogoMark` — a logo real (`app/assets/images/logo.png`, tirada do `favicon.ico`, sem fundo). Cores fixas, não segue o tema; é decorativa (`alt=""`) porque sempre aparece ao lado do nome "Bibleasy".

## Sistema visual

Regra: **o tema troca só cor**. Forma, tamanho, profundidade e tipografia são da marca e valem para todos os temas — os nossos e os do DaisyUI. Os tokens ficam em `app/assets/css/main.css`, num bloco com seletores dobrados (`:root:root, [data-theme][data-theme]`) para vencer qualquer bloco de tema.

### Raios (por papel, nunca por aparência)

| Utility | Valor | Uso |
|---------|-------|-----|
| `rounded-chip` | 10px | chips, teclas, amostras de cor, toggles (`--radius-selector` do DaisyUI) |
| `rounded-control` | 14px | botões, inputs, botões de ícone, itens de menu (`--radius-field`) |
| `rounded-group` | 18px | grupo que segura controles (controle + 4px de padding), tiles |
| `rounded-sheet` | 24px | folha do leitor, painéis, cards, modais, popovers (`--radius-box`) |

- Cantos concêntricos: raio interno = raio externo − espaçamento (grupo 18 com `p-1` → botões 14).
- Nada totalmente redondo em controles: `btn-square`, não `btn-circle`. `rounded-full` só para pontos e barras finas.
- Não usar `rounded-lg`, `rounded-2xl` etc. em feature code — sempre um dos quatro tokens.

### Superfícies e profundidade

- `bg-ground` — fundo da página atrás das folhas. Temas da marca definem `--ground`; os do DaisyUI caem em `base-200`.
- `base-100` folha → `base-200` elevado (botões, grupos) → `base-300` ativo. Profundidade por **camadas de tom**, sem bordas extras.
- Sombra só no que flutua (popovers, doca do leitor no mobile, painel inferior). `--depth: 0` e `--noise: 0` globais.
- Botões encolhem para 0,97 ao clicar (`.btn:active`, desligado com `prefers-reduced-motion`).

### Tipografia

Fontes self-hosted (`@fontsource-variable/*`), importadas no topo do `main.css`:

| Utility | Fonte | Uso |
|---------|-------|-----|
| `font-sans` | Figtree | interface (padrão do body) |
| `font-display` | Bricolage Grotesque | títulos, números, marca; `h1` e `h2` já usam (em `@layer base`, então uma utility no heading ainda vence) |
| `font-serif` | Literata | texto bíblico — padrão do leitor (`bible-font-family`) |

### Cor

- O mel (`primary` no escuro, couro no claro) é reservado: ação principal da página e estados ligados. O texto bíblico não usa: número do versículo, ícone de referência e sublinhado da seleção ficam na cor do texto, atenuada (`base-content/60`). Botões do leitor ficam no tom neutro.
- `accent` = couro escuro da logo. Evite blocos grandes em `accent`: nos temas DaisyUI que não são da marca ele vira uma cor forte que destoa da página.

## Temas

- `@nuxtjs/color-mode` (cookie `nuxt-color-mode`, valor aplicado como `data-theme` no `<html>`)
- Temas da marca em `app/assets/css/custom-themes.css`. Eles **substituem** os `light`/`dark` do DaisyUI mantendo os nomes, para a preferência já salva continuar valendo. Só cores ali.
- `--ground` dos temas da marca fica fora dos blocos `@plugin "daisyui/theme"`: o `light` é o default e o DaisyUI também emite o bloco dele em `:where(:root)`, o que vazaria o fundo creme para os outros temas.
- `theme-color` do navegador acompanha `--app-ground` (`plugins/theme-color.client.ts`).
- UI: `ThemeSelectorPopover.vue` (header)
- Utilities CSS: `h-header`, `top-header`, `h-screen-header` — usadas principalmente no leitor Bible

## Header global

`components/layout/header/index.vue` — logo, tema, help, user menu, links Bible (consome domínio Bible indiretamente).

## Padrão de SFC

```vue
<script setup lang="ts">
// types → props/emits → composables → computed/refs → handlers → lifecycle
</script>
```

Comentários em inglês; strings visíveis em pt-BR.

## Modais: global vs local

| Modal | Pasta | Escopo |
|-------|-------|--------|
| `HelpSupportModal` | `help/support/` | Global — [Help](../domains/help/help-center.md) |
| `BibleSearchModal` | `bible/` | Global no layout — [Bible search](../domains/bible/search-and-selector.md) |
| `VersionModal`, `HistoryModal` | `bible/chapter/` | Local ao leitor |

## Criar componente

1. Identificar domínio pela rota/feature.
2. Abrir vizinho na mesma pasta de `components/`.
3. Lógica > ~15 linhas → composable (`composables/` ou `composables/bible/`).
4. Props tipadas via types Zod inferidos.

## Responsividade (referência Bible)

O leitor define breakpoints `lg:` para painel lateral vs modal — ver [Chapter reader](../domains/bible/chapter-reader.md). Outros domínios seguem Tailwind padrão do arquivo mais próximo.

## Assets

- `public/` — estáticos
- CSS entry único: `app/assets/css/main.css` (Tailwind v4)
