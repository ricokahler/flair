export default function PricingCard() {
  return (
    <section
      data-testid="card"
      className="w-80 rounded-md bg-surface p-4 text-text min-[600px]:p-6"
    >
      <h2 data-testid="title" className="mb-2 font-semibold">
        Pro
      </h2>
      <p data-testid="price" className="text-[32px]">
        $12
      </p>
      <p data-testid="note" className="text-sm text-muted">
        Per month, billed yearly.
      </p>
      <button
        data-testid="buy"
        className="rounded-md bg-brand px-4 py-2 text-on-brand hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        Buy
      </button>
    </section>
  );
}
