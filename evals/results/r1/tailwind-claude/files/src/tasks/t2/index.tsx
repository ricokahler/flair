import type { ComponentPropsWithoutRef } from 'react';

type ButtonProps = Omit<ComponentPropsWithoutRef<'button'>, 'className' | 'style'>;

// One look everywhere: the brand comes from the scope the button sits in.
function Button(props: ButtonProps) {
  return (
    <button
      type="button"
      {...props}
      className="cursor-pointer rounded-md border-none bg-brand px-md py-sm text-on-brand hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand focus-visible:outline-solid"
    />
  );
}

export default function ThemedSubtree() {
  return (
    <div className="flex flex-col items-start gap-md p-lg">
      <Button data-testid="btn-default">Default</Button>
      <section
        data-testid="sale"
        className="brand-sale flex flex-col items-start gap-md"
      >
        <Button data-testid="btn-sale">Sale</Button>
        <div
          data-testid="dark-panel"
          className="theme-dark flex flex-col items-start gap-md rounded-md bg-surface p-lg text-text"
        >
          <p>Always dark</p>
          <Button data-testid="btn-nested">Nested</Button>
        </div>
      </section>
      <Button data-testid="btn-after">After</Button>
    </div>
  );
}
