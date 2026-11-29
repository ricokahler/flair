import type { ReactNode } from 'react';
import './theme';

export function Root({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
