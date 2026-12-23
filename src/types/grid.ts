import type { Product } from './product'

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

// Keys are prefixed (`p-${id}`, `r-${placementId}`) so a product id can never collide with a placement id.
export type GridSlot =
  | { readonly kind: 'product'; readonly key: string; readonly product: Product }
  | { readonly kind: 'rich'; readonly key: string; readonly placement: RichContentPlacement }
