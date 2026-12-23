# AGENTS.md

Operating contract for AI coding agents working in this repository.
Read this file in full before any task. If a request conflicts with this file, say so and ask.

**Agent in use: Claude Code.** Claude Code loads this file automatically as project instructions on
every turn, so there is no separate `CLAUDE.md` — this file is the single contract. The phase-by-phase
prompts live in `PROMPTS.md`; the design they implement lives in `ARCHITECTURE.md`.

---

## 1. What we are building

A mock e-commerce **Product Listing Page (PLP)**. Single page, no cart, no checkout, no auth.

Required features:

| Feature | Requirement |
|---|---|
| Product grid | Responsive; adapts desktop → tablet → mobile |
| Product tile | Image, title, price, customer rating, Add to Cart button (no cart logic) |
| Filtering | At least category filter; apply + clear with **no page refresh** |
| Infinite scroll | Progressive loading; **no duplicates**; stops cleanly at the end |
| Rich product grid | Full-width component (e.g. promo banner) injected into the grid at a **config-driven** row |
| States | Loading, empty, error |

Explicit non-goals — do **not** build these unless asked:
- Shopping cart, wishlist, auth, checkout, product detail page
- Server-side rendering optimisation, CDN/image pipelines, analytics
- Exhaustive test suites (a focused set of unit tests only — see §7)
- Visual polish, animation libraries, design systems, dark mode

Priority order when trading off: **functionality > architecture > usability > visual design.**

---

## 2. Stack

- **Next.js** (App Router) + **React** + **TypeScript** (`strict: true`)
- **Tailwind CSS** for styling
- **Vitest** + **React Testing Library** for the small test set
- Package manager: **npm**
- Node 20+

Do not add a dependency without stating why in your response. Default to zero new deps.
Specifically: no Redux, no MUI/Chakra, no lodash, no axios, no framer-motion.
`@tanstack/react-query` is permitted **only if** you justify it over a plain hook.

---

## 3. Data source — Fake Store API

Base URL: `https://fakestoreapi.com`

| Endpoint | Returns |
|---|---|
| `GET /products` | All products (~20) |
| `GET /products/categories` | `string[]` of category names |
| `GET /products/category/{name}` | Products in one category |

Product shape:

```ts
type Product = {
  id: number
  title: string
  price: number
  description: string
  category: string
  image: string
  rating: { rate: number; count: number }
}
```

**Known constraint — read this before building infinite scroll.**
Fake Store API has **no real pagination**. `?limit=` only truncates from the top; there is no
`offset`/`page`. The dataset is ~20 products.

Required approach: fetch the matching set **once**, hold it in a source-of-truth array, and
**paginate on the client** in pages of `PAGE_SIZE` (default **4**, so infinite scroll is visible
with a 20-item dataset). Isolate this behind a repository/service module so that swapping in a
truly paginated backend touches **one file only**. Document the trade-off in the README.

Never hardcode product data into components. Never call `fetch` from inside a component — all
network access lives in the data layer (§4).

---

## 4. Architecture rules

Target structure:

```
src/
  app/
    page.tsx                 # composition only — no logic
    layout.tsx
  components/
    product/                 # ProductGrid, ProductTile, ProductTileSkeleton
    filters/                 # CategoryFilter
    rich/                    # RichContentRenderer + concrete rich components
    states/                  # LoadingState, EmptyState, ErrorState
    ui/                      # tiny shared primitives
  features/plp/
    usePlpProducts.ts        # orchestration hook: filter + paging + states
    useInfiniteScroll.ts     # IntersectionObserver sentinel hook
    useColumnCount.ts        # current grid column count per breakpoint
  lib/
    api/productApi.ts        # ONLY place that talks to fakestoreapi.com
    grid/buildGridItems.ts   # pure: products + config -> renderable slot list
  config/
    richContent.ts           # the config-driven insertion config
  types/
    product.ts
    grid.ts
```

Hard rules:

1. **Data layer isolation.** `lib/api/productApi.ts` is the only module that knows the API exists.
   It returns domain types, never raw responses.
2. **Pure grid composition.** `buildGridItems()` is a pure function with no React import. It takes
   `(products, richConfig, columnCount)` and returns a flat, ordered array of discriminated-union
   slots. It is unit-testable in isolation. **All rich-content placement logic lives here.**
3. **The grid never branches on component type.** `ProductGrid` maps slots and delegates rich slots
   to `RichContentRenderer`, which looks the type up in a registry object. Adding a new rich
   component type must require: one new component file + one registry entry + one config entry.
   **Zero changes to `ProductGrid`.**
4. **Config drives placement.** Changing the banner from "after row 2" to "after row 4" must be a
   one-line edit in `src/config/richContent.ts` and nothing else. This will be demonstrated live.
5. **No logic in `page.tsx`.** Composition only.
6. **Discriminated unions over optional fields** for slot and state modelling.
7. **No `any`.** No `as` casts except at the API boundary with a validation comment.
8. Components are presentational; hooks own state. Keep component files under ~120 lines.

---

## 5. Specific implementation guidance

**Rich content config** should look roughly like:

```ts
export type RichContentPlacement = {
  id: string
  type: 'promoBanner'        // extend this union to add types
  afterRow: number           // 1-based row index; insert after this row
  props: Record<string, unknown>
}
export const richContentConfig: RichContentPlacement[] = [
  { id: 'promo-1', type: 'promoBanner', afterRow: 2, props: { ... } },
]
```

**Row maths must be responsive.** `afterRow: 2` means after 2 *visual* rows, so the insertion index
is `afterRow * columnCount`, where `columnCount` comes from `useColumnCount()` (matchMedia or
ResizeObserver, matching the Tailwind breakpoints exactly). Full-width slots render with
`className="col-span-full"`. A placement whose row has not been reached yet is simply not inserted.

**Infinite scroll:** `IntersectionObserver` on a sentinel element below the grid. Guard against
concurrent loads with an `isLoadingMore` ref. Deduplicate by product `id` when appending (use a
`Set`). Unobserve/disconnect on unmount and when `hasMore` is false. Render nothing (or an
"end of results" line) instead of the sentinel when exhausted.

**Filtering:** changing category resets paging to page 1 and clears accumulated products. Must not
navigate or reload. Reflecting the filter in the URL query string is a nice-to-have; if you do it,
use `router.replace` with `scroll: false`.

**Accessibility baseline:** semantic `<ul>/<li>` for the grid, `alt` text on images, real `<button>`
elements, visible focus rings, `aria-live="polite"` on the loading-more region.

**Images:** Fake Store API images are remote — add `fakestoreapi.com` to `images.remotePatterns` in
`next.config.ts` if using `next/image`, otherwise use `<img>` and say why.

---

## 6. Workflow rules for the agent

- **Plan before code.** For any task touching more than two files, present a short numbered plan and
  the file list first, then implement. Plan mode (`shift+tab` twice) is the preferred way to do this:
  it forces the plan to be approved before anything is written.
- **One feature per turn.** Do not implement future phases early. Do not refactor files unrelated to
  the current task.
- **State assumptions explicitly** at the end of each turn, under an `## Assumptions` heading.
- After each phase, run `npm run lint && npm run typecheck && npm test` and report real output.
  **Never claim something passes without running it.** If it fails, fix it before reporting done.
- Keep diffs reviewable. No drive-by renames, no reformatting untouched files.
- If a requirement is ambiguous, pick the simplest reading, implement it, and flag the ambiguity —
  do not stall.
- Never commit secrets. There are no secrets in this project; do not add `.env` handling.
- Do not add comments that restate the code. Comment only non-obvious *why*.

### Claude Code specifics

- **Do the implementation phases in the main session, not in subagents.** This work is reviewed diff
  by diff; a subagent returns a summary instead of a readable trail. Exploration and research may be
  delegated.
- **Use the `/code-review` skill for Phase 6** rather than an ad-hoc review prompt, then decide which
  findings to accept.
- **Edit over rewrite.** Prefer `Edit` on existing files; do not `Write` a whole file to change a few
  lines.
- **Do not create or commit anything not asked for** — no scratch files, no extra docs, no commits
  unless the request says to commit.
- Hooks or permission prompts may block a tool call. If something is blocked, do the rest of the task
  and say plainly what is blocked and why.

---

## 7. Testing scope

Comprehensive testing is explicitly out of scope. Write only:

1. `buildGridItems` — placement correctness across column counts, multiple placements, placements
   beyond the loaded range, empty product list.
2. Deduplication logic in the paging hook.
3. One render test for `ProductTile` (renders title, price, rating, button).

That is the whole suite. Do not expand it unprompted.

---

## 8. Definition of done for the project

- `npm run dev` serves a working PLP with no console errors or React warnings.
- Grid is responsive at 375px, 768px and 1280px.
- Category filter applies and clears without a refresh.
- Scrolling loads more products, never duplicates, and stops at the end.
- Banner appears after the configured row; editing `afterRow` moves it with no other change.
- Loading, empty and error states are all reachable and visually distinct.
- `tsc --noEmit`, `lint` and `test` all pass clean.
- README documents architecture, the config-driven rich grid, how to add a new rich type, and the
  known limitations.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
