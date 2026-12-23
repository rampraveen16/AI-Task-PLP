import { useSyncExternalStore } from 'react'
import { BASE_COLUMNS, GRID_BREAKPOINTS } from '@/lib/grid/breakpoints'

type ColumnQuery = { readonly query: string; readonly columns: number }

let resolved: readonly ColumnQuery[] | null = null
let warned = false

// Reads the widths Tailwind itself compiled into `:root`, so a theme override of `--breakpoint-md`
// is picked up automatically. All-or-nothing: with any variable missing, a partial table would map
// widths to the wrong column count, so we report the base count (and say why, once) instead.
function resolveQueries(): readonly ColumnQuery[] {
  if (resolved) return resolved
  const style = getComputedStyle(document.documentElement)
  const queries: ColumnQuery[] = []
  const missing: string[] = []
  for (const { name, columns } of GRID_BREAKPOINTS) {
    const width = style.getPropertyValue(`--breakpoint-${name}`).trim()
    if (width) queries.push({ query: `(min-width: ${width})`, columns })
    else missing.push(`--breakpoint-${name}`)
  }
  if (missing.length === 0) {
    resolved = queries
    return queries
  }
  if (!warned && process.env.NODE_ENV !== 'production') {
    warned = true
    console.warn(`useColumnCount: Tailwind variables not defined: ${missing.join(', ')}.`)
  }
  return []
}

function subscribe(onChange: () => void): () => void {
  const lists = resolveQueries().map(({ query }) => window.matchMedia(query))
  for (const list of lists) list.addEventListener('change', onChange)
  return () => {
    for (const list of lists) list.removeEventListener('change', onChange)
  }
}

function getSnapshot(): number {
  // Widest first, so the first match is the active breakpoint.
  for (const { query, columns } of resolveQueries()) {
    if (window.matchMedia(query).matches) return columns
  }
  return BASE_COLUMNS
}

// Server and hydration render use the base count; React re-renders with the real value afterwards.
function getServerSnapshot(): number {
  return BASE_COLUMNS
}

export function useColumnCount(): number {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}
