import type { ComponentPropsWithoutRef } from 'react';
import './Tag.css';

export function Tag({ className, ...props }: ComponentPropsWithoutRef<'span'>) {
  return <span {...props} className={className ? `tag ${className}` : 'tag'} />;
}
