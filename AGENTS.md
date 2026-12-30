# AGENTS.md — Bibleasy Frontend

Rules for AI agents and contributors. This file is loaded into every agent session, so it holds only what can't be learned by reading the code: commands, conventions, gotchas and the definition of done.

How each part works — decisions, flows, patterns — lives in [`docs/`](./docs/README.md) (Portuguese prose). For reader work start at [`docs/domains/bible/overview.md`](./docs/domains/bible/overview.md); for tests, [`docs/testing/vitest.md`](./docs/testing/vitest.md).

## Product

- **Bibleasy** — Nuxt 4 web app for reading the Bible online ([bibleasy.com](https://bibleasy.com)).
- Consumes the REST API of [bibleasy-backend](https://github.com/viniciusrvcruz/bibleasy-backend); local dev needs it running.
- **UI language is pt-BR**: visible strings, `aria-label`s, meta descriptions, schema.org.
- **English** for code comments, commits, this file and `docs/testing/`. The rest of `docs/` is Portuguese.

## Stack

Nuxt 4 (Vue 3, `<script setup>`, TypeScript) · Tailwind CSS v4 + DaisyUI · PrimeVue (Aura) for complex widgets · Pinia · Zod v4 · `@nuxt/icon` behind a local `Icon` wrapper · `@nuxtjs/seo` + PWA · Vitest + `@nuxt/test-utils`.

No ESLint in-repo: `nuxt typecheck` is the static check; match surrounding style.

## Commands

Run everything **inside the Docker container** `bible_frontend` (Node 24, port 3000). Host npm only if Docker is unavailable or the user asks.

```bash
cp .env.example .env              # first time only
docker compose up -d              # the container is often stopped — start it first

docker compose exec -T bible_frontend npm install
docker compose exec -T bible_frontend npm run dev          # http://localhost:3000
docker compose exec -T bible_frontend npx nuxt typecheck
docker compose exec -T bible_frontend npm run test:unit    # Node, fast
docker compose exec -T bible_frontend npm run test:nuxt    # Nuxt runtime + happy-dom
docker compose exec -T bible_frontend npm run test:e2e     # full server, slow (~45s+ setup)
docker compose exec -T bible_frontend npm test             # all three projects (what CI runs)
docker compose exec -T bible_frontend npm run build
docker compose exec -T bible_frontend npx vitest run --project nuxt <file>   # one file
```

`-T` disables the TTY for non-interactive runs. CI (`.github/workflows/ci.yml`) runs typecheck → `npm test` → build.

Env: `NUXT_PUBLIC_API_BASE_URL` must be reachable from the **browser** (`http://localhost:8080`); `NUXT_API_BASE_URL` is for SSR inside `bible_network` (`http://bible_api:8080`). `NUXT_API_KEY` is server-only. New vars go through the Zod parser in `app/utils/env.ts` and `runtimeConfig`.

## Where code goes

Mirror the closest existing feature — same folder, same kind of file — before inventing a structure.

| Kind of code | Place |
|--------------|-------|
| UI | `app/components/<domain>/` (`bible`, `home`, `help`); `layout/` and `shared/` are cross-cutting |
| Reader behavior | `app/composables/bible/` |
| API calls | `app/composables/services/use<Resource>Service.ts` |
| Pure helpers | `app/utils/` (`utils/bible/` for book metadata, URLs, sitemap) |
| API shapes | `app/types/<entity>/<Entity>.schema.ts` (Zod) + `<Entity>.type.ts` (`z.infer`) |
| Tests | `test/unit/` or `test/nuxt/`, **mirroring `app/`** |

Logic that deserves a test lives in a composable or util; the SFC only wires it. `components/bible/chapter/index.vue` is already large — don't grow it with logic.

## Conventions

- **HTTP**: only through the shared `$api` instance. `useApiFetch<T>(url)` for SSR GETs; `useApi()` for mutations and client-only calls. No second client, no hardcoded URLs.
- **Types**: Zod schema first, types inferred. Never a hand-written interface that duplicates a schema.
- **Errors**: `createAppError(message, statusCode?)` from `app/utils/errors.ts` for user-facing failures.
- **Icons**: `<Icon icon="semantic_key">`; new icons go in `ICON_MAP` in `app/components/Icon.vue`. No raw Iconify strings or `NuxtIcon` in feature code. Prefer Lucide; brand-only glyphs go in `app/assets/icons/` (`bibleasy:` collection).
- **Styling**: DaisyUI semantic classes and Tailwind utilities used nearby. PrimeVue only where DaisyUI falls short; don't override Aura tokens.
- **Themes change color only.** Radius, size, depth and fonts are brand tokens shared by every theme ([`docs/core/components-and-ui.md`](./docs/core/components-and-ui.md#sistema-visual)). Radius by role: `rounded-chip` / `rounded-control` / `rounded-group` / `rounded-sheet` — no `rounded-lg`/`2xl`, no `btn-circle`. Depth by tone (`bg-ground` → `base-100` → `200` → `300`), not borders or shadows.
- **Comments**: none by default. Write one only for what the code can't show and a reader could undo by mistake: a browser quirk, the reason behind a magic number, a unit or sign, a value that must match another file. Don't narrate the code, label template sections, or repeat what a name, a test or `docs/` already says — flows and decisions go in `docs/`.
- **Provide/inject**: `provideXContext` / `useXContext` pairs with a typed `InjectionKey`; the consumer throws without a provider (see `useSelectedVersesContext.ts`).
- **Git**: branches `<type>/<kebab-description>` (`feat/`, `fix/`, `refactor/`, `docs/`, `chore/`); PRs target `develop`, which is merged into `main` for release. Conventional Commits in English. Don't commit, push or open PRs unless asked.

## Gotchas

Things that already bit someone.

- **Setup code also runs on the server.** `window`, `document`, `localStorage`, `matchMedia` and DOM listeners go in `onMounted` or behind `import.meta.client` — module-level code in composables included.
- **Every listener needs a cleanup** in `onBeforeUnmount`, with the same function reference. Global listeners otherwise leak across route changes.
- **Keyboard shortcuts are global and coexist**: letters/`1-3` open the search (`layouts/default.vue`), `←`/`→` switch chapters (`useChapterKeyboardNavigation`) and, inside the verse image modal, images (listener on its `<dialog>`). A new shortcut skips when `isInputFocused()`, when a modal is open, and with Ctrl/Alt/Shift/Meta, and goes in the shortcut table in [`docs/core/app-shell.md`](./docs/core/app-shell.md#atalhos-de-teclado).
- **Every modal is a `<dialog>`** opened with `showModal()`; no DaisyUI checkbox modals. `isModalOpen()` (`app/utils/helpers.ts`) and the back button rely on it. A PrimeVue `Popover` opened from inside one must render inside it (`append-to`): on `<body>` it is inert and behind the dialog.
- **Module-level state is a singleton** shared by every caller (`useHideOnScroll`, `useBibleFullscreen`). Intentional — but tests must reset it.
- **`useCookie` and `inject` only work during setup**, not in event handlers or timers.
- **Persisted keys are user data.** Renaming a cookie or localStorage key silently wipes every user's preferences, highlights or history. Migrate the old key or don't rename it.
- **URL shapes ripple** into `useNavigateToBible`, `useBibleReference`, `app/utils/bible/sitemapUrls.ts` (+ its test) and `server/api/__sitemap__/urls.ts`.
- **Every page needs the backend.** `layouts/default.vue` bootstraps versions and books and throws without them — dev and e2e need the API or mocks.
- **Don't `mockNuxtImport('useRouter')`** in tests — the Nuxt test runtime crashes on setup. Use `vi.spyOn(useRouter(), 'push')`.
- **The viewport is `viewport-fit=cover`.** A `fixed` element pinned to a screen edge must pad itself with `env(safe-area-inset-*)` (body padding doesn't reach it), or it ends up under the iPhone notch or home indicator ([`docs/core/app-shell.md`](./docs/core/app-shell.md)).
- **The Images API is `private`: no shared cache.** Verse image lists (`useVerseImages`) are fetched only on the client, never in SSR, `routeRules` (`swr`/`isr`/`prerender`), the build or anything another user reads from. Only the browser may keep them ([`docs/domains/bible/verse-images.md`](./docs/domains/bible/verse-images.md)).
- **`v-html` only for trusted backend content** (e.g. version copyright), never user input.

## Definition of done

1. **Scope** — everything asked, nothing unrelated mixed in. Out-of-scope problems you notice: mention them, don't fix them.
2. **Tests** — new behavior is tested in the cheapest Vitest project that can run it, including the guards (each early `return` is a case) and cleanup. A bug fix comes with a test that fails without it.
3. **UI** — pt-BR copy and `aria-label`s; keyboard-reachable controls; works on mobile and `lg+`, light and dark themes.
4. **Docs** — only when a **rule, decision or flow** changed (first of a new pattern, a gotcha, a cross-file flow, a shortcut/cookie/route). A new file following an existing pattern needs no doc. Docs must never **contradict** the code — fix stale statements you touch. General rules and gotchas belong here; the rest in the area's `docs/` file.
5. **Verified in Docker** — typecheck, `test:unit`, `test:nuxt` and build green; `test:e2e` too when SSR pages or `server/` changed. Check exit codes. Anything not run is reported as not run — never as passing.
