export default function Pricing() {
  return (
    <article
      data-testid="card"
      className="w-[320px] rounded-md bg-surface p-lg text-text max-[600px]:p-md"
    >
      <h2 data-testid="title" className="m-0 mb-sm font-semibold">
        Starter
      </h2>
      <p data-testid="price" className="text-[32px]">
        $12
      </p>
      <p data-testid="note" className="mb-md text-sm text-muted">
        Billed monthly
      </p>
      <button
        type="button"
        data-testid="buy"
        className="rounded-md border-0 bg-brand px-md py-sm text-on-brand hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        Buy now
      </button>
    </article>
  );
}
