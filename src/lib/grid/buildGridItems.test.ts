import { describe, expect, it } from 'vitest'
import type { GridSlot, RichContentPlacement } from '@/types/grid'
import type { Product } from '@/types/product'
import { buildGridItems } from './buildGridItems'

function makeProducts(count: number): Product[] {
  return Array.from({ length: count }, (_, i) => ({
    id: i + 1,
    title: `Product ${i + 1}`,
    price: 10,
    description: '',
    category: 'test',
    image: '',
    rating: { rate: 4, count: 1 },
  }))
}

function banner(id: string, afterRow: number): RichContentPlacement {
  return {
    id,
    type: 'promoBanner',
    afterRow,
    props: { title: id, body: '', ctaLabel: '', ctaHref: '#' },
  }
}

// Compact view of the output: "p1" for product 1, "r:promo" for a rich slot.
function layout(slots: readonly GridSlot[]): string[] {
  return slots.map((s) => (s.kind === 'product' ? `p${s.product.id}` : `r:${s.placement.id}`))
}

describe('buildGridItems', () => {
  it('inserts a placement after afterRow visual rows for each column count', () => {
    const products = makeProducts(12)
    for (const columns of [1, 2, 3, 4]) {
      const result = layout(buildGridItems(products, [banner('promo', 2)], columns))
      expect(result.indexOf('r:promo')).toBe(2 * columns)
      expect(result).toHaveLength(13)
    }
  })

  it('moves the placement when the column count changes, over the same products', () => {
    const products = makeProducts(12)
    const placements = [banner('promo', 2)]
    const at4 = layout(buildGridItems(products, placements, 4))
    const at2 = layout(buildGridItems(products, placements, 2))
    expect(at4.indexOf('r:promo')).toBe(8)
    expect(at2.indexOf('r:promo')).toBe(4)
    expect(at4.filter((s) => s !== 'r:promo')).toEqual(at2.filter((s) => s !== 'r:promo'))
  })

  it('keeps every product exactly once, in order', () => {
    const result = layout(buildGridItems(makeProducts(10), [banner('a', 1), banner('b', 2)], 3))
    expect(result.filter((s) => s.startsWith('p'))).toEqual(
      makeProducts(10).map((p) => `p${p.id}`),
    )
  })

  it('handles multiple placements on different rows', () => {
    const result = layout(buildGridItems(makeProducts(12), [banner('a', 1), banner('b', 3)], 3))
    expect(result.indexOf('r:a')).toBe(3)
    expect(result.indexOf('r:b')).toBe(3 * 3 + 1) // row 3 boundary, shifted by the first banner
  })

  it('keeps config order when placements share a row', () => {
    const result = layout(buildGridItems(makeProducts(8), [banner('second', 1), banner('first', 1)], 4))
    expect(result.slice(4, 6)).toEqual(['r:second', 'r:first'])
  })

  it('skips a placement whose row has not been loaded yet', () => {
    const result = layout(buildGridItems(makeProducts(7), [banner('promo', 2)], 4))
    expect(result).toEqual(makeProducts(7).map((p) => `p${p.id}`))
  })

  it('places a banner after the last product when the row is exactly complete', () => {
    const result = layout(buildGridItems(makeProducts(8), [banner('promo', 2)], 4))
    expect(result.at(-1)).toBe('r:promo')
    expect(result).toHaveLength(9)
  })

  it('appears once enough products have loaded', () => {
    const placements = [banner('promo', 2)]
    expect(layout(buildGridItems(makeProducts(7), placements, 4))).not.toContain('r:promo')
    expect(layout(buildGridItems(makeProducts(8), placements, 4))).toContain('r:promo')
  })

  it('returns an empty array for an empty product list', () => {
    expect(buildGridItems([], [banner('promo', 1)], 4)).toEqual([])
    expect(buildGridItems([], [], 4)).toEqual([])
  })
})
