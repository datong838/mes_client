import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

/**
 * T-U1-shell — U 端壳（desktop 域）
 *
 * 职责：
 *  - 入口：U 端根组件 <UShell />，负责授权门禁 + 端型专属布局。
 *  - 导航：侧边导航 + 顶部面包屑，导航项由模块清单驱动。
 *  - 端型专属布局：desktop 端使用「侧栏 + 主区」双栏布局。
 *  - 加载共享组件：通过注入的 SharedComponents 注册表按名解析，缺失即报错。
 *  - 未授权 U 模块时整端不可进：授权失败渲染 <UAccessDenied />，不渲染任何业务内容。
 *
 * 依赖约定：
 *  - T-D2-renderer-bootstrap 提供 React 渲染层（本文件只导出组件，不自行 mount）。
 *  - T-D2-api-client 提供类型化 HTTP 客户端（通过 UApiClient 接口注入）。
 *  - T-D1-shell 提供 preload/IPC（通过 UAuthProvider 注入授权查询）。
 */

/* ------------------------------------------------------------------ */
/* 类型与错误码                                                        */
/* ------------------------------------------------------------------ */

export type UEndpointType = 'desktop' | 'web' | 'mobile';

export type UModuleId = string;

export interface UModuleDescriptor {
  readonly id: UModuleId;
  readonly title: string;
  /** 导航图标名，由共享组件注册表解析；缺省则不渲染图标。 */
  readonly icon?: string;
  /** 该模块依赖的共享组件名列表。 */
  readonly sharedComponents?: readonly string[];
}

export interface UAuthSnapshot {
  readonly authorized: boolean;
  /** 已授权的 U 模块 id 集合。 */
  readonly modules: readonly UModuleId[];
  /** 授权失败原因，用于展示。 */
  readonly reason?: string;
}

export interface UApiClient {
  get<T>(path: string): Promise<T>;
}

export interface UAuthProvider {
  /** 查询当前用户对 U 端的授权快照。 */
  loadAuth(): Promise<UAuthSnapshot>;
}

export type USharedComponent = React.ComponentType<Record<string, unknown>>;

export interface USharedComponentRegistry {
  /** 按名解析共享组件；不存在返回 undefined。 */
  resolve(name: string): USharedComponent | undefined;
}

export const U_SHELL_ERROR = {
  AUTH_LOAD_FAILED: 'U_SHELL_AUTH_LOAD_FAILED',
  UNAUTHORIZED: 'U_SHELL_UNAUTHORIZED',
  MODULE_NOT_AUTHORIZED: 'U_SHELL_MODULE_NOT_AUTHORIZED',
  MODULE_UNKNOWN: 'U_SHELL_MODULE_UNKNOWN',
  SHARED_COMPONENT_MISSING: 'U_SHELL_SHARED_COMPONENT_MISSING',
  INVALID_NAV_TARGET: 'U_SHELL_INVALID_NAV_TARGET',
} as const;

export type UShellErrorCode = (typeof U_SHELL_ERROR)[keyof typeof U_SHELL_ERROR];

export class UShellError extends Error {
  readonly code: UShellErrorCode;
  constructor(code: UShellErrorCode, message: string) {
    super(message);
    this.name = 'UShellError';
    this.code = code;
  }
}

/* ------------------------------------------------------------------ */
/* 入参校验                                                            */
/* ------------------------------------------------------------------ */

function assertNonEmptyString(value: unknown, field: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new UShellError(U_SHELL_ERROR.INVALID_NAV_TARGET, `字段 ${field} 必须为非空字符串`);
  }
  return value;
}

/** 校验并规范化模块清单（原为私有；测试要验"重复 id 必须拒绝"，故导出）。 */
export function normalizeModules(input: readonly UModuleDescriptor[]): readonly UModuleDescriptor[] {
  if (!Array.isArray(input)) {
    throw new UShellError(U_SHELL_ERROR.MODULE_UNKNOWN, '模块清单必须为数组');
  }
  const seen = new Set<string>();
  const out: UModuleDescriptor[] = [];
  for (const raw of input) {
    if (raw === null || typeof raw !== 'object') {
      throw new UShellError(U_SHELL_ERROR.MODULE_UNKNOWN, '模块描述必须为对象');
    }
    const id = assertNonEmptyString(raw.id, 'module.id');
    const title = assertNonEmptyString(raw.title, 'module.title');
    if (seen.has(id)) {
      throw new UShellError(U_SHELL_ERROR.MODULE_UNKNOWN, `模块 id 重复: ${id}`);
    }
    seen.add(id);
    out.push({
      id,
      title,
      icon: raw.icon,
      sharedComponents: raw.sharedComponents ? [...raw.sharedComponents] : undefined,
    });
  }
  return out;
}

function normalizeAuth(snapshot: UAuthSnapshot): UAuthSnapshot {
  if (snapshot === null || typeof snapshot !== 'object') {
    throw new UShellError(U_SHELL_ERROR.AUTH_LOAD_FAILED, '授权快照必须为对象');
  }
  if (typeof snapshot.authorized !== 'boolean') {
    throw new UShellError(U_SHELL_ERROR.AUTH_LOAD_FAILED, '授权快照 authorized 必须为布尔值');
  }
  if (!Array.isArray(snapshot.modules)) {
    throw new UShellError(U_SHELL_ERROR.AUTH_LOAD_FAILED, '授权快照 modules 必须为数组');
  }
  const modules = snapshot.modules.map((m) => assertNonEmptyString(m, 'auth.modules[]'));
  return {
    authorized: snapshot.authorized,
    modules,
    reason: typeof snapshot.reason === 'string' ? snapshot.reason : undefined,
  };
}

/* ------------------------------------------------------------------ */
/* 授权门禁（service 层）                                              */
/* ------------------------------------------------------------------ */

export interface UAccessDecision {
  readonly allowed: boolean;
  readonly authorizedModules: readonly UModuleId[];
  readonly reason?: string;
}

/**
 * 计算 U 端整体准入：
 *  - authorized=false → 整端不可进。
 *  - authorized=true 但无任何已授权模块 → 整端不可进（无内容可展示）。
 */
export function decideAccess(snapshot: UAuthSnapshot): UAccessDecision {
  const normalized = normalizeAuth(snapshot);
  if (!normalized.authorized) {
    return {
      allowed: false,
      authorizedModules: [],
      reason: normalized.reason ?? '当前账号未授权 U 端',
    };
  }
  if (normalized.modules.length === 0) {
    return {
      allowed: false,
      authorizedModules: [],
      reason: normalized.reason ?? '当前账号未授权任何 U 模块',
    };
  }
  return { allowed: true, authorizedModules: normalized.modules };
}

/** 过滤出已授权模块，保持清单顺序。 */
export function filterAuthorizedModules(
  all: readonly UModuleDescriptor[],
  authorizedModules: readonly UModuleId[],
): readonly UModuleDescriptor[] {
  const allowed = new Set(authorizedModules);
  return all.filter((m) => allowed.has(m.id));
}

/* ------------------------------------------------------------------ */
/* 共享组件加载（service 层）                                          */
/* ------------------------------------------------------------------ */

export function resolveSharedComponents(
  registry: USharedComponentRegistry,
  names: readonly string[] | undefined,
): ReadonlyMap<string, USharedComponent> {
  const map = new Map<string, USharedComponent>();
  if (!names) return map;
  for (const name of names) {
    const comp = registry.resolve(name);
    if (!comp) {
      throw new UShellError(
        U_SHELL_ERROR.SHARED_COMPONENT_MISSING,
        `共享组件缺失: ${name}`,
      );
    }
    map.set(name, comp);
  }
  return map;
}

/* ------------------------------------------------------------------ */
/* 导航状态（Context）                                                 */
/* ------------------------------------------------------------------ */

export interface UNavState {
  readonly activeModuleId: UModuleId;
  readonly navigate: (moduleId: UModuleId) => void;
}

const UNavContext = createContext<UNavState | null>(null);

export function useUNav(): UNavState {
  const ctx = useContext(UNavContext);
  if (!ctx) {
    throw new UShellError(U_SHELL_ERROR.INVALID_NAV_TARGET, 'useUNav 必须在 UShell 内使用');
  }
  return ctx;
}

/* ------------------------------------------------------------------ */
/* 视图组件                                                            */
/* ------------------------------------------------------------------ */

export interface UAccessDeniedProps {
  readonly reason: string;
  readonly code: UShellErrorCode;
}

export function UAccessDenied({ reason, code }: UAccessDeniedProps): React.ReactElement {
  return (
    <div className="u-shell u-shell--denied" data-testid="u-access-denied" data-code={code}>
      <h1 className="u-shell__denied-title">U 端不可访问</h1>
      <p className="u-shell__denied-reason">{reason}</p>
    </div>
  );
}

export interface ULoadingProps {
  readonly label?: string;
}

export function ULoading({ label = '加载中…' }: ULoadingProps): React.ReactElement {
  return (
    <div className="u-shell u-shell--loading" data-testid="u-loading" role="status" aria-live="polite">
      {label}
    </div>
  );
}

export interface UErrorProps {
  readonly message: string;
  readonly code: UShellErrorCode;
  readonly onRetry?: () => void;
}

export function UErrorView({ message, code, onRetry }: UErrorProps): React.ReactElement {
  return (
    <div className="u-shell u-shell--error" data-testid="u-error" data-code={code}>
      <p className="u-shell__error-message">{message}</p>
      {onRetry ? (
        <button type="button" className="u-shell__retry" onClick={onRetry}>
          重试
        </button>
      ) : null}
    </div>
  );
}

export interface UNavItemProps {
  readonly module: UModuleDescriptor;
  readonly active: boolean;
  readonly icon?: USharedComponent;
  readonly onSelect: (moduleId: UModuleId) => void;
}

export function UNavItem({ module, active, icon: Icon, onSelect }: UNavItemProps): React.ReactElement {
  return (
    <li className="u-shell__nav-item">
      <button
        type="button"
        className={`u-shell__nav-button${active ? ' is-active' : ''}`}
        aria-current={active ? 'page' : undefined}
        data-module-id={module.id}
        onClick={() => onSelect(module.id)}
      >
        {Icon ? <Icon name={module.icon} /> : null}
        <span className="u-shell__nav-label">{module.title}</span>
      </button>
    </li>
  );
}

export interface UModuleContentProps {
  readonly module: UModuleDescriptor;
  readonly shared: ReadonlyMap<string, USharedComponent>;
}

export function UModuleContent({ module, shared }: UModuleContentProps): React.ReactElement {
  const entries = [...shared.entries()];
  return (
    <section className="u-shell__content" data-testid="u-module-content" data-module-id={module.id}>
      <h2 className="u-shell__content-title">{module.title}</h2>
      {entries.length === 0 ? (
        <p className="u-shell__content-empty">该模块暂无共享组件。</p>
      ) : (
        entries.map(([name, Comp]) => (
          <div className="u-shell__shared" data-shared-name={name} key={name}>
            <Comp />
          </div>
        ))
      )}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 端型专属布局                                                        */
/* ------------------------------------------------------------------ */

export interface UDesktopLayoutProps {
  readonly modules: readonly UModuleDescriptor[];
  readonly activeModuleId: UModuleId;
  readonly onSelect: (moduleId: UModuleId) => void;
  readonly iconFor: (module: UModuleDescriptor) => USharedComponent | undefined;
  readonly children: React.ReactNode;
}

export function UDesktopLayout({
  modules,
  activeModuleId,
  onSelect,
  iconFor,
  children,
}: UDesktopLayoutProps): React.ReactElement {
  const active = modules.find((m) => m.id === activeModuleId);
  return (
    <div className="u-shell u-shell--desktop" data-testid="u-shell-desktop" data-endpoint="desktop">
      <aside className="u-shell__sidebar">
        <div className="u-shell__brand">U 端</div>
        <nav className="u-shell__nav" aria-label="U 端导航">
          <ul className="u-shell__nav-list">
            {modules.map((m) => (
              <UNavItem
                key={m.id}
                module={m}
                active={m.id === activeModuleId}
                icon={iconFor(m)}
                onSelect={onSelect}
              />
            ))}
          </ul>
        </nav>
      </aside>
      <div className="u-shell__main">
        <header className="u-shell__header">
          <span className="u-shell__breadcrumb" data-testid="u-breadcrumb">
            {active ? active.title : ''}
          </span>
        </header>
        <main className="u-shell__body">{children}</main>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 入口组件                                                            */
/* ------------------------------------------------------------------ */

export interface UShellProps {
  readonly endpoint: UEndpointType;
  readonly authProvider: UAuthProvider;
  readonly apiClient: UApiClient;
  readonly sharedRegistry: USharedComponentRegistry;
  readonly modules: readonly UModuleDescriptor[];
  /** 初始选中模块；缺省取第一个已授权模块。 */
  readonly initialModuleId?: UModuleId;
}

type LoadState =
  | { readonly kind: 'loading' }
  | { readonly kind: 'denied'; readonly reason: string; readonly code: UShellErrorCode }
  | { readonly kind: 'error'; readonly message: string; readonly code: UShellErrorCode }
  | {
      readonly kind: 'ready';
      readonly modules: readonly UModuleDescriptor[];
      readonly sharedByModule: ReadonlyMap<UModuleId, ReadonlyMap<string, USharedComponent>>;
    };

export function UShell(props: UShellProps): React.ReactElement {
  const { endpoint, authProvider, apiClient, sharedRegistry, modules, initialModuleId } = props;

  // 入参校验：apiClient 必须可用（避免未注入导致运行期静默失败）。
  if (!apiClient || typeof apiClient.get !== 'function') {
    throw new UShellError(U_SHELL_ERROR.AUTH_LOAD_FAILED, 'apiClient 未注入或缺少 get 方法');
  }
  if (!authProvider || typeof authProvider.loadAuth !== 'function') {
    throw new UShellError(U_SHELL_ERROR.AUTH_LOAD_FAILED, 'authProvider 未注入或缺少 loadAuth 方法');
  }

  const declaredModules = useMemo(() => normalizeModules(modules), [modules]);
  const [state, setState] = useState<LoadState>({ kind: 'loading' });
  const [activeModuleId, setActiveModuleId] = useState<UModuleId | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setState({ kind: 'loading' });

    (async () => {
      try {
        const snapshot = await authProvider.loadAuth();
        if (cancelled) return;

        const decision = decideAccess(snapshot);
        if (!decision.allowed) {
          setState({
            kind: 'denied',
            reason: decision.reason ?? '未授权',
            code: U_SHELL_ERROR.UNAUTHORIZED,
          });
          return;
        }

        const visible = filterAuthorizedModules(declaredModules, decision.authorizedModules);
        if (visible.length === 0) {
          setState({
            kind: 'denied',
            reason: '已授权模块均未在 U 端注册',
            code: U_SHELL_ERROR.MODULE_NOT_AUTHORIZED,
          });
          return;
        }

        const sharedByModule = new Map<UModuleId, ReadonlyMap<string, USharedComponent>>();
        for (const m of visible) {
          sharedByModule.set(m.id, resolveSharedComponents(sharedRegistry, m.sharedComponents));
        }

        if (cancelled) return;
        setState({ kind: 'ready', modules: visible, sharedByModule });
        setActiveModuleId((prev) => {
          if (prev && visible.some((m) => m.id === prev)) return prev;
          if (initialModuleId && visible.some((m) => m.id === initialModuleId)) return initialModuleId;
          return visible[0]!.id;
        });
      } catch (err) {
        if (cancelled) return;
        if (err instanceof UShellError) {
          setState({ kind: 'error', message: err.message, code: err.code });
        } else {
          const message = err instanceof Error ? err.message : String(err);
          setState({ kind: 'error', message, code: U_SHELL_ERROR.AUTH_LOAD_FAILED });
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authProvider, declaredModules, initialModuleId, reloadToken, sharedRegistry]);

  const navigate = useCallback(
    (moduleId: UModuleId) => {
      if (state.kind !== 'ready') {
        throw new UShellError(U_SHELL_ERROR.INVALID_NAV_TARGET, '壳未就绪，无法导航');
      }
      if (!state.modules.some((m) => m.id === moduleId)) {
        throw new UShellError(U_SHELL_ERROR.MODULE_NOT_AUTHORIZED, `模块未授权或不存在: ${moduleId}`);
      }
      setActiveModuleId(moduleId);
    },
    [state],
  );

  const navState = useMemo<UNavState | null>(() => {
    if (state.kind !== 'ready' || !activeModuleId) return null;
    return { activeModuleId, navigate };
  }, [state, activeModuleId, navigate]);

  const iconFor = useCallback(
    (module: UModuleDescriptor): USharedComponent | undefined => {
      if (!module.icon) return undefined;
      return sharedRegistry.resolve(module.icon);
    },
    [sharedRegistry],
  );

  if (state.kind === 'loading') {
    return <ULoading />;
  }

  if (state.kind === 'denied') {
    return <UAccessDenied reason={state.reason} code={state.code} />;
  }

  if (state.kind === 'error') {
    return (
      <UErrorView
        message={state.message}
        code={state.code}
        onRetry={() => setReloadToken((n) => n + 1)}
      />
    );
  }

  const active = state.modules.find((m) => m.id === activeModuleId) ?? state.modules[0]!;
  const shared = state.sharedByModule.get(active.id) ?? new Map<string, USharedComponent>();

  const content = <UModuleContent module={active} shared={shared} />;

  // 端型专属布局：desktop 使用侧栏双栏；其余端型复用同一壳但标记端型。
  const body =
    endpoint === 'desktop' ? (
      <UDesktopLayout
        modules={state.modules}
        activeModuleId={active.id}
        onSelect={navigate}
        iconFor={iconFor}
      >
        {content}
      </UDesktopLayout>
    ) : (
      <div className="u-shell" data-testid="u-shell-generic" data-endpoint={endpoint}>
        <nav className="u-shell__nav" aria-label="U 端导航">
          <ul className="u-shell__nav-list">
            {state.modules.map((m) => (
              <UNavItem
                key={m.id}
                module={m}
                active={m.id === active.id}
                icon={iconFor(m)}
                onSelect={navigate}
              />
            ))}
          </ul>
        </nav>
        <main className="u-shell__body">{content}</main>
      </div>
    );

  return navState ? <UNavContext.Provider value={navState}>{body}</UNavContext.Provider> : body;
}

export default UShell;
