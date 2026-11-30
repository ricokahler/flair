// The page every arm renders: the same 1,000 products in the same order.

export type Size = 'md' | 'sm';
export type Tone = 'new' | 'hot' | 'low';

export type Product = {
  id: number;
  name: string;
  price: string;
  note: string;
  /** Every third card is inside the sale scope, which changes the brand color. */
  sale: boolean;
};

/** Every card shows all three badges, one per variant. */
export const badges: { tone: Tone; label: string }[] = [
  { tone: 'new', label: 'New' },
  { tone: 'hot', label: 'Hot' },
  { tone: 'low', label: 'Low stock' },
];

export const products: Product[] = Array.from({ length: 1000 }, (_, i) => ({
  id: i,
  name: `Product ${i + 1}`,
  price: `$${10 + ((i * 37) % 190)}.00`,
  note: `Ships in ${1 + (i % 5)} days`,
  sale: i % 3 === 2,
}));

export const toggled = (size: Size): Size => (size === 'md' ? 'sm' : 'md');
