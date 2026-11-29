import type { ReactNode } from 'react';

type TagProps = {
  children: ReactNode;
  className?: string;
  'data-testid': string;
};

export function Tag({ children, className = '', 'data-testid': testId }: TagProps) {
  // Zero-specificity defaults let the parent's utilities win.
  const defaults = '[:where(&)]:inline-block [:where(&)]:rounded-md [:where(&)]:px-sm [:where(&)]:py-1 [:where(&)]:text-sm';

  return (
    <span data-testid={testId} className={`${defaults} ${className}`}>
      {children}
    </span>
  );
}
