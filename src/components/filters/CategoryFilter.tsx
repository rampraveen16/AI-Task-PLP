import type { CategoriesState } from '@/types/categories'

type CategoryFilterProps = {
  readonly categories: CategoriesState
  readonly selected: string | null
  readonly onSelect: (category: string | null) => void
  readonly onRetry: () => void
}

const CHIP =
  'rounded-full border px-4 py-1.5 text-sm font-medium capitalize focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600'
const CHIP_ACTIVE = 'border-zinc-900 bg-zinc-900 text-white'
const CHIP_IDLE = 'border-zinc-300 bg-white text-zinc-800 hover:bg-zinc-100'

function Chip(props: { label: string; pressed: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={props.pressed}
      onClick={props.onClick}
      className={`${CHIP} ${props.pressed ? CHIP_ACTIVE : CHIP_IDLE}`}
    >
      {props.label}
    </button>
  )
}

export function CategoryFilter({ categories, selected, onSelect, onRetry }: CategoryFilterProps) {
  // The grid works without categories, so a failure is a small inline notice, not a page error.
  if (categories.status === 'error') {
    return (
      <p className="mb-6 flex h-9 items-center gap-3 text-sm text-zinc-600">
        Couldn&apos;t load categories.
        <button
          type="button"
          onClick={onRetry}
          className="rounded-md border border-zinc-300 px-3 py-1 font-medium text-zinc-800 hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          Retry
        </button>
      </p>
    )
  }
  if (categories.status === 'loading') {
    return <div className="mb-6 h-9" aria-hidden="true" />
  }
  return (
    <div role="group" aria-label="Filter by category" className="mb-6 flex flex-wrap gap-2">
      <Chip label="All" pressed={selected === null} onClick={() => onSelect(null)} />
      {categories.categories.map((category) => (
        <Chip
          key={category}
          label={category}
          pressed={selected === category}
          onClick={() => onSelect(category)}
        />
      ))}
    </div>
  )
}
