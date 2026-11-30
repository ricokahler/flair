import type { ReactNode } from 'react';

export function Tag({ className = '', children = 'Tag' }: { className?: string; children?: ReactNode }) {
  return <span className={`tag ${className}`}>{children}</span>;
}
