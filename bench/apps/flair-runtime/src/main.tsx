import { createRoot } from 'react-dom/client';
// The flair arm's page. Without the plugin there is no `@import "flair";`
// to replace, so its CSS entry is not imported.
import { App } from '../../flair/src/App';

createRoot(document.getElementById('root')!).render(<App />);
