import { ProductTileSkeleton } from '@/components/product/ProductTileSkeleton'
import { PRODUCT_GRID_CLASSNAME } from '@/lib/grid/breakpoints'

const SKELETON_COUNT = 8

export function LoadingState() {
  return (
    <div aria-busy="true">
      <p role="status" className="sr-only">
        Loading products…
      </p>
      <ul className={PRODUCT_GRID_CLASSNAME} aria-hidden="true">
        {Array.from({ length: SKELETON_COUNT }, (_, i) => (
          <li key={i}>
            <ProductTileSkeleton />
          </li>
        ))}
      </ul>
    </div>
  )
}
