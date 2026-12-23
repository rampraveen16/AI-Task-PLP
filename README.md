# Product Listing Page

A mock e-commerce product listing page: responsive grid, category filter, infinite scroll, and a
config-driven rich content slot (a promo banner) injected into the grid. Next.js (App Router),
React, TypeScript (`strict`), Tailwind CSS. Data comes from [Fake Store API](https://fakestoreapi.com).

No cart, checkout, auth or product detail page. "Add to Cart" is a real button that does nothing.

## Run it

```bash
npm install
npm run dev          # http://localhost:3000
npm run lint
npm run typecheck    # runs `next typegen` first so generated route types exist
npm test
```

Node 20+ and npm.

## Architecture

```
src/
  app/page.tsx              composition only, no logic
  features/plp/             hooks + the client boundary (PlpView)
    usePlpProducts.ts       fetch, category, paging, loading/error state
    useInfiniteScroll.ts    IntersectionObserver sentinel
    useColumnCount.ts       live grid column count, read from Tailwind's own breakpoints
  lib/api/productApi.ts     the ONLY module that knows fakestoreapi.com exists
  lib/grid/buildGridItems.ts   pure: (products, placements, columnCount) -> slots
  lib/paging/pagination.ts     pure: dedupe-by-id append
  components/               presentational; product/, filters/, rich/, states/, ui/
  config/                   richContent.ts (placements), paging.ts (PAGE_SIZE)
  types/                    product, grid, categories
```

Data flow: `productApi` returns validated domain types, never raw responses. `usePlpProducts`
turns them into `visibleProducts`. `buildGridItems` turns those into an ordered list of slots, each
either `product` or `rich`. `ProductGrid` maps slots and nothing else.

## The config-driven rich grid

Placement lives in `src/config/richContent.ts`:

```ts
{ id: 'promo-1', type: 'promoBanner', afterRow: 2, props: { /* ... */ } }
```

`afterRow` counts **visual rows of products**, so the insertion index is `afterRow * columnCount`.
`columnCount` comes from `useColumnCount()`, so the banner lands on the right row at every
breakpoint and moves when the window is resized. Moving the banner from after row 2 to after row 1
is a one-line edit of `afterRow`; nothing else changes.

`buildGridItems` decides placement and never inspects `placement.type`. `ProductGrid` only branches
on `slot.kind` (`'product'` or `'rich'`) and delegates rich slots to `RichContentRenderer`, which
looks the type up in a registry. A placement whose row has not been loaded yet is not rendered; it
appears once enough products have loaded, so a banner never sits in the middle of a row.

### Adding a new rich content type

Four files, none of them the grid or the builder:

1. `src/components/rich/MyThing.tsx`: the component (props only; it does not know its position).
2. `src/types/grid.ts`: add one entry to `RichContentPropsMap`, e.g. `myThing: MyThingProps`.
3. `src/components/rich/RichContentRenderer.tsx`: add one entry to `registry`.
4. `src/config/richContent.ts`: add a placement.

Step 2 without step 3 is a compile error, so a missing registry entry cannot ship.
`ProductGrid.tsx`, `buildGridItems.ts` and `usePlpProducts.ts` are untouched. An unknown `type` at
runtime (for example from future JSON config) renders nothing and logs a dev warning; it does not throw.

## Filtering and infinite scroll

- **Filter.** Choosing a category fetches `GET /products/category/{name}`; "All" fetches
  `/products`. Nothing navigates or reloads. A slower earlier response can never overwrite a newer
  one: the previous request is aborted, and a late response is also ignored if its request was
  aborted.
- **Pagination is client-side.** Fake Store API has no real pagination (`?limit=` only truncates;
  there is no offset). So each result set is fetched once and then revealed in pages of
  `PAGE_SIZE` (4, in `src/config/paging.ts`) as a sentinel below the grid nears the viewport. Ids
  are deduplicated on append. Swapping in a truly paginated backend means changing `productApi.ts`
  and `usePlpProducts.ts`.
- Changing category, or retrying after an error, starts again at page 1.

## Known limitations

- Pagination is simulated (see above), so there is no first-page latency benefit.
- The selected category is not reflected in the URL.
- Each category click refetches; results are not cached.
- With `PAGE_SIZE = 4` and 4 columns, `afterRow: 2` needs 8 products, so the banner appears once a
  second page has loaded. The sentinel auto-fills a tall viewport, so on a typical desktop window
  this happens on first load; on a short window it appears after the first scroll.
- "Loading more" is brief: appending a client-side page is synchronous, so the indicator shows for
  roughly one frame. There is deliberately no artificial delay.
- The column-count table (`src/lib/grid/breakpoints.ts`) and the Tailwind classes on the grid must
  be kept in step by hand; Tailwind needs complete static class names, so they cannot be derived
  from one source. Breakpoint *widths* are read from Tailwind at runtime and cannot drift.
- Tests cover only `buildGridItems` placement, id-deduplication, and one `ProductTile` render test.
