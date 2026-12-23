type HasId = { readonly id: number }

// Keeps `existing` untouched and drops anything whose id has already been seen, including
// duplicates inside `incoming` itself.
export function appendUnique<T extends HasId>(
  existing: readonly T[],
  incoming: readonly T[],
): T[] {
  const seen = new Set(existing.map((item) => item.id))
  const result = [...existing]
  for (const item of incoming) {
    if (seen.has(item.id)) continue
    seen.add(item.id)
    result.push(item)
  }
  return result
}

// The first `pages` chunks of `source`, appended one chunk at a time so the no-duplicates
// guarantee holds even if the source (or a future paginated backend) repeats an id.
export function accumulatePages<T extends HasId>(
  source: readonly T[],
  pages: number,
  pageSize: number,
): T[] {
  let accumulated: T[] = []
  for (let page = 0; page < pages; page++) {
    const chunk = source.slice(page * pageSize, (page + 1) * pageSize)
    if (chunk.length === 0) break
    accumulated = appendUnique(accumulated, chunk)
  }
  return accumulated
}
