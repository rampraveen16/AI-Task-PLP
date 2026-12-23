import type { ComponentType } from 'react'
import type { RichContentPlacement, RichContentPropsMap, RichContentType } from '@/types/grid'
import { PromoBanner } from './PromoBanner'

// Adding a key to RichContentPropsMap without an entry here is a compile error.
type RichRegistry = { [K in RichContentType]: ComponentType<RichContentPropsMap[K]> }

const registry: RichRegistry = {
  promoBanner: PromoBanner,
}

// Generic over K so the compiler ties `registry[type]` to `props` inside this function.
function renderRich<K extends RichContentType>(type: K, props: RichContentPropsMap[K]) {
  const Component: ComponentType<RichContentPropsMap[K]> = registry[type]
  return <Component {...props} />
}

export function RichContentRenderer({ placement }: { readonly placement: RichContentPlacement }) {
  // Config may someday come from JSON, so guard at runtime even though the types forbid it.
  if (!Object.hasOwn(registry, placement.type)) {
    if (process.env.NODE_ENV !== 'production') {
      console.warn(`RichContentRenderer: unknown rich content type "${String(placement.type)}".`)
    }
    return null
  }
  // The <li> lives here so an unknown type renders nothing, not an empty full-width grid row.
  return <li className="col-span-full">{renderRich(placement.type, placement.props)}</li>
}
