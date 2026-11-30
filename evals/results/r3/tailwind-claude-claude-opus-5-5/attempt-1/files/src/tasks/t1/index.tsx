export default function PricingCard() {
  return (
    <div className="p-md">
      <div
        data-testid="card"
        className="w-80 rounded-md bg-surface p-lg text-text max-[600px]:p-md"
      >
        <h2 data-testid="title" className="mb-sm text-xl font-semibold">
          Pro
        </h2>
        <p data-testid="price" className="text-[32px]">
          $12/mo
        </p>
        <p data-testid="note" className="text-sm text-muted">
          Billed yearly. Cancel anytime.
        </p>
        <div className="mt-md">
          <button
            type="button"
            data-testid="buy"
            className="rounded-md border-0 bg-brand px-md py-sm text-on-brand hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-brand"
          >
            Buy now
          </button>
        </div>
      </div>
    </div>
  );
}
