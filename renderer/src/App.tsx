import React from 'react';
import { RouterProvider } from './router.js';
import { TaskJourneyProvider } from './components/visualShared/TaskJourney.js';
import { seedProductionChain } from './components/visualShared/seedProductionChain.js';
import { workspaceSeedAdapter } from './pages/d/customerDemand/WorkspaceSession.js';
import { VISUAL_ROUTES } from './lib/visualRouteIndex.js';

// 样式作用域首帧兜底（2026-12-07）：app.css 的旧系统通用规则现在只在
// html[data-page-kind='legacy'] 下生效。AppShell 里用 useLayoutEffect 按路由更新，
// 但首次挂载前若属性为空，旧业务页会闪一帧「无通用样式」。模块加载时按当前 hash 先定一次。
if (typeof document !== 'undefined' && !document.documentElement.dataset.pageKind) {
  const seg = (window.location.hash || '').replace(/^#\/?/, '').split('/').filter(Boolean);
  const route = seg[seg.length - 1] || 'workbench';
  document.documentElement.dataset.pageKind = VISUAL_ROUTES.has(route) ? 'visual' : 'legacy';
}

// 视觉稿口径（shared/WorkspaceSession.jsx）：应用启动即播种演示生产链，
// 让规划/生产/报工等页展示「本会话已走到的节点」。put-if-absent，不覆盖用户操作。
const SEEDED = Symbol.for('mrpmes.seeded');
const globalRef = globalThis as unknown as Record<symbol, boolean>;
if (!globalRef[SEEDED]) {
  globalRef[SEEDED] = true;
  try { seedProductionChain(workspaceSeedAdapter()); } catch { /* 播种失败不阻塞渲染 */ }
}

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
