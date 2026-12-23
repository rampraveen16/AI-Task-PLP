'use client'

import { useRef, useState } from 'react'
import { CategoryFilter } from '@/components/filters/CategoryFilter'
import { ErrorState } from '@/components/states/ErrorState'
import { LoadingState } from '@/components/states/LoadingState'
import { PlpResults } from './PlpResults'
import { useCategories } from './useCategories'
import { usePlpProducts } from './usePlpProducts'

export function PlpView() {
  const [category, setCategory] = useState<string | null>(null)
  const { categories, retry: retryCategories } = useCategories()
  const plp = usePlpProducts(category)
  const resultsRef = useRef<HTMLDivElement>(null)

  // The Retry button unmounts as soon as loading starts, which would drop keyboard focus to
  // <body>. This region stays mounted, so hand focus to it.
  const retryProducts = () => {
    plp.retry()
    resultsRef.current?.focus()
  }

  return (
    <>
      <CategoryFilter
        categories={categories}
        selected={category}
        onSelect={setCategory}
        onRetry={retryCategories}
      />
      <div ref={resultsRef} tabIndex={-1} className="outline-none">
        {plp.status === 'loading' && <LoadingState />}
        {plp.status === 'error' && <ErrorState message={plp.error} onRetry={retryProducts} />}
        {plp.status === 'ready' && (
          <PlpResults
            category={category}
            visibleProducts={plp.visibleProducts}
            hasMore={plp.hasMore}
            isLoadingMore={plp.isLoadingMore}
            loadMore={plp.loadMore}
          />
        )}
      </div>
    </>
  )
}
