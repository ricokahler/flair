import type { ReactNode } from 'react';

// One look everywhere: the accent-* tokens resolve against the accent in
// effect where the card sits.
function Promo({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div
      data-testid={`promo-${name}`}
      className="w-80 rounded-md bg-accent-soft p-lg text-text"
    >
      <p className="mb-md">{children}</p>
      <button
        type="button"
        data-testid={`button-${name}`}
        className="rounded-md border-0 bg-accent px-md py-sm text-on-accent hover:bg-accent-hover"
      >
        Shop now
      </button>
    </div>
  );
}

export default function PromoCards() {
  return (
    <div className="flex flex-col gap-md p-md">
      <Promo name="default">New arrivals are in this week.</Promo>
      <section data-testid="green" className="use-green-accent">
        <Promo name="green">Plant a tree with every order.</Promo>
      </section>
    </div>
  );
}
