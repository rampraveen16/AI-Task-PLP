import type { RichContentPlacement } from '@/types/grid'

// Placement is driven entirely from here: change `afterRow` to move the banner.
export const richContentConfig: readonly RichContentPlacement[] = [
  {
    id: 'promo-1',
    type: 'promoBanner',
    afterRow: 2,
    props: {
      title: 'Free shipping on orders over $50',
      body: 'Stock up on everyday essentials. Offer ends Sunday.',
      ctaLabel: 'Shop the sale',
      ctaHref: '#',
    },
  },
]
