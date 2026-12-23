import { useMemo } from 'react'
import { ProductGrid } from '@/components/product/ProductGrid'
import { EmptyState } from '@/components/states/EmptyState'
import { LoadMoreStatus } from '@/components/ui/LoadMoreStatus'
import { richContentConfig } from '@/config/richContent'
import { buildGridItems } from '@/lib/grid/buildGridItems'
import type { Product } from '@/types/product'
import { useColumnCount } from './useColumnCount'
import { useInfiniteScroll } from './useInfiniteScroll'

type PlpResultsProps = {
  readonly category: string | null
  readonly visibleProducts: readonly Product[]
  readonly hasMore: boolean
  readonly isLoadingMore: boolean
  readonly loadMore: () => void
}

// Only mounted once products are ready, so these hooks never run against a half-loaded page.
export function PlpResults({
  category,
  visibleProducts,
  hasMore,
  isLoadingMore,
  loadMore,
}: PlpResultsProps) {
  const columnCount = useColumnCount()
  const slots = useMemo(
    () => buildGridItems(visibleProducts, richContentConfig, columnCount),
    [visibleProducts, columnCount],
  )
  const sentinelRef = useInfiniteScroll(loadMore, visibleProducts)

  if (visibleProducts.length === 0) return <EmptyState category={category} />
  return (
    <>
      <ProductGrid slots={slots} />
      <LoadMoreStatus hasMore={hasMore} isLoadingMore={isLoadingMore} sentinelRef={sentinelRef} />
    </>
  )
}
