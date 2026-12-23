import type { PromoBannerProps } from '@/types/grid'

export function PromoBanner({ title, body, ctaLabel, ctaHref }: PromoBannerProps) {
  return (
    <section
      aria-label="Promotion"
      className="flex flex-col items-start justify-between gap-4 rounded-lg bg-amber-100 px-6 py-8 sm:flex-row sm:items-center"
    >
      <div>
        <h2 className="text-xl font-semibold text-amber-950">{title}</h2>
        <p className="mt-1 text-sm text-amber-900">{body}</p>
      </div>
      <a
        href={ctaHref}
        className="rounded-md bg-amber-950 px-4 py-2 text-sm font-medium text-white hover:bg-amber-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
      >
        {ctaLabel}
      </a>
    </section>
  )
}
