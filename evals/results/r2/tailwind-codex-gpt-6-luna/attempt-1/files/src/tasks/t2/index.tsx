import type { CSSProperties } from 'react';

function Button({ testId }: { testId: string }) {
  return <button data-testid={testId} className="rounded-md border-0 bg-[var(--brand)] px-md py-sm text-on-brand hover:bg-[var(--brand-hover)]">Continue</button>;
}

export default function BrandScope() {
  return <div className="flex flex-col items-start gap-sm" style={{ '--brand': 'var(--color-brand)', '--brand-hover': 'color-mix(in oklch, var(--brand), black 15%)' } as CSSProperties}>
    <Button testId="btn-default" />
    <section data-testid="sale" className="flex flex-col items-start gap-sm" style={{ '--brand': 'var(--color-sale-brand)', '--brand-hover': 'color-mix(in oklch, var(--brand), black 15%)' } as CSSProperties}>
      <Button testId="btn-sale" />
      <div data-testid="dark-panel" className="flex flex-col items-start gap-sm bg-dark-surface p-md text-dark-text">
        <Button testId="btn-nested" />
      </div>
    </section>
    <Button testId="btn-after" />
  </div>;
}
import type { CSSProperties } from 'react';

