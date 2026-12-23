import { RichContentRenderer } from '@/components/rich/RichContentRenderer'
import { PRODUCT_GRID_CLASSNAME } from '@/lib/grid/breakpoints'
import type { GridSlot } from '@/types/grid'
import { ProductTile } from './ProductTile'

// Two rows at the widest (4-column) layout cover the above-the-fold area on common desktop heights.
const EAGER_COUNT = 8

export function ProductGrid({ slots }: { readonly slots: readonly GridSlot[] }) {
  return (
    <ul className={PRODUCT_GRID_CLASSNAME}>
      {slots.map((slot, index) =>
        slot.kind === 'product' ? (
          <li key={slot.key}>
            <ProductTile product={slot.product} eager={index < EAGER_COUNT} />
          </li>
        ) : (
          <RichContentRenderer key={slot.key} placement={slot.placement} />
        ),
      )}
    </ul>
  )
}
