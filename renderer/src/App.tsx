import React from 'react';
import { RouterProvider } from './router.js';
import { TaskJourneyProvider } from './components/visualShared/TaskJourney.js';

export interface AppProps {
  /** Optional initial route override, primarily for tests. */
  initialPath?: string;
}

/**
 * Root component of the renderer layer.
 * Delegates all view composition to the router shell so that the workbench
 * route (#workbench) is the single source of truth for layout.
 */
export function App({ initialPath }: AppProps): React.ReactElement {
  return (
    <div className="app-root" data-testid="app-root">
      <TaskJourneyProvider>
        <RouterProvider initialPath={initialPath} />
      </TaskJourneyProvider>
    </div>
  );
}

export default App;
