import { useState } from 'react';

export default function ThemeToggle() {
  const [override, setOverride] = useState<boolean | null>(null);
  const pageStyle = override === null
    ? undefined
    : override
      ? { '--color-surface': '#111318', '--color-text': '#ececf1', '--color-muted': '#a3a9b5', colorScheme: 'dark' as const }
      : { '--color-surface': '#ffffff', '--color-text': '#1c1c1f', '--color-muted': '#5f6672', colorScheme: 'light' as const };
  return <main data-testid="page" className="min-h-screen bg-surface p-md text-text" style={pageStyle}>
    <button data-testid="toggle" className="rounded-md border border-current px-md py-sm" onClick={() => setOverride(current => current === null ? !window.matchMedia('(prefers-color-scheme: dark)').matches : !current)}>Toggle theme</button>
    <p data-testid="muted" className="text-muted">Theme follows your system until you change it.</p>
  </main>;
}
