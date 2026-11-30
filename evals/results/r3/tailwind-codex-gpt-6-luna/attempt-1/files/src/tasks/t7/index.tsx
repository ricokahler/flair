function Promo({ cardId, buttonId }: { cardId: string; buttonId: string }) {
  return <article className="promo" data-testid={cardId}>
    <p>Make room for your next great idea.</p>
    <button data-testid={buttonId}>Explore plans</button>
  </article>;
}

export default function PromoCards() {
  return <div>
    <Promo cardId="promo-default" buttonId="button-default" />
    <section className="green-theme" data-testid="green">
      <Promo cardId="promo-green" buttonId="button-green" />
    </section>
  </div>;
}
