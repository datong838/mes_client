import React from 'react';

export interface NavItem {
  path: string;
  label: string;
  group: string;
}

/** 侧栏导航：与路由表一一对应，按业务域分组（口径同视觉稿的工作区划分）。 */
export const NAV_ITEMS: readonly NavItem[] = [
  { path: '/planning/calendar', label: '生产日历', group: '计划' },
  { path: '/order/outcome', label: '订单交付结果', group: '计划' },
  { path: '/order/batch-planning', label: '订单分批排产', group: '计划' },

  { path: '/purchase/journeys', label: '采购到货跟进', group: '采购' },
  { path: '/engineering/task-route', label: '工程任务路线', group: '工程' },

  { path: '/quality/quantity-unit-review', label: '数量单位核对', group: '质量' },

  { path: '/equipment/maintenance-journey', label: '设备保养旅程', group: '设备' },
  { path: '/equipment/task-route', label: '设备任务路线', group: '设备' },

  { path: '/finance/task-route', label: '资金收付任务', group: '财务' },
  { path: '/finance/review-walkthrough', label: '资金流水审批', group: '财务' },
  { path: '/finance/payroll-calculation', label: '薪资计算', group: '财务' },
  { path: '/finance/payroll-settlement', label: '工资结算', group: '财务' },
  { path: '/finance/hedge-closing', label: '锁价平仓', group: '财务' },
  { path: '/finance/customer-credit', label: '客户信用', group: '财务' },
  { path: '/finance/bank-account', label: '银行账户', group: '财务' },
  { path: '/finance/settlement-source', label: '结算来源', group: '财务' },
  { path: '/finance/sales-fee-settlement', label: '销售费用结算', group: '财务' },
  { path: '/finance/payroll-variance', label: '工资偏差', group: '财务' },
  { path: '/finance/invoice-match', label: '发票匹配', group: '财务' },


  { path: '/documents/task-route', label: '文档任务派发', group: '文档' },
  { path: '/documents/journey', label: '文档旅程', group: '文档' },

  { path: '/master/imports', label: '主数据导入', group: '主数据' },
  { path: '/master/version-comparison', label: '产品版本对照', group: '主数据' },
  { path: '/system/role-browse', label: '用户与权限浏览', group: '主数据' },
  { path: '/more/mold-life', label: '模具寿命', group: '扩展' },
  { path: '/equipment/availability', label: '设备可用性', group: '设备' },
  { path: '/equipment/tooling', label: '模具台账', group: '设备' },
  { path: '/equipment/tooling-lifecycle', label: '工装寿命', group: '设备' },
  { path: '/equipment/mold-custody', label: '模具收发', group: '设备' },
  { path: '/equipment/mold-trial', label: '试模记录', group: '设备' },
  { path: '/equipment/mold-retirement', label: '报废评估', group: '设备' },

  { path: '/trace/order', label: '订单主线穿透', group: '计划' },
  { path: '/pages', label: '全部页面', group: '扩展' },
  { path: '/stock/inventory', label: '库存总览', group: '库存' },
  { path: '/stock/theoretical', label: '理论库存', group: '库存' },
  { path: '/stock/material-consumption', label: '物料耗用', group: '库存' },
  { path: '/stock/location-master', label: '库位主数据', group: '库存' },
  { path: '/stock/subcontract-materials', label: '委外材料', group: '库存' },
  { path: '/stock/warehouse-journey', label: '成品库存', group: '库存' },
  { path: '/stock/warehouse-task-route', label: '仓储任务', group: '库存' },
  { path: '/x/aux-material', label: '辅料领用', group: '库存' },
  { path: '/more/shift-handoff', label: '班次交接', group: '车间' },
  { path: '/more/shift-task-progress', label: '班次任务进度', group: '车间' },
  { path: '/more/shop-material-use', label: '现场用料', group: '车间' },

  { path: '/more/stocktake-variance', label: '盘点差异', group: '扩展' },
  { path: '/more/order-journey', label: '订单旅程', group: '扩展' },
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
  const groups = GROUP_ORDER.map((g) => [g, NAV_ITEMS.filter((n) => n.group === g)] as const)
    .filter(([, items]) => items.length > 0);

  return (
    <div className={`app-shell${expanded ? ' nav-expanded' : ''}`} data-testid="app-shell">
      <aside className="app-sidebar">
        <div className="app-brand">
          <span className="app-brand__mark">M</span>
          <span className="app-brand__text">
            <strong>旭德 MES</strong>
            <small>制造执行 · 一厂</small>
          </span>
        </div>
        <nav className="app-nav" aria-label="主导航">
          <a
            className={`app-nav__item${path === '/workbench' || path === '/' ? ' is-active' : ''}`}
            href="#/workbench"
            title="我的工作"
          >
            <span className="app-nav__icon" aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
                <path d="M2 6.5L8 2l6 4.5V14H2zM6 14V9h4v5" />
              </svg>
            </span>
            <span className="app-nav__label">我的工作</span>
          </a>
          {groups.map(([group, items]) => (
            <React.Fragment key={group}>
              <div className="app-nav__group">{group}</div>
              {items.map((item) => (
                <a
                  key={item.path}
                  className={`app-nav__item${item.path === path ? ' is-active' : ''}`}
                  href={`#${item.path}`}
                  title={item.label}
                  aria-current={item.path === path ? 'page' : undefined}
                >
                  <GroupIcon group={group} />
                  <span className="app-nav__label">{item.label}</span>
                </a>
              ))}
            </React.Fragment>
          ))}
        </nav>
        <div style={{ flex: 1 }} />
        <button
          type="button"
          className="secondary"
          style={{ width: '100%', fontSize: 11 }}
          onClick={() => setExpanded((v) => !v)}
          aria-label={expanded ? '收起导航' : '展开导航'}
        >
          {expanded ? '« 收起' : '»'}
        </button>
      </aside>
      <div className="app-main">
        <header className="app-topbar">
          <div className="app-crumbs">
            <a href="#/workbench">我的工作</a>
            {active ? (
              <>
                <span>/</span>
                <span>{active.group}</span>
                <span>/</span>
                <strong>{title ?? active.label}</strong>
              </>
            ) : null}
          </div>
          <div className="app-topbar__spacer" />
          <span className="app-topbar__meta">数据源：911 演练库 · 只读视图</span>
        </header>
        <main className="app-content">{children}</main>
      </div>
    </div>
  );
}

export default AppShell;
