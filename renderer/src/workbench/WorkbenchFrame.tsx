import React, { useCallback, useMemo, useState } from 'react';

export interface WorkbenchTab {
  id: string;
  title: string;
  /** 任务页签对应的视图标识，由上层路由/视图注册表解析 */
  view: string;
  /** 是否可关闭，默认 true */
  closable?: boolean;
  /** 是否有未保存改动，用于显示脏标记 */
  dirty?: boolean;
}

export interface WorkbenchNavItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  /** 点击后打开的任务页签 */
  tab?: Omit<WorkbenchTab, 'id'> & { id?: string };
  disabled?: boolean;
}

export interface WorkbenchFrameProps {
  /** 窄栏导航项 */
  navItems: WorkbenchNavItem[];
  /** 初始页签 */
  initialTabs?: WorkbenchTab[];
  /** 初始激活页签 id */
  initialActiveTabId?: string;
  /** 画布渲染器：根据页签返回内容 */
  renderView: (tab: WorkbenchTab) => React.ReactNode;
  /** 页签集合变化回调 */
  onTabsChange?: (tabs: WorkbenchTab[], activeTabId: string | null) => void;
  /** 窄栏宽度，默认 64 */
  railWidth?: number;
  /** 自定义类名 */
  className?: string;
}

export interface WorkbenchFrameState {
  tabs: WorkbenchTab[];
  activeTabId: string | null;
}

export type WorkbenchAction =
  | { type: 'open'; tab: WorkbenchTab }
  | { type: 'close'; tabId: string }
  | { type: 'activate'; tabId: string };

const DEFAULT_RAIL_WIDTH = 64;

/** 纯函数 reducer，便于单测与幂等校验 */
export function workbenchReducer(
  state: WorkbenchFrameState,
  action: WorkbenchAction,
): WorkbenchFrameState {
  switch (action.type) {
    case 'open': {
      const existing = state.tabs.find((t) => t.id === action.tab.id);
      if (existing) {
        // 幂等：重复打开同一页签只激活，不重复插入
        if (state.activeTabId === existing.id) {
          return state;
        }
        return { ...state, activeTabId: existing.id };
      }
      return {
        tabs: [...state.tabs, action.tab],
        activeTabId: action.tab.id,
      };
    }
    case 'close': {
      const index = state.tabs.findIndex((t) => t.id === action.tabId);
      if (index === -1) {
        return state;
      }
      const target = state.tabs[index];
      if (target && target.closable === false) {
        return state;
      }
      const nextTabs = state.tabs.filter((t) => t.id !== action.tabId);
      let nextActive = state.activeTabId;
      if (state.activeTabId === action.tabId) {
        const fallback = nextTabs[index] ?? nextTabs[index - 1] ?? null;
        nextActive = fallback ? fallback.id : null;
      }
      return { tabs: nextTabs, activeTabId: nextActive };
    }
    case 'activate': {
      if (!state.tabs.some((t) => t.id === action.tabId)) {
        return state;
      }
      if (state.activeTabId === action.tabId) {
        return state;
      }
      return { ...state, activeTabId: action.tabId };
    }
    default:
      return state;
  }
}

/** 校验页签输入，非法返回错误信息 */
export function validateTab(tab: WorkbenchTab): string | null {
  if (!tab || typeof tab !== 'object') {
    return 'TAB_INVALID: tab must be an object';
  }
  if (typeof tab.id !== 'string' || tab.id.trim() === '') {
    return 'TAB_INVALID_ID: tab.id must be a non-empty string';
  }
  if (typeof tab.title !== 'string' || tab.title.trim() === '') {
    return 'TAB_INVALID_TITLE: tab.title must be a non-empty string';
  }
  if (typeof tab.view !== 'string' || tab.view.trim() === '') {
    return 'TAB_INVALID_VIEW: tab.view must be a non-empty string';
  }
  return null;
}

const styles = {
  root: {
    display: 'flex',
    height: '100%',
    width: '100%',
    overflow: 'hidden',
    background: '#1e1f22',
    color: '#e6e6e6',
    fontFamily: 'system-ui, -apple-system, sans-serif',
  } as React.CSSProperties,
  rail: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 8,
    padding: '12px 0',
    background: '#2b2d30',
    borderRight: '1px solid #3c3f41',
    flex: '0 0 auto',
  } as React.CSSProperties,
  railButton: (active: boolean, disabled: boolean): React.CSSProperties => ({
    width: 44,
    height: 44,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    border: 'none',
    cursor: disabled ? 'not-allowed' : 'pointer',
    background: active ? '#3574f0' : 'transparent',
    color: disabled ? '#5a5d61' : '#e6e6e6',
    fontSize: 12,
    opacity: disabled ? 0.6 : 1,
  }),
  main: {
    display: 'flex',
    flexDirection: 'column',
    flex: '1 1 auto',
    minWidth: 0,
  } as React.CSSProperties,
  tabBar: {
    display: 'flex',
    alignItems: 'stretch',
    height: 36,
    background: '#2b2d30',
    borderBottom: '1px solid #3c3f41',
    overflowX: 'auto',
    flex: '0 0 auto',
  } as React.CSSProperties,
  tab: (active: boolean): React.CSSProperties => ({
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    padding: '0 10px',
    border: 'none',
    borderRight: '1px solid #3c3f41',
    background: active ? '#1e1f22' : 'transparent',
    color: active ? '#ffffff' : '#b0b3b8',
    cursor: 'pointer',
    fontSize: 13,
    whiteSpace: 'nowrap',
  }),
  dirtyDot: {
    width: 6,
    height: 6,
    borderRadius: '50%',
    background: '#e6b800',
  } as React.CSSProperties,
  closeBtn: {
    border: 'none',
    background: 'transparent',
    color: 'inherit',
    cursor: 'pointer',
    fontSize: 14,
    lineHeight: 1,
    padding: 0,
  } as React.CSSProperties,
  canvas: {
    flex: '1 1 auto',
    overflow: 'auto',
    position: 'relative',
  } as React.CSSProperties,
  empty: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
    color: '#6f7377',
    fontSize: 14,
  } as React.CSSProperties,
};

export function WorkbenchFrame(props: WorkbenchFrameProps): React.ReactElement {
  const {
    navItems,
    initialTabs = [],
    initialActiveTabId,
    renderView,
    onTabsChange,
    railWidth = DEFAULT_RAIL_WIDTH,
    className,
  } = props;

  const [state, setState] = useState<WorkbenchFrameState>(() => {
    const validTabs: WorkbenchTab[] = [];
    for (const tab of initialTabs) {
      if (validateTab(tab) === null) {
        validTabs.push(tab);
      }
    }
    const active =
      initialActiveTabId && validTabs.some((t) => t.id === initialActiveTabId)
        ? initialActiveTabId
        : validTabs.length > 0
          ? validTabs[0]!.id
          : null;
    return { tabs: validTabs, activeTabId: active };
  });

  const dispatch = useCallback(
    (action: WorkbenchAction) => {
      setState((prev) => {
        const next = workbenchReducer(prev, action);
        if (next !== prev && onTabsChange) {
          onTabsChange(next.tabs, next.activeTabId);
        }
        return next;
      });
    },
    [onTabsChange],
  );

  const handleNavClick = useCallback(
    (item: WorkbenchNavItem) => {
      if (item.disabled || !item.tab) {
        return;
      }
      const tab: WorkbenchTab = {
        id: item.tab.id ?? item.id,
        title: item.tab.title,
        view: item.tab.view,
        closable: item.tab.closable,
        dirty: item.tab.dirty,
      };
      const error = validateTab(tab);
      if (error) {
        // 非法输入直接忽略，保持框架稳定
        return;
      }
      dispatch({ type: 'open', tab });
    },
    [dispatch],
  );

  const activeTab = useMemo(
    () => state.tabs.find((t) => t.id === state.activeTabId) ?? null,
    [state.tabs, state.activeTabId],
  );

  return (
    <div
      className={className}
      style={styles.root}
      data-testid="workbench-frame"
      data-active-tab={state.activeTabId ?? ''}
    >
      <nav
        style={{ ...styles.rail, width: railWidth }}
        aria-label="workbench-rail"
        data-testid="workbench-rail"
      >
        {navItems.map((item) => {
          const isActive = item.tab ? state.activeTabId === (item.tab.id ?? item.id) : false;
          return (
            <button
              key={item.id}
              type="button"
              title={item.label}
              aria-label={item.label}
              aria-pressed={isActive}
              disabled={item.disabled === true}
              style={styles.railButton(isActive, item.disabled === true)}
              onClick={() => handleNavClick(item)}
              data-testid={`rail-item-${item.id}`}
            >
              {item.icon ?? item.label.slice(0, 2)}
            </button>
          );
        })}
      </nav>
      <section style={styles.main}>
        <div style={styles.tabBar} role="tablist" data-testid="workbench-tabbar">
          {state.tabs.map((tab) => {
            const isActive = tab.id === state.activeTabId;
            return (
              <div
                key={tab.id}
                role="tab"
                aria-selected={isActive}
                tabIndex={0}
                style={styles.tab(isActive)}
                onClick={() => dispatch({ type: 'activate', tabId: tab.id })}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    dispatch({ type: 'activate', tabId: tab.id });
                  }
                }}
                data-testid={`tab-${tab.id}`}
              >
                {tab.dirty ? <span style={styles.dirtyDot} aria-label="dirty" /> : null}
                <span>{tab.title}</span>
                {tab.closable !== false ? (
                  <button
                    type="button"
                    aria-label={`close-${tab.title}`}
                    style={styles.closeBtn}
                    onClick={(e) => {
                      e.stopPropagation();
                      dispatch({ type: 'close', tabId: tab.id });
                    }}
                    data-testid={`close-${tab.id}`}
                  >
                    ×
                  </button>
                ) : null}
              </div>
            );
          })}
        </div>
        <div style={styles.canvas} data-testid="workbench-canvas">
          {activeTab ? (
            renderView(activeTab)
          ) : (
            <div style={styles.empty}>No open tasks</div>
          )}
        </div>
      </section>
    </div>
  );
}

export default WorkbenchFrame;
