export default function PricingCard() {
  return <article data-testid="card" className="w-[320px] rounded-md bg-surface p-lg text-text max-[599px]:p-md">
    <h2 data-testid="title" className="mb-sm m-0 font-semibold">Pro</h2>
    <div data-testid="price" className="text-[32px]">$12 / month</div>
    <p data-testid="note" className="text-muted text-[14px]">Billed monthly, cancel anytime.</p>
    <button data-testid="buy" className="rounded-md border-0 bg-brand px-md py-sm text-on-brand hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">Buy now</button>
  </article>;
}
