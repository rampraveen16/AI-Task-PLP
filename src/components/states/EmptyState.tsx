export function EmptyState({ category = null }: { readonly category?: string | null }) {
  return (
    <div className="rounded-lg border border-dashed border-zinc-300 px-4 py-16 text-center">
      <h2 className="text-lg font-semibold text-zinc-900">No products found</h2>
      <p className="mt-1 text-sm text-zinc-600">
        {category === null ? 'There is nothing to show right now.' : `Nothing in ${category} yet.`}
      </p>
    </div>
  )
}
