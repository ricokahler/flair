export default function PricingCard() {
  return <article className="task-card" data-testid="card">
    <h2 data-testid="title">Pro plan</h2>
    <div className="price" data-testid="price">$12 / month</div>
    <p className="note" data-testid="note">Billed monthly. Cancel anytime.</p>
    <button className="buy" data-testid="buy">Get started</button>
  </article>;
}
