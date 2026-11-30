function Promo({ place }: { place: string }) {
  return (
    <div
      data-testid={`promo-${place}`}
      className="mb-4 rounded-md bg-accent-soft p-4 text-text"
    >
      <p>Two months free when you pay yearly.</p>
      <button
        data-testid={`button-${place}`}
        className="rounded-md bg-accent px-4 py-2 text-on-accent hover:bg-accent-hover"
      >
        Upgrade
      </button>
    </div>
  );
}

export default function PromoCards() {
  return (
    <>
      <Promo place="default" />
      <section data-testid="green" className="accent-green">
        <Promo place="green" />
      </section>
    </>
  );
}
