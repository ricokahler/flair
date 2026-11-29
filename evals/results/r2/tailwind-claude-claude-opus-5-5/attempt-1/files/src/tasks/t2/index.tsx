import type { ComponentProps } from 'react';

// Styled only by tokens, so it follows whatever brand is in effect around it.
function Button(props: ComponentProps<'button'>) {
  return (
    <button
      type="button"
      {...props}
      className="cursor-pointer rounded-md border-none bg-brand px-md py-sm text-on-brand hover:bg-brand-hover"
    />
  );
}

export default function ThemedSubtree() {
  return (
    <div className="flex flex-col items-start gap-md p-md">
      <Button data-testid="btn-default">Default</Button>
      <section
        data-testid="sale"
        className="brand-sale flex flex-col items-start gap-md"
      >
        <Button data-testid="btn-sale">Sale</Button>
        <div
          data-testid="dark-panel"
          data-theme="dark"
          className="rounded-md bg-surface p-md text-text"
        >
          <Button data-testid="btn-nested">Nested</Button>
        </div>
      </section>
      <Button data-testid="btn-after">After</Button>
    </div>
  );
}
