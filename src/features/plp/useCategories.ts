import { useCallback, useEffect, useState } from 'react'
import { getCategories } from '@/lib/api/productApi'
import type { CategoriesState } from '@/types/categories'

type Settled = { readonly attempt: number; readonly state: Exclude<CategoriesState, { status: 'loading' }> }

export function useCategories(): { readonly categories: CategoriesState; readonly retry: () => void } {
  const [settled, setSettled] = useState<Settled | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    getCategories({ signal: controller.signal }).then(
      (categories) => {
        if (!controller.signal.aborted) {
          setSettled({ attempt, state: { status: 'ready', categories } })
        }
      },
      () => {
        if (!controller.signal.aborted) setSettled({ attempt, state: { status: 'error' } })
      },
    )
    return () => controller.abort()
  }, [attempt])

  const retry = useCallback(() => setAttempt((n) => n + 1), [])

  // Loading is derived, as in usePlpProducts: a result for an earlier attempt is not this one's.
  const categories: CategoriesState =
    settled !== null && settled.attempt === attempt ? settled.state : { status: 'loading' }
  return { categories, retry }
}
