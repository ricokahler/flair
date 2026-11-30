import type { ComponentProps } from 'react';

// A pill. Its styles are the `tag` component class in src/index.css, which
// sits in Tailwind's components layer, so utility classes a parent passes in
// `className` override them.
export function Tag({ className, ...props }: ComponentProps<'span'>) {
  return <span {...props} className={className ? `tag ${className}` : 'tag'} />;
}
