import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';
import './theme';

export const metadata: Metadata = { title: 'Pricing', icons: 'data:,' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
