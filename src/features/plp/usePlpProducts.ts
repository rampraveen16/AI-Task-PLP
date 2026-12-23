import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { PAGE_SIZE } from '@/config/paging'
import { getProducts, getProductsByCategory } from '@/lib/api/productApi'
import { accumulatePages } from '@/lib/paging/pagination'
import type { Product } from '@/types/product'

export type PlpProductsState =
  | { readonly status: 'loading' }
  | { readonly status: 'error'; readonly error: string }
  | {
      readonly status: 'ready'
      readonly visibleProducts: readonly Product[]
      readonly hasMore: boolean
      readonly isLoadingMore: boolean
    }

export type PlpProducts = PlpProductsState & {
  readonly retry: () => void
  readonly loadMore: () => void
}

// A settled request, tagged with the request it answers. `pages` lives here, not beside it, so a
// fresh fetch always starts at page 1: there is no separate paging state that could outlive it.
type Outcome =
  | { readonly key: string; readonly status: 'error'; readonly error: string }
  | {
      readonly key: string
      readonly status: 'ready'
      readonly source: readonly Product[]
      readonly pages: number
    }

const NO_PRODUCTS: readonly Product[] = []

export function usePlpProducts(category: string | null): PlpProducts {
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const loadingMoreRef = useRef(false)
  const key = `${attempt}:${category ?? ''}`

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    const request =
      category === null ? getProducts({ signal }) : getProductsByCategory(category, { signal })

    // Race guard. Changing category runs this cleanup first, which aborts the old request. The
    // `signal.aborted` checks matter too: a response can already be in flight when the abort lands,
    // and without them it would overwrite the newer category's result.
    request.then(
      (source) => {
        if (!signal.aborted) setOutcome({ key, status: 'ready', source, pages: 1 })
      },
      (error: unknown) => {
        if (signal.aborted) return
        const message = error instanceof Error ? error.message : 'Something went wrong.'
        setOutcome({ key, status: 'error', error: message })
      },
    )
    return () => controller.abort()
  }, [key, category])

  // Loading is derived: an outcome for any other category/attempt counts as "not yet".
  const current = outcome !== null && outcome.key === key ? outcome : null
  const source = current?.status === 'ready' ? current.source : NO_PRODUCTS
  const pages = current?.status === 'ready' ? current.pages : 1

  const visibleProducts = useMemo(() => accumulatePages(source, pages, PAGE_SIZE), [source, pages])
  const hasMore = pages * PAGE_SIZE < source.length

  // Re-open the guard once the appended page has rendered. Done on a frame, after commit, so an
  // observer that re-arms for the new content is not turned away by a stale guard.
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      loadingMoreRef.current = false
      setIsLoadingMore(false)
    })
    return () => cancelAnimationFrame(frame)
  }, [visibleProducts])

  const loadMore = useCallback(() => {
    if (!hasMore || loadingMoreRef.current) return
    loadingMoreRef.current = true
    setIsLoadingMore(true)
    // Functional update: this is an increment, so the guard above is what stops a double call
    // within one frame from appending two pages.
    setOutcome((prev) =>
      prev !== null && prev.key === key && prev.status === 'ready'
        ? { ...prev, pages: prev.pages + 1 }
        : prev,
    )
  }, [hasMore, key])

  const retry = useCallback(() => setAttempt((n) => n + 1), [])

  if (current === null) return { status: 'loading', retry, loadMore }
  if (current.status === 'error') return { status: 'error', error: current.error, retry, loadMore }
  return { status: 'ready', visibleProducts, hasMore, isLoadingMore, retry, loadMore }
}
