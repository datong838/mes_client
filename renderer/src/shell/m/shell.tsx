import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

/**
 * M 端（移动/紧凑端型）壳：入口 / 导航 / 端型专属布局。
 *
 * 设计要点：
 * - 端型专属布局：M 端使用底部 TabBar + 单页栈式内容区（紧凑布局）。
 * - 加载共享组件：通过 SharedComponentLoader 注入（由 renderer-bootstrap 提供），
 *   壳本身不直接依赖具体共享组件实现，避免循环依赖。
 * - 未授权 M 模块时整端不可进：授权校验失败 -> 渲染阻断页，不渲染任何导航/内容。
 */

/* ------------------------------------------------------------------ */
/* 类型与错误码                                                       */
/* ------------------------------------------------------------------ */

export type ShellErrorCode =
  | 'SHELL_UNAUTHORIZED'
  | 'SHELL_AUTH_LOAD_FAILED'
  | 'SHELL_NAV_INVALID'
  | 'SHELL_NAV_DUPLICATE';

export interface ShellError {
  code: ShellErrorCode;
  message: string;
}

export interface MModuleDescriptor {
  /** 模块唯一 id，例如 'tnet.desktop.m' */
  id: string;
  /** 展示名 */
  title: string;
  /** 是否允许 M 端访问 */
  mEnabled: boolean;
}

export interface MNavItem {
  /** 导航 key，必须唯一 */
  key: string;
  /** 展示名 */
  label: string;
  /** 关联模块 id */
  moduleId: string;
  /** 图标（可选，纯文本/emoji 或组件） */
  icon?: React.ReactNode;
}

export interface SharedComponentLoader {
  /** 加载共享组件；返回 null 表示不可用 */
  load(name: string): React.ComponentType<Record<string, unknown>> | null;
}

export interface MShellAuthProvider {
  /** 拉取当前用户可访问的模块列表 */
  fetchAuthorizedModules(): Promise<MModuleDescriptor[]>;
}

export interface MShellProps {
  auth: MShellAuthProvider;
  shared: SharedComponentLoader;
  /** 导航配置（由上层注入，壳负责校验） */
  nav: MNavItem[];
  /** 初始选中导航 key */
  initialKey?: string;
  /** 共享组件名（默认 'SharedHeader'） */
  headerComponentName?: string;
}

/* ------------------------------------------------------------------ */
/* 输入校验（handler 层职责）                                          */
/* ------------------------------------------------------------------ */

export function validateNav(nav: MNavItem[]): ShellError | null {
  if (!Array.isArray(nav) || nav.length === 0) {
    return { code: 'SHELL_NAV_INVALID', message: '导航配置不能为空' };
  }
  const seen = new Set<string>();
  for (const item of nav) {
    if (!item || typeof item.key !== 'string' || item.key.trim() === '') {
      return { code: 'SHELL_NAV_INVALID', message: '导航项 key 非法' };
    }
    if (typeof item.label !== 'string' || item.label.trim() === '') {
      return { code: 'SHELL_NAV_INVALID', message: `导航项 ${item.key} label 非法` };
    }
    if (typeof item.moduleId !== 'string' || item.moduleId.trim() === '') {
      return { code: 'SHELL_NAV_INVALID', message: `导航项 ${item.key} moduleId 非法` };
    }
    if (seen.has(item.key)) {
      return { code: 'SHELL_NAV_DUPLICATE', message: `导航项 key 重复: ${item.key}` };
    }
    seen.add(item.key);
  }
  return null;
}

/** 过滤出 M 端可用且已授权的导航项 */
export function resolveAuthorizedNav(
  nav: MNavItem[],
  modules: MModuleDescriptor[],
): MNavItem[] {
  const allowed = new Set(
    modules.filter((m) => m.mEnabled).map((m) => m.id),
  );
  return nav.filter((item) => allowed.has(item.moduleId));
}

/* ------------------------------------------------------------------ */
/* 授权状态                                                            */
/* ------------------------------------------------------------------ */

type AuthState =
  | { status: 'loading' }
  | { status: 'error'; error: ShellError }
  | { status: 'ready'; modules: MModuleDescriptor[] };

function useMAuthorization(auth: MShellAuthProvider): AuthState {
  const [state, setState] = useState<AuthState>({ status: 'loading' });

  useEffect(() => {
    let cancelled = false;
    setState({ status: 'loading' });
    auth
      .fetchAuthorizedModules()
      .then((modules) => {
        if (cancelled) return;
        if (!Array.isArray(modules)) {
          setState({
            status: 'error',
            error: { code: 'SHELL_AUTH_LOAD_FAILED', message: '授权数据格式非法' },
          });
          return;
        }
        setState({ status: 'ready', modules });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const message = err instanceof Error ? err.message : '授权加载失败';
        setState({
          status: 'error',
          error: { code: 'SHELL_AUTH_LOAD_FAILED', message },
        });
      });
    return () => {
      cancelled = true;
    };
  }, [auth]);

  return state;
}

/* ------------------------------------------------------------------ */
/* 上下文                                                              */
/* ------------------------------------------------------------------ */

interface MShellContextValue {
  activeKey: string;
  navigate(key: string): void;
  modules: MModuleDescriptor[];
}

const MShellContext = createContext<MShellContextValue | null>(null);

export function useMShell(): MShellContextValue {
  const ctx = useContext(MShellContext);
  if (!ctx) {
    throw new Error('useMShell 必须在 MShell 内部使用');
  }
  return ctx;
}

/* ------------------------------------------------------------------ */
/* 子组件                                                              */
/* ------------------------------------------------------------------ */

function BlockedScreen({ error }: { error: ShellError }): React.ReactElement {
  return (
    <div
      data-testid="m-shell-blocked"
      data-error-code={error.code}
      style={{ padding: 24, textAlign: 'center' }}
    >
      <h2>无法进入 M 端</h2>
      <p>{error.message}</p>
    </div>
  );
}

function LoadingScreen(): React.ReactElement {
  return (
    <div data-testid="m-shell-loading" style={{ padding: 24, textAlign: 'center' }}>
      正在校验 M 端授权…
    </div>
  );
}

function TabBar({
  items,
  activeKey,
  onSelect,
}: {
  items: MNavItem[];
  activeKey: string;
  onSelect(key: string): void;
}): React.ReactElement {
  return (
    <nav
      data-testid="m-shell-tabbar"
      style={{
        display: 'flex',
        borderTop: '1px solid #ddd',
        position: 'sticky',
        bottom: 0,
        background: '#fff',
      }}
    >
      {items.map((item) => {
        const active = item.key === activeKey;
        return (
          <button
            key={item.key}
            type="button"
            data-testid={`m-shell-tab-${item.key}`}
            aria-current={active ? 'page' : undefined}
            onClick={() => onSelect(item.key)}
            style={{
              flex: 1,
              padding: '10px 4px',
              border: 'none',
              background: active ? '#eef' : 'transparent',
              fontWeight: active ? 600 : 400,
              cursor: 'pointer',
            }}
          >
            {item.icon ? <span aria-hidden="true">{item.icon}</span> : null}
            <span>{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}

/* ------------------------------------------------------------------ */
/* 主壳                                                                */
/* ------------------------------------------------------------------ */

export function MShell(props: MShellProps): React.ReactElement {
  const {
    auth,
    shared,
    nav,
    initialKey,
    headerComponentName = 'SharedHeader',
  } = props;

  const navError = useMemo(() => validateNav(nav), [nav]);
  const authState = useMAuthorization(auth);

  const authorizedNav = useMemo(() => {
    if (authState.status !== 'ready') return [];
    return resolveAuthorizedNav(nav, authState.modules);
  }, [authState, nav]);

  const [activeKey, setActiveKey] = useState<string>(() => initialKey ?? '');

  useEffect(() => {
    if (authorizedNav.length === 0) {
      setActiveKey('');
      return;
    }
    const exists = authorizedNav.some((i) => i.key === activeKey);
    if (!exists) {
      setActiveKey(authorizedNav[0].key);
    }
  }, [authorizedNav, activeKey]);

  const navigate = useCallback(
    (key: string) => {
      if (authorizedNav.some((i) => i.key === key)) {
        setActiveKey(key);
      }
    },
    [authorizedNav],
  );

  const ctxValue = useMemo<MShellContextValue>(
    () => ({
      activeKey,
      navigate,
      modules: authState.status === 'ready' ? authState.modules : [],
    }),
    [activeKey, navigate, authState],
  );

  if (navError) {
    return <BlockedScreen error={navError} />;
  }

  if (authState.status === 'loading') {
    return <LoadingScreen />;
  }

  if (authState.status === 'error') {
    return <BlockedScreen error={authState.error} />;
  }

  // 未授权任何 M 模块 -> 整端不可进
  if (authorizedNav.length === 0) {
    return (
      <BlockedScreen
        error={{ code: 'SHELL_UNAUTHORIZED', message: '当前账号未授权任何 M 端模块' }}
      />
    );
  }

  const Header = shared.load(headerComponentName);
  const activeItem = authorizedNav.find((i) => i.key === activeKey) ?? authorizedNav[0];

  return (
    <MShellContext.Provider value={ctxValue}>
      <div
        data-testid="m-shell-root"
        data-end-type="m"
        style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}
      >
        {Header ? (
          <Header title={activeItem.label} endType="m" />
        ) : (
          <header
            data-testid="m-shell-header-fallback"
            style={{ padding: '12px 16px', borderBottom: '1px solid #ddd', fontWeight: 600 }}
          >
            {activeItem.label}
          </header>
        )}

        <main data-testid="m-shell-content" style={{ flex: 1, padding: 16 }}>
          <section data-testid={`m-shell-page-${activeItem.key}`}>
            <h3>{activeItem.label}</h3>
            <p>模块：{activeItem.moduleId}</p>
          </section>
        </main>

        <TabBar items={authorizedNav} activeKey={activeItem.key} onSelect={navigate} />
      </div>
    </MShellContext.Provider>
  );
}

export default MShell;
