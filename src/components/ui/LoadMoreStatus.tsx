type LoadMoreStatusProps = {
  readonly hasMore: boolean
  readonly isLoadingMore: boolean
  readonly sentinelRef: (element: HTMLElement | null) => void
}

// The live region is always mounted so assistive tech announces changes inside it.
export function LoadMoreStatus({ hasMore, isLoadingMore, sentinelRef }: LoadMoreStatusProps) {
  return (
    <div aria-live="polite" className="py-8 text-center text-sm text-zinc-600">
      {hasMore ? (
        <>
          <div ref={sentinelRef} aria-hidden="true" className="h-px" />
          {isLoadingMore && (
            <p className="flex items-center justify-center gap-2">
              <span
                aria-hidden="true"
                className="size-4 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-700"
              />
              Loading more products…
            </p>
          )}
        </>
      ) : (
        <p>You&apos;ve reached the end of the results.</p>
      )}
    </div>
  )
}
