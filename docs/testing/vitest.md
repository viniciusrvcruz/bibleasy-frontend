# Testing with Vitest

How tests are organized and the patterns that work in this codebase. Commands and CI steps are in [`AGENTS.md`](../../AGENTS.md#commands).

## Projects

Three projects in `vitest.config.ts`, following the [Nuxt testing docs](https://nuxt.com/docs/getting-started/testing):

| Project | Directory | Environment | Use for |
|---------|-----------|-------------|---------|
| `unit` | `test/unit/` | Node | Pure functions, Zod schemas, book metadata — no Nuxt runtime, no auto-imports |
| `nuxt` | `test/nuxt/` | Nuxt + happy-dom | Components, composables with lifecycle/DOM/auto-imports |
| `e2e` | `test/e2e/` | Node + Nuxt server | Real SSR pages, Nitro routes — slow (~45s+ setup) |

Pick the **cheapest project that can run the test**:

```mermaid
flowchart TD
  A[New code] --> B{Pure function?}
  B -->|Yes| C[test/unit/]
  B -->|No| D{Needs DOM, lifecycle or auto-imports?}
  D -->|Yes| E[test/nuxt/]
  D -->|No| F{Needs real SSR or Nitro?}
  F -->|Yes| G[test/e2e/]
  F -->|No| C
```

Rules:

- Paths **mirror `app/`**: `app/composables/bible/useX.ts` → `test/nuxt/composables/bible/useX.test.ts`. A file may have tests in both `unit/` and `nuxt/` when part of it is pure and part needs the DOM (e.g. `app/utils/helpers.ts`).
- Name files `*.test.ts`.
- `~/` points to `./app` in every project; only `nuxt` has auto-imports.
- Never mix `@nuxt/test-utils/runtime` and `@nuxt/test-utils/e2e` in the same file.
- `.env.test` is committed with fake values only; CI may override via secrets.
- Assert behavior, not implementation. Skip trivial code (getters, re-exports).

## Patterns

### Keep the decision pure, test it in `unit`

When behavior has non-trivial rules, put the decision in a pure function in `app/utils/` and keep the composable as thin glue. The rules get fast, exhaustive `unit` tests; the glue gets a few `nuxt` tests.

Example: `computeHideOnScroll` (`app/utils/bible/hideOnScroll.ts`, tested in `test/unit/utils/bible/hideOnScroll.test.ts`) vs `useHideOnScroll`. Same idea for `sitemapUrls.ts`, which was pulled out of the Nitro route so it doesn't need e2e.

### Composables with lifecycle hooks

Composables using `onMounted`, `inject` or `useRouter` need a component instance. Mount a minimal host:

```ts
const Host = defineComponent({
  setup() {
    useMyComposable(options)
    return () => h('div')
  },
})
const wrapper = await mountSuspended(Host)
// assert…  then wrapper.unmount() in afterEach
```

For `useXContext` consumers, the host calls `provideXContext(...)` first.

Reference: `test/nuxt/composables/bible/useChapterKeyboardNavigation.test.ts`.

### Keyboard and DOM events

Dispatch real events on the target the code listens to; assert `defaultPrevented` when the code should (or shouldn't) swallow the key:

```ts
const event = new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true })
window.dispatchEvent(event)
expect(event.defaultPrevented).toBe(true)
```

Cover every guard (input focused, modal open, modifiers, `repeat`) and that unmount removes the listener. Clean up appended DOM in `afterEach` (`document.body.innerHTML = ''`).

### Navigation

Spy on the real router:

```ts
const push = vi.spyOn(useRouter(), 'push').mockResolvedValue(undefined)
```

For code that calls `useNavigateToBible`, `vi.mock('~/composables/useNavigateToBible', …)` works (see `test/nuxt/components/bible/SearchModal.test.ts`).

### Mocks

- `mockNuxtImport('useVersionStore', () => …)` — replace an auto-import.
- `mockComponent('Icon', { … })` — stub child components.
- `registerEndpoint('/api/…', () => data)` — fake an endpoint for data fetching.
- `<dialog>` in happy-dom: spy `HTMLDialogElement.prototype.showModal` / `close` to toggle the `open` attribute (see `SearchModal.test.ts`).

### Module-level singletons

`useHideOnScroll` and `useBibleFullscreen` keep state at module level, so it survives between tests. Reset it in `afterEach` (`resetHideOnScrollState()`, `useFullscreen().disable()`).

## Troubleshooting

| Problem | Cause / fix |
|---------|-------------|
| `useRouter(...).afterEach is not a function` | `useRouter` was mocked with `mockNuxtImport`; the test runtime needs the real router. Spy on `push` instead |
| Passes alone, fails in the suite | Singleton not reset, or DOM/listeners left behind by a previous test |
| `useX is not defined` in `unit` | No auto-imports there — import explicitly or move the test to `nuxt` |
| `useXContext must be used within a provider` | The host component didn't call `provideXContext` |
| Fetch fails in e2e | The layout bootstrap needs the backend — mock endpoints or start the API |
| Slow test | Extract the logic to `utils/` and test it in `unit` |
| Env var missing | Check `.env.test` and `vitest.config.ts` |
| `service "bible_frontend" is not running` | `docker compose up -d` |
