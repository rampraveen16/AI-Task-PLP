// Column counts per Tailwind breakpoint, widest first. Only breakpoint *names* live here:
// useColumnCount resolves their pixel widths from Tailwind's own `--breakpoint-*` CSS variables,
// so the JS can never drift from the CSS.
export const BASE_COLUMNS = 1

export const GRID_BREAKPOINTS = [
  { name: 'lg', columns: 4 },
  { name: 'md', columns: 3 },
  { name: 'sm', columns: 2 },
] as const

// Tailwind only generates classes it can see as complete static strings, so these cannot be built
// from the table above. Keep the two in step: base=BASE_COLUMNS, sm:/md:/lg: = GRID_BREAKPOINTS.
export const PRODUCT_GRID_CLASSNAME =
  'grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4'
