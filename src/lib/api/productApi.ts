import type { Product } from '@/types/product'

const BASE_URL = 'https://fakestoreapi.com'

export type ProductApiErrorKind = 'network' | 'http' | 'invalid-response'

export class ProductApiError extends Error {
  readonly kind: ProductApiErrorKind
  readonly status: number | null

  constructor(kind: ProductApiErrorKind, message: string, status: number | null = null) {
    super(message)
    this.name = 'ProductApiError'
    this.kind = kind
    this.status = status
  }
}

type RequestOptions = { readonly signal?: AbortSignal }

// The checks below narrow `unknown` structurally, so no casts are needed at the boundary.
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function toProduct(value: unknown): Product | null {
  if (!isRecord(value)) return null
  const { id, title, price, description, category, image, rating } = value
  if (
    typeof id !== 'number' ||
    typeof title !== 'string' ||
    typeof price !== 'number' ||
    typeof description !== 'string' ||
    typeof category !== 'string' ||
    typeof image !== 'string' ||
    !isRecord(rating) ||
    typeof rating.rate !== 'number' ||
    typeof rating.count !== 'number'
  ) {
    return null
  }
  return {
    id,
    title,
    price,
    description,
    category,
    image,
    rating: { rate: rating.rate, count: rating.count },
  }
}

async function getJson(path: string, { signal }: RequestOptions): Promise<unknown> {
  let response: Response
  try {
    response = await fetch(`${BASE_URL}${path}`, { signal })
  } catch (cause) {
    // Aborts are the caller's own doing; let them propagate untouched.
    if (cause instanceof DOMException && cause.name === 'AbortError') throw cause
    throw new ProductApiError('network', `Could not reach the product service (${path}).`)
  }

  if (!response.ok) {
    throw new ProductApiError(
      'http',
      `Product service responded with ${response.status} for ${path}.`,
      response.status,
    )
  }

  try {
    return await response.json()
  } catch {
    throw new ProductApiError('invalid-response', `Response for ${path} was not valid JSON.`)
  }
}

function parseProducts(data: unknown, path: string): Product[] {
  if (!Array.isArray(data)) {
    throw new ProductApiError('invalid-response', `Expected a product list from ${path}.`)
  }
  const products: Product[] = []
  for (const item of data) {
    const product = toProduct(item)
    if (product === null) {
      throw new ProductApiError('invalid-response', `Malformed product in response from ${path}.`)
    }
    products.push(product)
  }
  return products
}

export async function getProducts(options: RequestOptions = {}): Promise<Product[]> {
  const path = '/products'
  return parseProducts(await getJson(path, options), path)
}

export async function getCategories(options: RequestOptions = {}): Promise<string[]> {
  const path = '/products/categories'
  const data = await getJson(path, options)
  if (!Array.isArray(data) || !data.every((item): item is string => typeof item === 'string')) {
    throw new ProductApiError('invalid-response', `Expected a list of category names from ${path}.`)
  }
  return data
}

export async function getProductsByCategory(
  category: string,
  options: RequestOptions = {},
): Promise<Product[]> {
  const path = `/products/category/${encodeURIComponent(category)}`
  return parseProducts(await getJson(path, options), path)
}
