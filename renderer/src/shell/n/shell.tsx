import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

/**
 * N 端壳（desktop / TNET 模块）
 *
 * 职责：
 *  - 入口：挂载 N 端根组件，加载共享组件（通过注入的 loader 解耦具体实现）
 *  - 导航：N 端专属导航项，切换视图
 *  - 端型专属布局：桌面端侧边栏 + 顶栏 + 内容区
 *  - 授权门禁：未授权 N 模块时整端不可进（渲染拒绝页，不渲染任何业务内容）
 *
 * 依赖约定（由上游注入，避免本卡直接耦合具体实现）：
 *  - T-D2-renderer-bootstrap: 提供 React 渲染层（本文件导出 NShell 供其挂载）
 *  - T-D2-api-client: 提供类型化 HTTP 客户端（通过 NShellProps.apiClient 注入）
 *  - T-D1-shell: Electron 主进程/preload/IPC（通过 NShellProps.ipc 注入）
 */

/* ------------------------------------------------------------------ */
/* 类型定义                                                            */
/* ------------------------------------------------------------------ */

export type NModuleId = 'tnet';

export interface NNavItem {
  readonly id: string;
  readonly label: string;
  readonly icon?: string;
  /** 该导航项所需权限，缺省表示仅需模块授权 */
  readonly permission?: string;
}

export interface NAuthorization {
  /** 已授权模块列表 */
  readonly modules: readonly string[];
  /** 已授予的细粒度权限 */
  readonly permissions: readonly string[];
}

export interface NApiClient {
  get<T>(path: string, init?: { signal?: AbortSignal }): Promise<T>;
}

export interface NIpcBridge {
  invoke<T>(channel: string, payload?: unknown): Promise<T>;
}

export interface NSharedComponents {
  /** 共享组件：加载态 */
  readonly Spinner: React.ComponentType<{ label?: string }>;
  /** 共享组件：错误/拒绝提示 */
  readonly Alert: React.ComponentType<{ level: 'error' | 'warning' | 'info'; title: string; message?: string }>;
}

export interface NShellProps {
  readonly apiClient: NApiClient;
  readonly ipc: NIpcBridge;
  readonly authorization: NAuthorization;
  readonly shared: NSharedComponents;
  /** 导航项，缺省使用内置 N 端导航 */
  readonly navItems?: readonly NNavItem[];
  /** 视图渲染器：按导航 id 返回内容 */
  readonly renderView?: (navId: string) => React.ReactNode;
  /** 授权校验失败回调 */
  readonly onDenied?: (reason: string) => void;
}

/* ------------------------------------------------------------------ */
/* 常量与错误码                                                        */
/* ------------------------------------------------------------------ */

export const N_MODULE_ID: NModuleId = 'tnet';

export const N_ERROR_CODES = {
  MODULE_NOT_AUTHORIZED: 'N_MODULE_NOT_AUTHORIZED',
  NAV_NOT_FOUND: 'N_NAV_NOT_FOUND',
  NAV_FORBIDDEN: 'N_NAV_FORBIDDEN',
  VIEW_RENDER_FAILED: 'N_VIEW_RENDER_FAILED',
} as const;

export type NErrorCode = (typeof N_ERROR_CODES)[keyof typeof N_ERROR_CODES];

export class NShellError extends Error {
  public readonly code: NErrorCode;

  public constructor(code: NErrorCode, message: string) {
    super(message);
    this.name = 'NShellError';
    this.code = code;
  }
}

export const DEFAULT_N_NAV_ITEMS: readonly NNavItem[] = [
  { id: 'overview', label: '总览', icon: '▦' },
  { id: 'devices', label: '设备', icon: '▤' },
  { id: 'alerts', label: '告警', icon: '⚠' },
  { id: 'settings', label: '设置', icon: '⚙', permission: 'tnet.settings.write' },
];

/* ------------------------------------------------------------------ */
/* 纯函数：授权与导航校验（可单测）                                     */
/* ------------------------------------------------------------------ */

export function isModuleAuthorized(auth: NAuthorization, moduleId: string = N_MODULE_ID): boolean {
  if (!auth || !Array.isArray(auth.modules)) {
    return false;
  }
  return auth.modules.includes(moduleId);
}

export function assertModuleAuthorized(auth: NAuthorization, moduleId: string = N_MODULE_ID): void {
  if (!isModuleAuthorized(auth, moduleId)) {
    throw new NShellError(
      N_ERROR_CODES.MODULE_NOT_AUTHORIZED,
      `模块 ${moduleId} 未授权，N 端不可进入`,
    );
  }
}

export function filterAuthorizedNav(
  items: readonly NNavItem[],
  auth: NAuthorization,
): readonly NNavItem[] {
  const permissions = Array.isArray(auth?.permissions) ? auth.permissions : [];
  return items.filter((item) => item.permission === undefined || permissions.includes(item.permission));
}

export function resolveNav(
  items: readonly NNavItem[],
  navId: string,
  auth: NAuthorization,
): NNavItem {
  const item = items.find((candidate) => candidate.id === navId);
  if (!item) {
    throw new NShellError(N_ERROR_CODES.NAV_NOT_FOUND, `导航项 ${navId} 不存在`);
  }
  const permissions = Array.isArray(auth?.permissions) ? auth.permissions : [];
  if (item.permission !== undefined && !permissions.includes(item.permission)) {
    throw new NShellError(N_ERROR_CODES.NAV_FORBIDDEN, `导航项 ${navId} 无权限访问`);
  }
  return item;
}

/* ------------------------------------------------------------------ */
/* 内部上下文                                                          */
/* ------------------------------------------------------------------ */

interface NShellContextValue {
  readonly apiClient: NApiClient;
  readonly ipc: NIpcBridge;
  readonly authorization: NAuthorization;
  readonly activeNavId: string;
  readonly navigate: (navId: string) => void;
}

const NShellContext = createContext<NShellContextValue | null>(null);

export function useNShell(): NShellContextValue {
  const ctx = useContext(NShellContext);
  if (!ctx) {
    throw new NShellError(N_ERROR_CODES.VIEW_RENDER_FAILED, 'useNShell 必须在 NShell 内使用');
  }
  return ctx;
}

/* ------------------------------------------------------------------ */
/* 子组件                                                              */
/* ------------------------------------------------------------------ */

interface NSidebarProps {
  readonly items: readonly NNavItem[];
  readonly activeNavId: string;
  readonly onNavigate: (navId: string) => void;
}

function NSidebar({ items, activeNavId, onNavigate }: NSidebarProps): React.ReactElement {
  return (
    <nav className="n-shell__sidebar" aria-label="N 端导航">
      <div className="n-shell__brand">TNET · N</div>
      <ul className="n-shell__nav-list">
        {items.map((item) => {
          const active = item.id === activeNavId;
          return (
            <li key={item.id} className={active ? 'n-shell__nav-item is-active' : 'n-shell__nav-item'}>
              <button
                type="button"
                className="n-shell__nav-button"
                aria-current={active ? 'page' : undefined}
                onClick={() => onNavigate(item.id)}
              >
                {item.icon ? <span className="n-shell__nav-icon" aria-hidden="true">{item.icon}</span> : null}
                <span className="n-shell__nav-label">{item.label}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

interface NTopbarProps {
  readonly title: string;
  readonly moduleId: string;
}

function NTopbar({ title, moduleId }: NTopbarProps): React.ReactElement {
  return (
    <header className="n-shell__topbar">
      <h1 className="n-shell__title">{title}</h1>
      <span className="n-shell__badge">desktop · {moduleId}</span>
    </header>
  );
}

/* ------------------------------------------------------------------ */
/* 主组件                                                              */
/* ------------------------------------------------------------------ */

export function NShell(props: NShellProps): React.ReactElement {
  const {
    apiClient,
    ipc,
    authorization,
    shared,
    navItems = DEFAULT_N_NAV_ITEMS,
    renderView,
    onDenied,
  } = props;

  const authorized = isModuleAuthorized(authorization);
  const visibleNav = useMemo(
    () => (authorized ? filterAuthorizedNav(navItems, authorization) : []),
    [authorized, navItems, authorization],
  );

  const [activeNavId, setActiveNavId] = useState<string>(() => visibleNav[0]?.id ?? '');

  useEffect(() => {
    if (!authorized) {
      onDenied?.(N_ERROR_CODES.MODULE_NOT_AUTHORIZED);
    }
  }, [authorized, onDenied]);

  useEffect(() => {
    if (visibleNav.length === 0) {
      if (activeNavId !== '') {
        setActiveNavId('');
      }
      return;
    }
    const stillVisible = visibleNav.some((item) => item.id === activeNavId);
    if (!stillVisible) {
      setActiveNavId(visibleNav[0]!.id);
    }
  }, [visibleNav, activeNavId]);

  const navigate = useCallback(
    (navId: string) => {
      try {
        resolveNav(visibleNav, navId, authorization);
        setActiveNavId(navId);
      } catch (error) {
        if (error instanceof NShellError) {
          // 导航被拒绝时保持当前视图，不抛到渲染层
          return;
        }
        throw error;
      }
    },
    [visibleNav, authorization],
  );

  const contextValue = useMemo<NShellContextValue>(
    () => ({ apiClient, ipc, authorization, activeNavId, navigate }),
    [apiClient, ipc, authorization, activeNavId, navigate],
  );

  // 门禁：未授权 N 模块时整端不可进
  if (!authorized) {
    const { Alert } = shared;
    return (
      <div className="n-shell n-shell--denied" data-testid="n-shell-denied">
        <Alert
          level="error"
          title="无法进入 N 端"
          message={`当前账号未授权模块 ${N_MODULE_ID}（${N_ERROR_CODES.MODULE_NOT_AUTHORIZED}）`}
        />
      </div>
    );
  }

  const { Spinner, Alert } = shared;

  if (visibleNav.length === 0) {
    return (
      <div className="n-shell" data-testid="n-shell">
        <NTopbar title="N 端" moduleId={N_MODULE_ID} />
        <main className="n-shell__content">
          <Alert level="warning" title="无可用导航" message="当前账号没有可访问的 N 端导航项" />
        </main>
      </div>
    );
  }

  const activeItem = visibleNav.find((item) => item.id === activeNavId) ?? visibleNav[0]!;

  let content: React.ReactNode;
  if (renderView) {
    try {
      content = renderView(activeItem.id);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      content = (
        <Alert
          level="error"
          title="视图渲染失败"
          message={`${N_ERROR_CODES.VIEW_RENDER_FAILED}: ${message}`}
        />
      );
    }
  } else {
    content = <Spinner label={`正在加载 ${activeItem.label}…`} />;
  }

  return (
    <NShellContext.Provider value={contextValue}>
      <div className="n-shell n-shell--desktop" data-testid="n-shell">
        <NSidebar items={visibleNav} activeNavId={activeItem.id} onNavigate={navigate} />
        <div className="n-shell__main">
          <NTopbar title={activeItem.label} moduleId={N_MODULE_ID} />
          <main className="n-shell__content" data-testid="n-shell-content">
            {content}
          </main>
        </div>
      </div>
    </NShellContext.Provider>
  );
}

export default NShell;
