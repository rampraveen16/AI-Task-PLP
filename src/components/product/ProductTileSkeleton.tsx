export function ProductTileSkeleton() {
  return (
    <div className="flex h-full animate-pulse flex-col rounded-lg border border-zinc-200 bg-white p-3">
      <div className="aspect-square w-full rounded bg-zinc-200" />
      <div className="mt-3 h-4 w-full rounded bg-zinc-200" />
      <div className="mt-2 h-4 w-2/3 rounded bg-zinc-200" />
      <div className="mt-3 h-5 w-1/4 rounded bg-zinc-200" />
      <div className="mt-3 h-9 w-full rounded bg-zinc-200" />
    </div>
  )
}
