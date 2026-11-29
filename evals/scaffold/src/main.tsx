// Renders the task named by `?task=` inside Root. Tasks load one at a time, so
// no task's styles can reach another task's checks.
import { lazy, Suspense, type ComponentType } from 'react';
import { createRoot } from 'react-dom/client';
import { Root } from './root';
import './index.css';

const tasks = import.meta.glob<{ default: ComponentType }>(
  './tasks/*/index.tsx',
);
const task = new URLSearchParams(location.search).get('task') ?? 't1';
const Task = lazy(tasks[`./tasks/${task}/index.tsx`]);

createRoot(document.getElementById('root')!).render(
  <Root>
    <div data-testid="task">
      <Suspense>
        <Task />
      </Suspense>
    </div>
  </Root>,
);
