import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { Product } from '@/types/product'
import { ProductTile } from './ProductTile'

const product: Product = {
  id: 1,
  title: 'Fjallraven - Foldsack No. 1 Backpack',
  price: 109.95,
  description: 'Everyday pack',
  category: "men's clothing",
  image: 'https://fakestoreapi.com/img/81fPKd-2AYL._AC_SL1500_t.png',
  rating: { rate: 3.9, count: 120 },
}

describe('ProductTile', () => {
  it('renders the title, price, rating and an Add to Cart button', () => {
    render(<ProductTile product={product} />)

    expect(screen.getByRole('heading', { name: product.title })).toBeInTheDocument()
    expect(screen.getByText('$109.95')).toBeInTheDocument()
    expect(screen.getByLabelText('Rated 3.9 out of 5 from 120 reviews')).toBeInTheDocument()
    expect(screen.getByText('(120)')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add to Cart' })).toBeInTheDocument()
  })
})
