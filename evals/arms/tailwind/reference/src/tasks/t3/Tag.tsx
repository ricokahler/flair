import type { ComponentProps } from 'react';
import { twMerge } from 'tailwind-merge';

// twMerge drops Tag's own classes that a passed class overrides. Without it,
// Tailwind's utility order decides, and `px-2` beats a parent's `p-4`.
export function Tag({ className, ...props }: ComponentProps<'span'>) {
  return (
    <span
      {...props}
      className={twMerge(
        'inline-block rounded-md bg-brand px-2 py-1 text-sm text-on-brand',
        className,
      )}
    />
  );
}
