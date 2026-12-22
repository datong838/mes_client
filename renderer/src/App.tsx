import React from 'react';
import { RouterProvider } from './router.js';
import { TaskJourneyProvider } from './components/visualShared/TaskJourney.js';
import { VISUAL_ROUTES } from './lib/visualRouteIndex.js';
import { ledgerIndexOf } from './components/chainNav/ledgerChainData.js';
import { installBusinessCopy } from './lib/businessCopy.js';

// 样式作用域首帧兜底（2026-12-07）：app.css 的旧系统通用规则现在只在
// html[data-page-kind='common-style'] 下生效（F30 改名：原 legacy——指「通用类名样式体系」，
// ≠旧系统代码；344 路由全部是新写的 React 页）。AppShell 里用 useLayoutEffect 按路由更新，
// 但首次挂载前若属性为空，旧业务页会闪一帧「无通用样式」。模块加载时按当前 hash 先定一次。
if (typeof document !== 'undefined' && !document.documentElement.dataset.pageKind) {
  // 兼容 pathname 直连：hash 为空时回退到 pathname，避免粘 /page/xxx 时样式作用域误判。
  const raw = (window.location.hash || '').replace(/^#\/?/, '') || (window.location.pathname || '').replace(/^\//, '');
  const seg = raw.split('/').filter(Boolean);
  const route = seg[seg.length - 1] || 'workbench';
  // 账表合并页 6 路由也走前缀样式体系：否则吃 app.css 的 body 13px/1.55，
  // 顶部主链三段式被撑高，全站主链风格在这一页看起来就「变了」。
  document.documentElement.dataset.pageKind = VISUAL_ROUTES.has(route) || ledgerIndexOf(route) >= 0 ? 'prefixed-style' : 'common-style';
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
  // 业务页面只呈现业务说法：渲染后统一把接口路径、表名、状态码等翻成中文业务文案。
  React.useEffect(() => installBusinessCopy(() => document.body), []);
  return (
    <div className="app-root" data-testid="app-root">
      <TaskJourneyProvider>
        <RouterProvider initialPath={initialPath} />
      </TaskJourneyProvider>
    </div>
  );
}

export default App;
