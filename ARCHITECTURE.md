# Architecture — Product Listing Page

Written for: the reviewer deciding whether this design is right before any code is written.

Status: proposal. Open decisions are marked **DECISION** and need an answer before Phase 1.

Produced in Phase 0 of `PROMPTS.md` by Claude Code, under the contract in `AGENTS.md`. Once the
decisions in §7 are settled, this file is the spec the later phases implement — if an implementation
turn departs from it, the departure gets called out in that turn rather than silently applied.

---

## 1. Module boundaries and data flow

```
fakestoreapi.com
      │
      ▼
lib/api/productApi.ts          fetch + validate + map to domain types. Only module that knows the API exists.
      │  Product[], string[]
      ▼
features/plp/usePlpProducts.ts  owns: fetch-once, category state, paging, derived visible list, status
      │  visibleProducts, status, hasMore, loadMore, category, setCategory
      ├──► features/plp/useColumnCount.ts ──► columnCount
      │
      ▼
lib/grid/buildGridItems.ts      PURE. (products, placements, columnCount) → GridSlot[]
      │  GridSlot[]  (product slots + rich slots, in render order)
      ▼
components/product/ProductGrid.tsx   maps slots. Knows only two kinds: 'product' and 'rich'.
      │                 │
      ▼                 ▼
ProductTile       components/rich/RichContentRenderer.tsx   registry lookup by type
                        │
                        ▼
                  components/rich/PromoBanner.tsx          (one concrete rich type)
```

Page composition:

```
app/page.tsx          Server Component. Renders <PlpView /> only. No logic.
features/plp/PlpView  'use client'. Wires the hooks to CategoryFilter, ProductGrid, InfiniteSentinel and the states.
```

The client boundary sits at `PlpView` because fetching, filter state and the IntersectionObserver are all client-side. `page.tsx` stays a Server Component.

### Responsibilities, one line each

| Unit | Responsibility | Must NOT |
|---|---|---|
| `productApi` | HTTP, validation, domain mapping, typed errors | Import React, hold state |
| `usePlpProducts` | Orchestration state | Know the URL shape or render anything |
| `buildGridItems` | Decide slot order, including rich placement | Import React, read the DOM, know concrete rich types |
| `ProductGrid` | Lay out slots with CSS grid | Reference `promoBanner` or any concrete rich type |
| `RichContentRenderer` | Map `type` → component | Know placement rules |
| `PromoBanner` | Render its own props | Know its position |

---

## 2. Types

### Product (`types/product.ts`)

```ts
export type Product = {
  readonly id: number
  readonly title: string
  readonly price: number
  readonly description: string
  readonly category: string
  readonly image: string
  readonly rating: { readonly rate: number; readonly count: number }
}
```

### Rich content (`types/grid.ts`)

Typed per component, not `Record<string, unknown>`. A placement with the wrong props for its type becomes a compile error.

```ts
export type PromoBannerProps = {
  readonly title: string
  readonly body: string
  readonly ctaLabel: string
  readonly ctaHref: string
}

// Single source of truth. Adding a rich type = add one entry here.
export type RichContentPropsMap = {
  promoBanner: PromoBannerProps
}

export type RichContentType = keyof RichContentPropsMap

// Distributive over the map, so `type` and `props` stay correlated.
export type RichContentPlacement = {
  [K in RichContentType]: {
    readonly id: string
    readonly type: K
    readonly afterRow: number // 1-based visual row; insert after it
    readonly props: RichContentPropsMap[K]
  }
}[RichContentType]
```

### Grid slots (`types/grid.ts`)

```ts
export type GridSlot =
  | { readonly kind: 'product'; readonly key: string; readonly product: Product }
  | { readonly kind: 'rich'; readonly key: string; readonly placement: RichContentPlacement }
```

Keys are prefixed (`p-${id}`, `r-${placementId}`) so a product id can never collide with a placement id.

### Plp state (`features/plp/usePlpProducts.ts`)

```ts
export type PlpStatus =
  | { readonly kind: 'loading' }
  | { readonly kind: 'error'; readonly message: string }
  | { readonly kind: 'ready' }
```

Status is a discriminated union. There are no separate `isLoading` / `isError` booleans that could disagree.

---

## 3. Composing the grid: `buildGridItems`

```ts
export function buildGridItems(
  products: readonly Product[],
  placements: readonly RichContentPlacement[],
  columnCount: number,
): GridSlot[]
```

Algorithm:

1. Clamp `columnCount` to at least 1.
2. For each placement, in config order:
   - Skip if `afterRow` is not a positive integer (invalid config, ignored rather than thrown).
   - `insertAt = afterRow * columnCount`.
   - Skip if `insertAt > products.length`. The row has not been loaded yet, so the banner is not shown. This is intentional: a banner never appears stranded mid-row.
   - Otherwise bucket it under `insertAt`. Several placements may share an index; they keep config order.
3. Walk `i` from `0` to `products.length` inclusive. At each `i`, emit that bucket's rich slots, then the product at `i` if it exists.

Properties this gives us:

- **Responsive by construction.** `columnCount` is an input, so a breakpoint change recomputes slots and the banner lands on the correct visual row.
- **Pure and O(n + p).** Trivially unit-testable, no React import.
- **Type-agnostic.** It never inspects `placement.type`. It only reads `afterRow`.
- **Partial rows are fine.** `insertAt` is always a row boundary, so the banner never splits a row even when the last loaded row is incomplete.

`ProductGrid` calls it inside `useMemo` keyed on `[visibleProducts, placements, columnCount]`.

---

## 4. Rich content registry

```ts
// components/rich/RichContentRenderer.tsx
type RichRegistry = { [K in RichContentType]: ComponentType<RichContentPropsMap[K]> }

const registry: RichRegistry = {
  promoBanner: PromoBanner,
}
```

Rendering a placement:

```ts
const Component = registry[placement.type]
// TypeScript cannot correlate the union with the registry lookup here,
// so one narrow cast is needed. It is the only cast in the rich path.
```

That single cast is the one exception to AGENTS.md §4 rule 7. It is justified because the correlation is guaranteed by the type of `RichContentPlacement`, and it will carry a comment saying so. Any other approach needs either `any` or a type-level generic that adds more code than it removes.

Unknown types (possible if config is loaded from JSON in future) render `null` and log a dev-only warning. They do not throw.

### What adding a second rich type touches

Example: an inline category header `categoryHeader`.

| File | Change |
|---|---|
| `components/rich/CategoryHeader.tsx` | New component (new file) |
| `types/grid.ts` | One entry in `RichContentPropsMap` |
| `components/rich/RichContentRenderer.tsx` | One entry in `registry` |
| `config/richContent.ts` | One placement, if used |
| `ProductGrid.tsx`, `buildGridItems.ts`, `usePlpProducts.ts` | **Nothing** |

The compiler enforces the registry: adding a key to `RichContentPropsMap` without a registry entry is an error.

---

## 5. Column count and breakpoints

Breakpoints mirror Tailwind defaults so the CSS and the JS agree:

| Width | Columns | Tailwind class |
|---|---|---|
| < 640px | 1 | (base) `grid-cols-1` |
| ≥ 640px | 2 | `sm:grid-cols-2` |
| ≥ 768px | 3 | `md:grid-cols-3` |
| ≥ 1024px | 4 | `lg:grid-cols-4` |

`lib/grid/breakpoints.ts` exports one table `GRID_BREAKPOINTS` used by `useColumnCount`. Tailwind class names are static strings and cannot be imported, so the table and the class names are kept in sync by a test that reads both.

`useColumnCount` uses `matchMedia` listeners, not `window.innerWidth` on resize. It returns `1` on the first render (server and first client render), then updates in an effect. This avoids hydration mismatch.

---

## 6. Filtering and infinite scroll

### Shared state

```ts
// inside usePlpProducts
const [all, setAll]            = useState<readonly Product[] | null>(null)   // fetched once
const [category, setCategory]  = useState<string | null>(null)               // null = All
const [pageCount, setPageCount] = useState(1)

const filtered = useMemo(
  () => (all && category ? all.filter(p => p.category === category) : all ?? []),
  [all, category],
)
const visibleProducts = useMemo(
  () => filtered.slice(0, pageCount * PAGE_SIZE),
  [filtered, pageCount],
)
const hasMore = visibleProducts.length < filtered.length
```

### What resets when the category changes

Changing or clearing the category does three things in one event handler: sets `category`, sets `pageCount` to `1`, and nothing else. The accumulated list is derived, so it resets automatically. No fetch happens. Nothing is cleared manually.

### Infinite scroll

- `loadMore` increments `pageCount` if `hasMore` and not already loading.
- A `useRef` guard (`isLoadingMore`) blocks concurrent calls.
- `useInfiniteScroll` attaches an `IntersectionObserver` to a sentinel with a `rootMargin` of about `200px`. It disconnects on unmount and whenever `hasMore` is false.

### Deduplication

`appendUnique(existing, incoming)` uses a `Set` of ids. With the current design, duplicates cannot occur because `visibleProducts` is a prefix slice of a fixed array. The helper is defensive: it keeps the no-duplicates guarantee if a future real paginated backend is swapped in. I am stating this plainly so nobody mistakes a guard for the reason the requirement is met.

---

## 7. Decisions

### DECISION A — how category filtering gets its data (needs your answer)

This conflicts with two other documents, so it has to be settled first.

- `AGENTS.md` §3 says: fetch once, paginate on the client.
- `PROMPTS.md` Phase 3 says: refetch via `getProductsByCategory` on every change, with an `AbortController` race guard.

**Option 1: client-side filter (recommended).** Filter the fetched array with `p.category === category`. Pros: one network request, no race condition, `getProductsByCategory` unused, consistent with §3. Cons: it does not exercise the per-category endpoint, so the race-guard requirement in Phase 3 becomes moot. The filter is still real and still applies with no refresh, which is what the assignment asks for.

**Option 2: per-category fetch.** Pros: mirrors what a real backend would do, so it shows more API integration. Cons: a stale-response race that must be guarded, one extra request per click, and it needs an exception to the fetch-once rule.

If you choose Option 1, I will change `PROMPTS.md` Phase 3 and `AGENTS.md` §3 to match, and drop the race guard requirement. If you choose Option 2, the fetch-once rule in §3 needs an explicit exception.

### DECISION B — `PAGE_SIZE` (recommended change)

`AGENTS.md` §3 sets `PAGE_SIZE = 4`. At 4 columns, `afterRow: 2` needs 8 loaded products. With a page of 4, the banner is not visible on first load on desktop. It only appears after the first scroll, which weakens the demo.

Recommendation: `PAGE_SIZE = 8`. At 4 columns that is two full rows per page, the banner shows on first load, and 20 products still produce three pages, so infinite scroll is still visible. The row-boundary rule means 8 is not required for correctness; it is chosen for what the first screen shows.

### DECISION C — loading-more indicator (minor)

With client-side slicing, "load more" is synchronous and the spinner would flash for a single frame. Recommendation: keep the `aria-live="polite"` region for screen readers, but do not show a spinner, and do not add an artificial delay. The "end of results" line stays.

---

## 8. Rejected alternatives

1. **React Query / TanStack Query for fetching.** Rejected. There is one request, no cache to share, and the dependency needs justifying under AGENTS.md §2. A plain hook is enough.
2. **Global store (Redux, Zustand, context) for PLP state.** Rejected. State is local to one page with no sharing. A hook owns it.
3. **Rich content as `children` or a slot prop passed from `page.tsx`.** Rejected. It would move placement logic out of the grid and into composition code, which breaks the "config alone changes position" rule.
4. **Storing placements on each product (CMS-style).** Rejected. Placement is a page-level concern, not a product property, and the brief asks for a local config.
5. **Using a global product index (`afterIndex: 8`) instead of `afterRow`.** Rejected. A fixed index breaks at every breakpoint. Row-based placement with `columnCount` is what makes the layout responsive.

---

## 9. Edge cases the implementation must cover

| Case | Expected behaviour |
|---|---|
| `products` is empty | Empty state shown by `PlpView`. `buildGridItems` returns `[]` |
| `afterRow` is 0, negative, or fractional | Placement ignored |
| Placement's row not yet loaded | Not rendered. Appears when the row fills |
| Two placements on the same row | Both render, in config order |
| Column count changes mid-scroll | Slots recompute. Banner moves to the correct row |
| Category changes while a banner is visible | Visible list resets to page 1. Banner appears again only if its row is loaded |
| Unknown rich `type` | Renders `null`, dev warning, no throw |
| Fetch fails | `status.kind === 'error'`, retry button |
| Category with zero products (cannot happen with this dataset, but handled) | Empty state |

---

## 10. Open questions

1. Decision A: client-side or per-category fetch?
2. Decision B: accept `PAGE_SIZE = 8`?
3. Decision C: drop the spinner for load-more?
4. Should the selected category be reflected in the URL (`router.replace`, `scroll: false`)? The brief does not require it. Default: no.
