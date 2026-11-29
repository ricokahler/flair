import type { ComponentProps } from 'react';

function Button(props: ComponentProps<'button'>) {
  return (
    <button
      {...props}
      className="rounded-md bg-brand px-4 py-2 text-on-brand hover:bg-brand-hover"
    />
  );
}

export default function ThemedSubtree() {
  return (
    <>
      <Button data-testid="btn-default">Default</Button>
      <section
        data-testid="sale"
        className="brand-sale grid justify-items-start gap-4 p-4"
      >
        <Button data-testid="btn-sale">Sale</Button>
        <div
          data-testid="dark-panel"
          className="bg-surface p-4 text-text scheme-dark"
        >
          <Button data-testid="btn-nested">Nested</Button>
        </div>
      </section>
      <Button data-testid="btn-after">After</Button>
    </>
  );
}
