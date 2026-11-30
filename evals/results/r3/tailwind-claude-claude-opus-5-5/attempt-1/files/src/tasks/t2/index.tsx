import type { ComponentProps } from 'react';

// One look everywhere: bg-brand and hover:bg-brand-hover resolve against the
// brand in effect where the button sits.
function Button(props: ComponentProps<'button'>) {
  return (
    <button
      type="button"
      {...props}
      className="rounded-md border-0 bg-brand px-md py-sm text-on-brand hover:bg-brand-hover"
    />
  );
}

export default function ThemeSubtree() {
  return (
    <div className="flex flex-col items-start gap-md p-md">
      <Button data-testid="btn-default">Default</Button>
      <section
        data-testid="sale"
        className="use-sale-brand flex flex-col items-start gap-md"
      >
        <Button data-testid="btn-sale">Sale</Button>
        <div
          data-testid="dark-panel"
          className="flex flex-col items-start gap-sm rounded-md bg-surface p-md text-text scheme-dark"
        >
          <p>Always dark, still on sale.</p>
          <Button data-testid="btn-nested">Nested</Button>
        </div>
      </section>
      <Button data-testid="btn-after">After</Button>
    </div>
  );
}
