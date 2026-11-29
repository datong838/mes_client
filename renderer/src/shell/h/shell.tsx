import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

/**
 * T-H1-shell — H 端壳（入口 / 导航 / 端型专属布局）
 *
 * 职责：
 *  - 作为 H 端（手持/移动端型）渲染层入口，挂载共享组件（SharedSlot）。
 *  - 提供导航（NavRail / NavItem）与端型专属布局（HShellLayout）。
 *  - 未授权 H 模块时整端不可进：AuthGate 在授权校验失败时渲染阻断页，不渲染任何子路由。
 *
 * 依赖约定：
 *  - T-D2-renderer-bootstrap 提供 React 渲染层（本文件导出 HShellRoot 供 bootstrap 挂载）。
 *  - T-D2-api-client 提供类型化 HTTP 客户端（通过 HShellApiClient 注入，避免硬编码依赖）。
 *  - T-D1-shell 提供 Electron 主进程/preload/IPC（授权信息经 apiClient 拉取）。
 */

export type HModuleId = 'h.dashboard' | 'h.tasks' | 'h.scan' | 'h.profile';

export interface HNavItem {
  readonly id: HModuleId;
  readonly label: string;
  readonly icon: string;
}

export const H_NAV_ITEMS: readonly HNavItem[] = [
  { id: 'h.dashboard', label: '总览', icon: '◧' },
  { id: 'h.tasks', label: '任务', icon: '☰' },
  { id: 'h.scan', label: '扫码', icon: '▣' },
  { id: 'h.profile', label: '我的', icon: '◉' },
];

export interface HAuthState {
  readonly authorized: boolean;
  readonly modules: readonly HModuleId[];
  readonly reason?: string;
}

export interface HShellApiClient {
  fetchHAuth(): Promise<HAuthState>;
}

export type HShellErrorCode =
  | 'H_AUTH_DENIED'
  | 'H_AUTH_FETCH_FAILED'
  | 'H_NAV_INVALID'
  | 'H_MODULE_UNAUTHORIZED';

export class HShellError extends Error {
  public readonly code: HShellErrorCode;
  constructor(code: HShellErrorCode, message: string) {
    super(message);
    this.name = 'HShellError';
    this.code = code;
  }
}

export interface SharedComponentProps {
  readonly moduleId: HModuleId;
}

export type SharedComponent = React.ComponentType<SharedComponentProps>;

export interface HShellContextValue {
  readonly auth: HAuthState;
  readonly activeModule: HModuleId;
  readonly navigate: (id: HModuleId) => void;
  readonly shared: Readonly<Record<HModuleId, SharedComponent>>;
}

const HShellContext = createContext<HShellContextValue | null>(null);

export function useHShell(): HShellContextValue {
  const ctx = useContext(HShellContext);
  if (ctx === null) {
    throw new HShellError('H_AUTH_DENIED', 'useHShell 必须在 HShellRoot 内使用');
  }
  return ctx;
}

export function isHModuleId(value: unknown): value is HModuleId {
  return (
    typeof value === 'string' &&
    (H_NAV_ITEMS as readonly HNavItem[]).some((item) => item.id === value)
  );
}

export function assertAuthorizedModule(
  auth: HAuthState,
  id: HModuleId,
): void {
  if (!auth.authorized) {
    throw new HShellError('H_AUTH_DENIED', 'H 端未授权，整端不可进');
  }
  if (!auth.modules.includes(id)) {
    throw new HShellError('H_MODULE_UNAUTHORIZED', `模块未授权: ${id}`);
  }
}

export interface NavRailProps {
  readonly items: readonly HNavItem[];
  readonly active: HModuleId;
  readonly allowed: readonly HModuleId[];
  readonly onSelect: (id: HModuleId) => void;
}

export function NavRail(props: NavRailProps): React.ReactElement {
  const { items, active, allowed, onSelect } = props;
  return (
    <nav className="h-nav-rail" aria-label="H 端导航">
      {items.map((item) => {
        const enabled = allowed.includes(item.id);
        return (
          <button
            key={item.id}
            type="button"
            className={
              'h-nav-item' +
              (item.id === active ? ' is-active' : '') +
              (enabled ? '' : ' is-disabled')
            }
            aria-current={item.id === active ? 'page' : undefined}
            disabled={!enabled}
            onClick={() => {
              if (!enabled) {
                return;
              }
              onSelect(item.id);
            }}
          >
            <span className="h-nav-icon" aria-hidden="true">
              {item.icon}
            </span>
            <span className="h-nav-label">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}

export interface HShellLayoutProps {
  readonly children: React.ReactNode;
  readonly nav: React.ReactNode;
  readonly title: string;
}

export function HShellLayout(props: HShellLayoutProps): React.ReactElement {
  const { children, nav, title } = props;
  return (
    <div className="h-shell-layout" data-end-type="handheld">
      <header className="h-shell-header">
        <h1 className="h-shell-title">{title}</h1>
      </header>
      <main className="h-shell-main">{children}</main>
      <footer className="h-shell-footer">{nav}</footer>
    </div>
  );
}

export interface AuthGateProps {
  readonly auth: HAuthState;
  readonly children: React.ReactNode;
}

export function AuthGate(props: AuthGateProps): React.ReactElement {
  const { auth, children } = props;
  if (!auth.authorized) {
    return (
      <div className="h-shell-blocked" role="alert" data-code="H_AUTH_DENIED">
        <h2>H 端不可用</h2>
        <p>{auth.reason ?? '当前账号未授权 H 模块，整端不可进。'}</p>
      </div>
    );
  }
  return <>{children}</>;
}

export interface HShellRootProps {
  readonly apiClient: HShellApiClient;
  readonly shared: Readonly<Record<HModuleId, SharedComponent>>;
  readonly initialModule?: HModuleId;
}

type LoadState =
  | { readonly kind: 'loading' }
  | { readonly kind: 'ready'; readonly auth: HAuthState }
  | { readonly kind: 'error'; readonly code: HShellErrorCode; readonly message: string };

export function HShellRoot(props: HShellRootProps): React.ReactElement {
  const { apiClient, shared, initialModule } = props;
  const [state, setState] = useState<LoadState>({ kind: 'loading' });
  const [activeModule, setActiveModule] = useState<HModuleId>(
    initialModule !== undefined && isHModuleId(initialModule) ? initialModule : 'h.dashboard',
  );

  useEffect(() => {
    let cancelled = false;
    apiClient
      .fetchHAuth()
      .then((auth) => {
        if (cancelled) {
          return;
        }
        setState({ kind: 'ready', auth });
      })
      .catch((err: unknown) => {
        if (cancelled) {
          return;
        }
        const message = err instanceof Error ? err.message : '授权校验失败';
        setState({ kind: 'error', code: 'H_AUTH_FETCH_FAILED', message });
      });
    return () => {
      cancelled = true;
    };
  }, [apiClient]);

  const navigate = useCallback(
    (id: HModuleId) => {
      if (!isHModuleId(id)) {
        throw new HShellError('H_NAV_INVALID', `非法导航目标: ${String(id)}`);
      }
      setActiveModule(id);
    },
    [],
  );

  const readyAuth = state.kind === 'ready' ? state.auth : null;

  const ctxValue = useMemo<HShellContextValue | null>(() => {
    if (readyAuth === null) {
      return null;
    }
    return { auth: readyAuth, activeModule, navigate, shared };
  }, [readyAuth, activeModule, navigate, shared]);

  if (state.kind === 'loading') {
    return (
      <div className="h-shell-loading" role="status">
        正在校验 H 端授权…
      </div>
    );
  }

  if (state.kind === 'error') {
    return (
      <div className="h-shell-blocked" role="alert" data-code={state.code}>
        <h2>H 端不可用</h2>
        <p>{state.message}</p>
      </div>
    );
  }

  const auth = state.auth;
  const allowed = auth.modules;
  const effectiveActive: HModuleId = allowed.includes(activeModule)
    ? activeModule
    : (allowed[0] ?? activeModule);

  const SharedView = shared[effectiveActive];
  const navItem = H_NAV_ITEMS.find((item) => item.id === effectiveActive);

  return (
    <HShellContext.Provider value={ctxValue as HShellContextValue}>
      <AuthGate auth={auth}>
        <HShellLayout
          title={navItem !== undefined ? navItem.label : 'H 端'}
          nav={
            <NavRail
              items={H_NAV_ITEMS}
              active={effectiveActive}
              allowed={allowed}
              onSelect={navigate}
            />
          }
        >
          {SharedView !== undefined ? (
            <SharedView moduleId={effectiveActive} />
          ) : (
            <div className="h-shell-empty">模块未注册共享组件: {effectiveActive}</div>
          )}
        </HShellLayout>
      </AuthGate>
    </HShellContext.Provider>
  );
}

export default HShellRoot;
