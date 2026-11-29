import type { ReactNode } from 'react';

// Wraps every task: the place for a provider or global setup.
export function Root({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
