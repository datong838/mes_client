import React from 'react';
import { TableAutoPager } from './TableAutoPager.js';
import { PageEmptyHint } from './PageEmptyHint.js';

export interface NavItem {
  path: string;
  label: string;
  group: string;
  /** 收起态（68px）显示的两字短名；不填则取 label 前两个字 */
  short?: string;
}

/** 侧栏导航：与路由表一一对应，按业务域分组（口径同视觉稿的工作区划分）。 */
export const NAV_ITEMS: readonly NavItem[] = [
  { path: '/planning/calendar', short: '日历', label: '生产日历', group: '计划' },
  { path: '/order/outcome', short: '交付', label: '订单交付结果', group: '计划' },
  { path: '/order/batch-planning', short: '排产', label: '订单分批排产', group: '计划' },

  { path: '/purchase/journeys', label: '采购到货跟进', group: '采购' },
  { path: '/engineering/task-route', label: '工程任务路线', group: '工程' },

  { path: '/quality/quantity-unit-review', short: '核对', label: '数量单位核对', group: '质量' },

  { path: '/equipment/maintenance-journey', label: '设备保养旅程', group: '设备' },
  { path: '/equipment/task-route', label: '设备任务路线', group: '设备' },

  { path: '/finance/task-route', label: '资金收付任务', group: '财务' },
  { path: '/finance/review-walkthrough', label: '资金流水审批', group: '财务' },
  { path: '/finance/payroll-calculation', short: '算薪', label: '薪资计算', group: '财务' },
  { path: '/finance/payroll-settlement', short: '发薪', label: '工资结算', group: '财务' },
  { path: '/finance/hedge-closing', label: '锁价平仓', group: '财务' },
  { path: '/finance/customer-credit', short: '信用', label: '客户信用', group: '财务' },
  { path: '/finance/bank-account', short: '账户', label: '银行账户', group: '财务' },
  { path: '/finance/settlement-source', short: '结算', label: '结算来源', group: '财务' },
  { path: '/finance/sales-fee-settlement', short: '销费', label: '销售费用结算', group: '财务' },
  { path: '/finance/payroll-variance', short: '偏差', label: '工资偏差', group: '财务' },
  { path: '/finance/invoice-match', short: '发票', label: '发票匹配', group: '财务' },


  { path: '/documents/task-route', label: '文档任务派发', group: '文档' },
  { path: '/documents/journey', label: '文档旅程', group: '文档' },

  { path: '/master/imports', label: '主数据导入', group: '主数据' },
  { path: '/master/version-comparison', short: '对照', label: '产品版本对照', group: '主数据' },
  { path: '/system/role-browse', label: '用户与权限浏览', group: '主数据' },
  { path: '/more/mold-life', label: '模具寿命', group: '扩展' },
  { path: '/equipment/availability', short: '可用', label: '设备可用性', group: '设备' },
  { path: '/equipment/tooling', short: '台账', label: '模具台账', group: '设备' },
  { path: '/equipment/tooling-lifecycle', short: '寿命', label: '工装寿命', group: '设备' },
  { path: '/equipment/mold-custody', short: '收发', label: '模具收发', group: '设备' },
  { path: '/equipment/mold-trial', short: '试模', label: '试模记录', group: '设备' },
  { path: '/equipment/mold-retirement', short: '报废', label: '报废评估', group: '设备' },

  { path: '/trace/order', short: '穿透', label: '订单主线穿透', group: '计划' },
  { path: '/pages', short: '全部', label: '全部页面', group: '扩展' },
  { path: '/stock/inventory', label: '库存总览', group: '库存' },
  { path: '/stock/theoretical', label: '理论库存', group: '库存' },
  { path: '/stock/material-consumption', short: '耗用', label: '物料耗用', group: '库存' },
  { path: '/stock/location-master', short: '库位', label: '库位主数据', group: '库存' },
  { path: '/stock/subcontract-materials', short: '委外', label: '委外材料', group: '库存' },
  { path: '/stock/warehouse-journey', short: '成品', label: '成品库存', group: '库存' },
  { path: '/stock/warehouse-task-route', short: '仓储', label: '仓储任务', group: '库存' },
  { path: '/x/aux-material', short: '辅料', label: '辅料领用', group: '库存' },
  { path: '/more/shift-handoff', short: '交接', label: '班次交接', group: '车间' },
  { path: '/more/shift-task-progress', short: '班次', label: '班次任务进度', group: '车间' },
  { path: '/more/shop-material-use', short: '用料', label: '现场用料', group: '车间' },

  { path: '/more/stocktake-variance', short: '盘点', label: '盘点差异', group: '扩展' },
  { path: '/more/order-journey', short: '旅程', label: '订单旅程', group: '扩展' },
  { path: '/more/tooling', label: '模具台账', group: '扩展' },
];


const GROUP_ORDER = ['计划', '采购', '库存', '工程', '质量', '车间', '设备', '财务', '文档', '主数据', '扩展'];

/** 极简图标集（线性 16px，描边 currentColor），避免引第三方图标包。 */
const ICONS: Record<string, React.ReactNode> = {
  计划: <path d="M3 4h10M3 8h10M3 12h6" />,
  采购: <path d="M2 3h2l1.5 8h8L15 5H5M6.5 14a1 1 0 100-2 1 1 0 000 2zm6 0a1 1 0 100-2 1 1 0 000 2z" />,
  工程: <path d="M3 13V3h6l4 4v6M3 13h10M9 3v4h4" />,
  质量: <path d="M8 2l5 2v4c0 3-2 5-5 6-3-1-5-3-5-6V4l5-2zM6 8l1.5 1.5L11 7" />,
  设备: <path d="M8 5.5A2.5 2.5 0 108 10.5 2.5 2.5 0 008 5.5zM8 1v2M8 13v2M1 8h2M13 8h2M3 3l1.5 1.5M11.5 11.5L13 13M13 3l-1.5 1.5M4.5 11.5L3 13" />,
  财务: <path d="M8 2v12M5 5h4.5a2 2 0 010 4H5h5" />,
  文档: <path d="M4 2h5l3 3v9H4zM9 2v3h3" />,
  主数据: <path d="M2 4h12M2 8h12M2 12h12" />,
  库存: <path d="M2 5h12v3H2zM2 10h12v3H2z" />,
  车间: <path d="M2 12V6l6-4 6 4v6M6 12V8h4v4" />,
  扩展: <path d="M3 8h10M8 3v10" />,
};

function GroupIcon({ group }: { group: string }): React.ReactElement {
  return (
    <span className="app-nav__icon" aria-hidden="true">
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
        {ICONS[group] ?? ICONS['主数据']}
      </svg>
    </span>
  );
}

export interface AppShellProps {
  path: string;
  title?: string;
  children: React.ReactNode;
}

/**
 * 应用外壳：左侧窄栏（68px，可展开到 228px）+ 顶栏面包屑 + 内容区。
 * 视觉口径见 docs/产品视觉交互设计 的 app-shell / sidebar / topbar。
 */
export function AppShell({ path, title, children }: AppShellProps): React.ReactElement {
  const [expanded, setExpanded] = React.useState(false);
  const active = NAV_ITEMS.find((n) => n.path === path);
  const groups = GROUP_ORDER.map((g) => [g, NAV_ITEMS.filter((n) => n.group === g)] as const).filter(
    ([, items]) => items.length > 0,
  );
  const short = (item: NavItem) => item.short ?? (item.label.length <= 2 ? item.label : item.label.slice(0, 2));

  // 面包屑：不在左侧导航里的页面（/page/*、/x/* 等）落到「全部页面」，避免只剩「我的工作」一级
  const [pageTitle, setPageTitle] = React.useState<string>('');
  React.useEffect(() => {
    // 生成路由的 title 是组件名（FuturesBook 之类），面包屑读页面自己的标题更贴近业务；
    // 有些页面把页标题写成 header 里的 h2，这里一并兜住。
    const h1 = document.querySelector('.app-content h1');
    const h2 = document.querySelector(".app-content .router-shell > * > header:first-child > h2");
    const el = h1 ?? h2;
    setPageTitle(el && el.textContent ? el.textContent.trim() : '');
  }, [path]);

  const notInNav = !active && path !== '/' && path !== '/workbench' && path !== '/pages';
  const tail = pageTitle || title || path;
  const crumbs = active
    ? [active.group, title ?? active.label]
    : notInNav
      ? ['全部页面', tail]
      : path === '/pages'
        ? ['全部页面']
        : [];

  return (
    <div className={`app-shell ${expanded ? 'nav-expanded' : 'nav-collapsed'}`} data-testid="app-shell">
      {/* 结构照视觉稿 App.jsx：brand → nav-toggle → nav(nav-group-label + nav-item) → sidebar-bottom */}
      <aside className="sidebar" aria-label="主导航">
        <a className="brand" href="#/workbench" aria-label="旭德智造MES 我的工作">
          <span className="brand-symbol" aria-hidden="true">
            <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 21V9l6 4V9l6 4V4l3 2v15z" />
              <path d="M3 21h18" />
            </svg>
          </span>
          {expanded ? (
            <span>
              <strong>旭德智造MES</strong>
              <small>制造协同工作空间</small>
            </span>
          ) : null}
        </a>

        <div className="nav-toggle">
          <button
            type="button"
            className="icon-button"
            onClick={() => setExpanded((v) => !v)}
            aria-label={expanded ? '收拢导航' : '展开导航'}
            aria-expanded={expanded}
          >
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
              <rect x="3" y="4" width="18" height="16" rx="3" />
              <path d="M9 4v16" />
            </svg>
          </button>
        </div>

        <nav aria-label="业务工作区">
          {groups.map(([group, items]) => (
            <React.Fragment key={group}>
              {expanded ? <div className="nav-group-label">{group}</div> : null}
              {items.map((item) => (
                <a
                  key={item.path}
                  href={`#${item.path}`}
                  className={`nav-item${item.path === path ? ' active' : ''}`}
                  title={item.label}
                  aria-label={item.label}
                  aria-current={item.path === path ? 'page' : undefined}
                >
                  <svg width="23" height="23" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
                    {ICONS[group] ?? ICONS['主数据']}
                  </svg>
                  <span>{expanded ? item.label : short(item)}</span>
                </a>
              ))}
            </React.Fragment>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <button type="button" className="nav-item" onClick={() => setExpanded((v) => !v)} title="显示与偏好">
            <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
              <circle cx="12" cy="12" r="3.2" />
              <path d="M12 3v2.2M12 18.8V21M3 12h2.2M18.8 12H21M5.6 5.6l1.6 1.6M16.8 16.8l1.6 1.6M18.4 5.6l-1.6 1.6M7.2 16.8l-1.6 1.6" />
            </svg>
            <span>{expanded ? '显示与偏好' : '设置'}</span>
          </button>
        </div>
      </aside>

      <main className="workspace">
        <div className="topbar">
          <div className="breadcrumbs">
            <a href="#/workbench">我的工作</a>
            {crumbs.map((crumb, index) => (
              <React.Fragment key={`${crumb}-${index}`}>
                <span>/</span>
                {index === crumbs.length - 1 ? <strong>{crumb}</strong> : <span>{crumb}</span>}
              </React.Fragment>
            ))}
          </div>
          <div className="account-area">
            <a className="topbar-link" href="#/pages">
              全部页面
            </a>
            <span className="account-divider" />
            <span>数据源：911 演练库 · 只读视图</span>
            <span className="account-divider" />
            <span className="avatar" aria-hidden="true">旭</span>
          </div>
        </div>
        <div className="app-content">
          {children}
          <TableAutoPager />
          <PageEmptyHint />
        </div>
      </main>
    </div>
  );
}

export default AppShell;
