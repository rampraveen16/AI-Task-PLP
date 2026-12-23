import { describe, expect, it } from 'vitest'
import { accumulatePages, appendUnique } from './pagination'

const item = (id: number) => ({ id })
const ids = (items: readonly { id: number }[]) => items.map((i) => i.id)

describe('dedupe by id on append', () => {
  it('appends new items in order', () => {
    expect(ids(appendUnique([item(1), item(2)], [item(3), item(4)]))).toEqual([1, 2, 3, 4])
  })

  it('drops incoming items whose id already exists', () => {
    expect(ids(appendUnique([item(1), item(2)], [item(2), item(3)]))).toEqual([1, 2, 3])
  })

  it('drops duplicates within the incoming batch itself', () => {
    expect(ids(appendUnique([], [item(5), item(5), item(6)]))).toEqual([5, 6])
  })

  it('keeps the first occurrence, not the later one', () => {
    const first = { id: 1, label: 'first' }
    const later = { id: 1, label: 'later' }
    expect(appendUnique([first], [later])).toEqual([first])
  })

  it('never yields a duplicate id when the source repeats one across pages', () => {
    const repeating = [item(1), item(2), item(3), item(4), item(3), item(5), item(1), item(6)]
    const result = ids(accumulatePages(repeating, 2, 4))
    expect(result).toEqual([1, 2, 3, 4, 5, 6])
    expect(new Set(result).size).toBe(result.length)
  })
})
