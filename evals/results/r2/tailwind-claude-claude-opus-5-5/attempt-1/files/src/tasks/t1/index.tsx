export default function PricingCard() {
  return (
    <div
      data-testid="card"
      className="w-[320px] rounded-md bg-surface p-lg text-text max-[600px]:p-md"
    >
      <h2 data-testid="title" className="m-0 mb-sm font-semibold">
        Pro
      </h2>
      <p data-testid="price" className="text-[32px]">
        $12 / month
      </p>
      <p data-testid="note" className="text-sm text-muted">
        Billed yearly. Cancel any time.
      </p>
      <button
        data-testid="buy"
        type="button"
        className="mt-md cursor-pointer rounded-md border-none bg-brand px-md py-sm text-on-brand hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand focus-visible:outline-solid"
      >
        Buy now
      </button>
    </div>
  );
}
