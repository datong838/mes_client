import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

/**
 * T-W1-shell — W 端（桌面端）壳层。
 *
 * 职责：
 *  - 入口：挂载 W 端根组件，负责授权门禁（未授权 W 模块时整端不可进）。
 *  - 导航：W 端专属侧边导航 + 顶部栏，路由状态由壳层持有。
 *  - 端型专属布局：桌面端三栏布局（导航 / 主区 / 辅助区）。
 *  - 加载共享组件：通过注入的共享组件注册表（SharedComponentRegistry）解析并渲染。
 *
 * 依赖约定：
 *  - T-D1-shell：Electron 主进程/preload/IPC —— 通过 `WShellBridge` 抽象注入（不直接 import electron）。
 *  - T-D2-renderer-bootstrap：React 渲染层 —— 本文件导出 `mountWShell` 供 bootstrap 调用。
 *  - T-D2-api-client：类型化 HTTP 客户端 —— 通过 `WShellApiClient` 抽象注入。
 */

/* ------------------------------------------------------------------ */
/* 类型与契约                                                          */
/* ------------------------------------------------------------------ */

export type WModuleId = string;

export interface WNavItem {
  readonly id: string;
  readonly label: string;
  readonly moduleId: WModuleId;
  readonly icon?: string;
  readonly order?: number;
}

export interface WModuleGrant {
  readonly moduleId: WModuleId;
  readonly granted: boolean;
}

export interface WShellSession {
  readonly userId: string;
  readonly displayName: string;
  readonly grants: ReadonlyArray<WModuleGrant>;
}

/** T-D2-api-client 的最小依赖面（类型化 HTTP 客户端）。 */
export interface WShellApiClient {
  get<T>(path: string): Promise<T>;
}

/** T-D1-shell 的最小依赖面（preload 暴露的桥）。 */
export interface WShellBridge {
  readonly platform: 'win32' | 'darwin' | 'linux' | string;
  getSession(): Promise<WShellSession | null>;
  onSessionChanged(listener: (session: WShellSession | null) => void): () => void;
}

/** 共享组件注册表（由 renderer-bootstrap 提供）。 */
export type SharedComponent = React.ComponentType<Record<string, unknown>>;
export type SharedComponentRegistry = Readonly<Record<string, SharedComponent>>;

export interface WShellProps {
  readonly bridge: WShellBridge;
  readonly api: WShellApiClient;
  readonly shared: SharedComponentRegistry;
  readonly navItems?: ReadonlyArray<WNavItem>;
  readonly initialRoute?: string;
}

/* ------------------------------------------------------------------ */
/* 错误码                                                              */
/* ------------------------------------------------------------------ */

export const WShellErrorCode = {
  UNAUTHORIZED: 'W_SHELL_UNAUTHORIZED',
  SESSION_LOAD_FAILED: 'W_SHELL_SESSION_LOAD_FAILED',
  INVALID_ROUTE: 'W_SHELL_INVALID_ROUTE',
  SHARED_COMPONENT_MISSING: 'W_SHELL_SHARED_COMPONENT_MISSING',
} as const;

export type WShellErrorCode = (typeof WShellErrorCode)[keyof typeof WShellErrorCode];

export class WShellError extends Error {
  public readonly code: WShellErrorCode;

  constructor(code: WShellErrorCode, message: string) {
    super(message);
    this.name = 'WShellError';
    this.code = code;
  }
}

/* ------------------------------------------------------------------ */
/* 纯逻辑：校验 / 授权 / 导航                                          */
/* ------------------------------------------------------------------ */

export const W_MODULE_ID = 'TNET';

export const DEFAULT_NAV_ITEMS: ReadonlyArray<WNavItem> = Object.freeze([
  { id: 'overview', label: '总览', moduleId: W_MODULE_ID, order: 0 },
  { id: 'tasks', label: '任务', moduleId: W_MODULE_ID, order: 1 },
  { id: 'settings', label: '设置', moduleId: W_MODULE_ID, order: 2 },
]);

/** 入参校验：bridge / api / shared 必须齐备。 */
export function validateShellProps(props: Partial<WShellProps> | null | undefined): void {
  if (!props || typeof props !== 'object') {
    throw new WShellError(WShellErrorCode.UNAUTHORIZED, 'W 端壳缺少初始化参数');
  }
  const { bridge, api, shared } = props;
  if (!bridge || typeof bridge.getSession !== 'function' || typeof bridge.onSessionChanged !== 'function') {
    throw new WShellError(WShellErrorCode.SESSION_LOAD_FAILED, 'W 端壳缺少有效的 bridge（T-D1-shell）');
  }
  if (!api || typeof api.get !== 'function') {
    throw new WShellError(WShellErrorCode.SESSION_LOAD_FAILED, 'W 端壳缺少有效的 api client（T-D2-api-client）');
  }
  if (!shared || typeof shared !== 'object') {
    throw new WShellError(WShellErrorCode.SHARED_COMPONENT_MISSING, 'W 端壳缺少共享组件注册表');
  }
}

/** 授权判定：会话存在且 W 模块被授权，才允许进入整端。 */
export function isWModuleAuthorized(session: WShellSession | null | undefined): boolean {
  if (!session || typeof session.userId !== 'string' || session.userId.length === 0) {
    return false;
  }
  if (!Array.isArray(session.grants)) {
    return false;
  }
  return session.grants.some((g) => g.moduleId === W_MODULE_ID && g.granted === true);
}

/** 导航项排序 + 去重（按 id）。 */
export function normalizeNavItems(items: ReadonlyArray<WNavItem> | undefined): ReadonlyArray<WNavItem> {
  const source = items && items.length > 0 ? items : DEFAULT_NAV_ITEMS;
  const seen = new Set<string>();
  const valid: WNavItem[] = [];
  for (const item of source) {
    if (!item || typeof item.id !== 'string' || item.id.length === 0) continue;
    if (typeof item.label !== 'string' || item.label.length === 0) continue;
    if (typeof item.moduleId !== 'string' || item.moduleId.length === 0) continue;
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    valid.push(item);
  }
  return Object.freeze(
    valid.sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || a.id.localeCompare(b.id)),
  );
}

/** 路由校验：必须命中导航项，否则抛 INVALID_ROUTE。 */
export function resolveRoute(
  route: string | undefined,
  navItems: ReadonlyArray<WNavItem>,
): string {
  if (navItems.length === 0) {
    throw new WShellError(WShellErrorCode.INVALID_ROUTE, 'W 端导航为空，无法解析路由');
  }
  if (route === undefined || route === null || route === '') {
    return navItems[0].id;
  }
  const hit = navItems.find((item) => item.id === route);
  if (!hit) {
    throw new WShellError(WShellErrorCode.INVALID_ROUTE, `未知路由: ${String(route)}`);
  }
  return hit.id;
}

/** 从共享组件注册表解析组件，缺失即报错。 */
export function resolveSharedComponent(
  shared: SharedComponentRegistry,
  name: string,
): SharedComponent {
  const component = shared[name];
  if (!component) {
    throw new WShellError(
      WShellErrorCode.SHARED_COMPONENT_MISSING,
      `共享组件缺失: ${name}`,
    );
  }
  return component;
}

/* ------------------------------------------------------------------ */
/* 壳层上下文                                                          */
/* ------------------------------------------------------------------ */

export interface WShellContextValue {
  readonly session: WShellSession;
  readonly route: string;
  readonly navItems: ReadonlyArray<WNavItem>;
  readonly navigate: (route: string) => void;
  readonly shared: SharedComponentRegistry;
  readonly platform: string;
}

const WShellContext = createContext<WShellContextValue | null>(null);

export function useWShell(): WShellContextValue {
  const ctx = useContext(WShellContext);
  if (!ctx) {
    throw new WShellError(WShellErrorCode.UNAUTHORIZED, 'useWShell 必须在 WShellProvider 内使用');
  }
  return ctx;
}

/* ------------------------------------------------------------------ */
/* 视图组件                                                            */
/* ------------------------------------------------------------------ */

const styles = {
  root: {
    display: 'grid',
    gridTemplateColumns: '220px 1fr 280px',
    gridTemplateRows: '48px 1fr',
    height: '100vh',
    width: '100vw',
    fontFamily: 'system-ui, -apple-system, "Segoe UI", sans-serif',
    background: '#0f1115',
    color: '#e6e8ee',
  } as React.CSSProperties,
  topbar: {
    gridColumn: '1 / -1',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '0 16px',
    borderBottom: '1px solid #232733',
    background: '#151922',
  } as React.CSSProperties,
  nav: {
    borderRight: '1px solid #232733',
    padding: '12px 8px',
    overflowY: 'auto',
  } as React.CSSProperties,
  main: {
    padding: '16px',
    overflow: 'auto',
  } as React.CSSProperties,
  aside: {
    borderLeft: '1px solid #232733',
    padding: '12px',
    overflowY: 'auto',
  } as React.CSSProperties,
  navButton: (active: boolean): React.CSSProperties => ({
    display: 'block',
    width: '100%',
    textAlign: 'left',
    padding: '8px 12px',
    marginBottom: '4px',
    borderRadius: '6px',
    border: 'none',
    cursor: 'pointer',
    background: active ? '#2a3550' : 'transparent',
    color: active ? '#ffffff' : '#aab2c5',
    fontSize: '14px',
  }),
  gate: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100vh',
    width: '100vw',
    gap: '12px',
    background: '#0f1115',
    color: '#e6e8ee',
    fontFamily: 'system-ui, -apple-system, "Segoe UI", sans-serif',
  } as React.CSSProperties,
};

export interface WShellProviderProps {
  readonly value: WShellContextValue;
  readonly children: React.ReactNode;
}

export function WShellProvider({ value, children }: WShellProviderProps): React.ReactElement {
  return <WShellContext.Provider value={value}>{children}</WShellContext.Provider>;
}

export interface WShellLayoutProps {
  readonly children?: React.ReactNode;
}

/** 桌面端专属三栏布局。 */
export function WShellLayout({ children }: WShellLayoutProps): React.ReactElement {
  const { session, route, navItems, navigate, platform } = useWShell();
  return (
    <div style={styles.root} data-testid="w-shell-root" data-platform={platform}>
      <header style={styles.topbar} data-testid="w-shell-topbar">
        <strong>TNET · W 端</strong>
        <span data-testid="w-shell-user">{session.displayName || session.userId}</span>
      </header>
      <nav style={styles.nav} data-testid="w-shell-nav">
        {navItems.map((item) => (
          <button
            key={item.id}
            type="button"
            style={styles.navButton(item.id === route)}
            aria-current={item.id === route ? 'page' : undefined}
            onClick={() => navigate(item.id)}
          >
            {item.label}
          </button>
        ))}
      </nav>
      <main style={styles.main} data-testid="w-shell-main">
        {children}
      </main>
      <aside style={styles.aside} data-testid="w-shell-aside">
        <small>路由：{route}</small>
      </aside>
    </div>
  );
}

export interface WShellGateProps {
  readonly code: WShellErrorCode;
  readonly message: string;
}

/** 未授权 / 加载失败时的整端门禁页。 */
export function WShellGate({ code, message }: WShellGateProps): React.ReactElement {
  return (
    <div style={styles.gate} data-testid="w-shell-gate" data-error-code={code}>
      <h2 style={{ margin: 0 }}>无法进入 W 端</h2>
      <p style={{ margin: 0, color: '#aab2c5' }}>{message}</p>
      <code style={{ color: '#ff8a8a' }}>{code}</code>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 根组件                                                              */
/* ------------------------------------------------------------------ */

type LoadState =
  | { readonly status: 'loading' }
  | { readonly status: 'ready'; readonly session: WShellSession }
  | { readonly status: 'denied'; readonly code: WShellErrorCode; readonly message: string };

export function WShell(props: WShellProps): React.ReactElement {
  const { bridge, api, shared, navItems: navItemsProp, initialRoute } = props;

  // 入参校验（同步，失败直接抛错，由 bootstrap 的错误边界兜底）。
  validateShellProps(props);

  const navItems = useMemo(() => normalizeNavItems(navItemsProp), [navItemsProp]);
  const [state, setState] = useState<LoadState>({ status: 'loading' });
  const [route, setRoute] = useState<string>(() => {
    try {
      return resolveRoute(initialRoute, navItems);
    } catch {
      return navItems[0]?.id ?? '';
    }
  });

  const applySession = useCallback((session: WShellSession | null) => {
    if (!isWModuleAuthorized(session)) {
      setState({
        status: 'denied',
        code: WShellErrorCode.UNAUTHORIZED,
        message: '当前账号未被授权访问 W 模块（TNET），整端不可进。',
      });
      return;
    }
    setState({ status: 'ready', session: session as WShellSession });
  }, []);

  useEffect(() => {
    let cancelled = false;
    bridge
      .getSession()
      .then((session) => {
        if (!cancelled) applySession(session);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setState({
          status: 'denied',
          code: WShellErrorCode.SESSION_LOAD_FAILED,
          message: err instanceof Error ? err.message : '会话加载失败',
        });
      });
    const unsubscribe = bridge.onSessionChanged((session) => {
      if (!cancelled) applySession(session);
    });
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [bridge, applySession]);

  // 保持 api 引用被使用（供子模块通过 context 之外的注入使用），避免未使用告警。
  void api;

  const navigate = useCallback(
    (next: string) => {
      try {
        setRoute(resolveRoute(next, navItems));
      } catch {
        // 非法路由保持当前路由不变。
      }
    },
    [navItems],
  );

  const contextValue = useMemo<WShellContextValue | null>(() => {
    if (state.status !== 'ready') return null;
    return {
      session: state.session,
      route,
      navItems,
      navigate,
      shared,
      platform: bridge.platform,
    };
  }, [state, route, navItems, navigate, shared, bridge.platform]);

  if (state.status === 'loading') {
    return (
      <div style={styles.gate} data-testid="w-shell-loading">
        <span>正在加载 W 端…</span>
      </div>
    );
  }

  if (state.status === 'denied') {
    return <WShellGate code={state.code} message={state.message} />;
  }

  if (!contextValue) {
    return (
      <WShellGate
        code={WShellErrorCode.UNAUTHORIZED}
        message="W 端上下文初始化失败。"
      />
    );
  }

  return (
    <WShellProvider value={contextValue}>
      <WShellLayout>
        <WShellRouteOutlet />
      </WShellLayout>
    </WShellProvider>
  );
}

/** 路由出口：按当前路由从共享组件注册表加载页面组件。 */
export function WShellRouteOutlet(): React.ReactElement {
  const { route, shared } = useWShell();
  const componentName = `w:${route}`;
  const Component = shared[componentName];
  if (!Component) {
    return (
      <div data-testid="w-shell-route-missing" data-error-code={WShellErrorCode.SHARED_COMPONENT_MISSING}>
        <p>共享组件缺失：{componentName}</p>
      </div>
    );
  }
  return (
    <div data-testid="w-shell-route" data-route={route}>
      <Component />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 入口（供 T-D2-renderer-bootstrap 调用）                             */
/* ------------------------------------------------------------------ */

export interface MountWShellOptions extends WShellProps {
  readonly container: HTMLElement;
  readonly render: (element: React.ReactElement, container: HTMLElement) => void;
}

/**
 * W 端壳入口：校验参数后渲染根组件。
 * bootstrap 负责传入 ReactDOM 的 render 实现，避免本文件直接依赖 react-dom。
 */
export function mountWShell(options: MountWShellOptions): void {
  const { container, render, ...shellProps } = options;
  if (!container || typeof container !== 'object') {
    throw new WShellError(WShellErrorCode.UNAUTHORIZED, 'W 端壳缺少挂载容器');
  }
  if (typeof render !== 'function') {
    throw new WShellError(WShellErrorCode.UNAUTHORIZED, 'W 端壳缺少 render 实现');
  }
  validateShellProps(shellProps);
  render(<WShell {...shellProps} />, container);
}

export default WShell;
