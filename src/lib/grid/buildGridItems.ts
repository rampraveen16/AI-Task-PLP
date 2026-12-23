import type { GridSlot, RichContentPlacement } from '@/types/grid'
import type { Product } from '@/types/product'

export function buildGridItems(
  products: readonly Product[],
  placements: readonly RichContentPlacement[],
  columnCount: number,
): GridSlot[] {
  const columns = Number.isFinite(columnCount) ? Math.max(1, Math.floor(columnCount)) : 1

  // Product index -> placements to emit just before it, in config order.
  const byIndex = new Map<number, RichContentPlacement[]>()
  for (const placement of placements) {
    // Invalid config is ignored, not thrown: one bad entry must not blank the page.
    if (!Number.isInteger(placement.afterRow) || placement.afterRow < 1) continue
    const insertAt = placement.afterRow * columns
    // The row isn't loaded yet. Skipping (not clamping) keeps a banner from landing mid-row.
    if (insertAt > products.length) continue
    byIndex.set(insertAt, [...(byIndex.get(insertAt) ?? []), placement])
  }

  const slots: GridSlot[] = []
  // `<=` so a placement at exactly products.length lands after the last product.
  for (let i = 0; i <= products.length; i++) {
    for (const placement of byIndex.get(i) ?? []) {
      slots.push({ kind: 'rich', key: `r-${placement.id}`, placement })
    }
    if (i < products.length) {
      const product = products[i]
      slots.push({ kind: 'product', key: `p-${product.id}`, product })
    }
  }
  return slots
}
