import { memo } from 'react'
import Image from 'next/image'
import type { Product } from '@/types/product'

const priceFormat = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })

function Stars({ rate }: { rate: number }) {
  const percent = Math.max(0, Math.min(100, (rate / 5) * 100))
  return (
    <span aria-hidden="true" className="relative inline-block whitespace-nowrap text-zinc-300">
      ★★★★★
      <span
        className="absolute inset-y-0 left-0 overflow-hidden whitespace-nowrap text-amber-400"
        style={{ width: `${percent}%` }}
      >
        ★★★★★
      </span>
    </span>
  )
}

type ProductTileProps = {
  readonly product: Product
  // Above-the-fold images load eagerly; Next warns when an LCP image is lazy.
  readonly eager?: boolean
}

export const ProductTile = memo(function ProductTile({ product, eager = false }: ProductTileProps) {
  const { title, price, image, rating } = product
  return (
    <article className="flex h-full flex-col rounded-lg border border-zinc-200 bg-white p-3">
      <div className="relative aspect-square w-full">
        <Image
          src={image}
          alt={title}
          fill
          loading={eager ? 'eager' : 'lazy'}
          sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, (min-width: 640px) 50vw, 100vw"
          className="object-contain"
        />
      </div>
      <h2 className="mt-3 line-clamp-2 text-sm font-medium text-zinc-900" title={title}>
        {title}
      </h2>
      <p className="mt-1 text-base font-semibold text-zinc-900">{priceFormat.format(price)}</p>
      <p
        className="mt-1 mb-3 flex items-center gap-1 text-sm text-zinc-600"
        aria-label={`Rated ${rating.rate} out of 5 from ${rating.count} reviews`}
      >
        <Stars rate={rating.rate} />
        <span aria-hidden="true">({rating.count})</span>
      </p>
      <button
        type="button"
        className="mt-auto rounded-md bg-zinc-900 px-3 py-2 text-sm font-medium text-white hover:bg-zinc-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
      >
        Add to Cart
      </button>
    </article>
  )
})
