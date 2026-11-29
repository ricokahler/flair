import type { ComponentProps } from 'react';

// Tag's own styles sit under `base:` (zero specificity), so a class the parent
// passes in overrides them.
export function Tag({ className, ...props }: ComponentProps<'span'>) {
  return (
    <span
      {...props}
      className={[
        'base:inline-block base:rounded-md base:px-sm base:py-1 base:text-sm',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    />
  );
}
