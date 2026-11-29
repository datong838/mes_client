import React from 'react';

export interface RouteDefinition {
  path: string;
  title: string;
  render: () => React.ReactElement;
}

export interface RouterProviderProps {
  initialPath?: string;
}

/**
 * Normalizes a raw location hash/path into a canonical route path.
 * Accepts '#workbench', 'workbench', '/workbench', '#/workbench'.
 * Returns '/' when the input is empty or invalid.
 */
export function normalizePath(raw: string | undefined | null): string {
  if (typeof raw !== 'string') {
    return '/';
  }
  let value = raw.trim();
  if (value.length === 0) {
    return '/';
  }
  if (value.startsWith('#')) {
    value = value.slice(1);
  }
  if (!value.startsWith('/')) {
    value = '/' + value;
  }
  // Collapse duplicate slashes and strip trailing slash (except root).
  value = value.replace(/\/{2,}/g, '/');
  if (value.length > 1 && value.endsWith('/')) {
    value = value.slice(0, -1);
  }
  return value;
}

function WorkbenchRoute(): React.ReactElement {
  return (
    <section id="workbench" className="workbench" data-testid="workbench">
      <header className="workbench__header">
        <h1 className="workbench__title">MES Workbench</h1>
      </header>
      <main className="workbench__body" data-testid="workbench-body">
        <p className="workbench__placeholder">Select a module to begin.</p>
      </main>
    </section>
  );
}

function NotFoundRoute({ path }: { path: string }): React.ReactElement {
  return (
    <section className="not-found" data-testid="not-found">
      <h1>404</h1>
      <p>No route matched: {path}</p>
    </section>
  );
}

/**
 * Route table for the renderer shell. The #workbench route is the default
 * landing surface for the desktop application.
 */
export const routes: ReadonlyArray<RouteDefinition> = [
  { path: '/', title: 'Workbench', render: () => <WorkbenchRoute /> },
  { path: '/workbench', title: 'Workbench', render: () => <WorkbenchRoute /> },
];

/**
 * Resolves a route definition for the given path, falling back to undefined
 * when no route matches.
 */
export function resolveRoute(
  path: string,
  table: ReadonlyArray<RouteDefinition> = routes,
): RouteDefinition | undefined {
  const normalized = normalizePath(path);
  return table.find((route) => route.path === normalized);
}

/**
 * Minimal hash-based router provider. It keeps the current path in component
 * state and syncs with window.location.hash when available, so the renderer
 * works both inside Electron and in a plain browser/test environment.
 */
export function RouterProvider({ initialPath }: RouterProviderProps): React.ReactElement {
  const readLocation = (): string => {
    if (typeof initialPath === 'string') {
      return normalizePath(initialPath);
    }
    if (typeof window !== 'undefined' && typeof window.location !== 'undefined') {
      return normalizePath(window.location.hash);
    }
    return '/';
  };

  const [path, setPath] = React.useState<string>(readLocation);

  React.useEffect(() => {
    if (typeof initialPath === 'string') {
      return;
    }
    if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') {
      return;
    }
    const onHashChange = (): void => {
      setPath(normalizePath(window.location.hash));
    };
    window.addEventListener('hashchange', onHashChange);
    return () => {
      window.removeEventListener('hashchange', onHashChange);
    };
  }, [initialPath]);

  const matched = resolveRoute(path);

  return (
    <div className="router-shell" data-testid="router-shell" data-path={path}>
      {matched ? matched.render() : <NotFoundRoute path={path} />}
    </div>
  );
}

export default RouterProvider;
