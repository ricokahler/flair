import type { ReactNode } from 'react';

function Button({ testId, children }: { testId: string; children: ReactNode }) {
  return (
    <button
      type="button"
      data-testid={testId}
      className="rounded-md bg-brand px-md py-sm text-on-brand hover:bg-brand-hover"
    >
      {children}
    </button>
  );
}

export default function SubtreeTheme() {
  return (
    <div className="space-y-sm">
      <Button testId="btn-default">Default</Button>
      <section data-testid="sale" className="space-y-sm [--color-brand:var(--color-sale-brand)]">
        <Button testId="btn-sale">Sale</Button>
        <div data-testid="dark-panel" data-theme="dark" className="bg-surface p-sm text-text">
          <Button testId="btn-nested">Nested sale</Button>
        </div>
      </section>
      <Button testId="btn-after">Default again</Button>
    </div>
  );
}
