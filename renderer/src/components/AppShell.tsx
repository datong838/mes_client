import React from 'react';
import { TableAutoPager } from './TableAutoPager.js';
import { PageEmptyHint } from './PageEmptyHint.js';
import { readLogin, type LoginState } from '../lib/loginSession.js';
import { BusinessChainNavigation } from './chainNav/ChainNavigationPanel.js';
import MesAssistantChat from './visualShared/mesAssistantChat/MesAssistantChat.js';
import JourneyReviewMount from './visualShared/JourneyReviewMount.js';
import JourneyDownstream from './visualShared/JourneyDownstream.js';
import { journeyStuck } from './visualShared/journeyStuck.js';
import { journeyDownstream } from './visualShared/journeyDownstreamMap.js';
import { VISUAL_ROUTES } from '../lib/visualRouteIndex.js';

/**
 * 业务 hash 路径 → 视觉稿域 id（bcn 的链路定位按视觉稿域口径渲染）。
 * workbench 及未知路径归「我的工作」——视觉稿同款兜底（App.jsx 779 行口径）。
 */
const VISUAL_DOMAIN: Array<[prefix: string, domain: string]> = [
  ['/page/demand-conversion', 'customer-demand'],
  ['/page/quotation', 'customer-demand'],
  ['/page/sales-orders', 'customer-demand'],
  ['/page/order-lifecycle', 'customer-demand'],
  ['/page/customer-engineering', 'customer-demand'],
  ['/page/sales-handoff', 'customer-demand'],
  ['/page/period-close', 'finance'],
  ['/page/sales-settlement', 'finance'],
  ['/page/invoicing', 'finance'],
  ['/page/payments', 'finance'],
  ['/page/finance', 'finance'],
  ['/page/costing', 'finance'],
  ['/page/expenses', 'finance'],
  ['/page/product-specification', 'product-specification'],
  ['/page/engineering-bundle', 'product-specification'],
  ['/page/engineering-parameters', 'product-specification'],
  ['/page/engineering-change', 'product-specification'],
  ['/page/production-sources', 'planning'],
  ['/page/production-plan-intake', 'planning'],
  ['/page/planning', 'planning'],
  ['/page/dispatch-commitments', 'planning'],
  ['/page/production-remainder', 'planning'],
  ['/page/procurement', 'procurement'],
  ['/page/purchase-order', 'procurement'],
  ['/page/subcontracting', 'procurement'],
  ['/page/material-conversion', 'procurement'],
  ['/page/warehouse', 'warehouse'],
  ['/page/inventory', 'warehouse'],
  ['/page/stocktake', 'warehouse'],
  ['/page/shipping', 'warehouse'],
  ['/page/transport-delivery', 'warehouse'],
  ['/page/production', 'production'],
  ['/page/reporting', 'production'],
  ['/page/actual-observation', 'production'],
  ['/page/inspection-standards', 'quality'],
  ['/page/inspection', 'quality'],
  ['/page/quality', 'quality'],
  ['/page/quality-scope', 'quality'],
  ['/page/quality-case', 'quality'],
  ['/page/equipment', 'equipment'],
  ['/page/equipment-maintenance', 'equipment'],
  ['/page/equipment-qualification', 'equipment'],
  ['/page/energy-metering', 'equipment'],
  ['/page/energy-allocation', 'equipment'],
  ['/page/tooling', 'tooling'],
  ['/page/tooling-custody', 'tooling'],
  ['/page/tooling-lifecycle', 'tooling'],
  ['/page/people', 'people'],
  ['/page/payroll-calculation', 'people'],
  ['/page/payroll-settlement', 'people'],
  ['/page/document-review', 'document-review'],
  ['/page/knowledge-wiki', 'document-review'],
  ['/page/rule-drafts', 'configuration'],
  ['/page/quality-policy-materials', 'configuration'],
  ['/page/master-imports', 'configuration'],
  // 2026-12-07 补齐：视觉稿 parentRoute 把库位主数据归「配置与终端」域。
  ['/page/location-master', 'configuration'],
  // 同理：销售任务路线归「客户与需求」。
  ['/page/sales-task-route', 'customer-demand'],
  ['/page/terminal-governance', 'configuration'],
  ['/page/configuration-governance', 'configuration'],
  ['/page/management-overview', 'reports'],
  ['/page/improvement-cases', 'reports'],
  ['/page/price-risk-plan', 'reports'],
  ['/page/controlled-output', 'document-review'],
  // ── 九十八节：全量路由 → 视觉稿域映射（视觉稿 parentRoute 口径：命中表取域，否则取 route 自身）──
  ['/page/admin-task-route', 'configuration'],
  ['/page/complaint-journey', 'quality'],
  ['/page/correction-journey', 'production'],
  ['/page/cost-comparison', 'finance'],
  ['/page/customer-demand', 'customer-demand'],
  ['/page/cutting-preview', 'product-specification'],
  ['/page/device-sync', 'equipment'],
  ['/page/document-journey', 'document-review'],
  ['/page/document-task-route', 'document-review'],
  ['/page/energy-allocation-preview', 'equipment'],
  ['/page/energy-journey', 'equipment'],
  ['/page/engineering-change-preview', 'product-specification'],
  ['/page/engineering-journey', 'product-specification'],
  ['/page/engineering-task-route', 'product-specification'],
  ['/page/equipment-task-route', 'equipment'],
  ['/page/expense-preview', 'finance'],
  ['/page/finance-task-route', 'finance'],
  ['/page/fund-plan-preview', 'reports'],
  ['/page/improvement-journey', 'reports'],
  ['/page/maintenance-journey', 'equipment'],
  ['/page/management-task-route', 'reports'],
  ['/page/operations-board', 'reports'],
  ['/page/order-change-preview', 'customer-demand'],
  ['/page/order-journey', 'customer-demand'],
  ['/page/order-outcome', 'customer-demand'],
  ['/page/order-preparation', 'customer-demand'],
  ['/page/payslip-preview', 'people'],
  ['/page/people-journey', 'people'],
  ['/page/people-task-route', 'people'],
  ['/page/planning-comparison', 'planning'],
  ['/page/planning-journey', 'planning'],
  ['/page/planning-legacy-preview', 'planning'],
  ['/page/production-journey', 'production'],
  ['/page/production-task-route', 'production'],
  ['/page/purchase-journey', 'procurement'],
  ['/page/purchase-task-route', 'procurement'],
  ['/page/quality-disposition-preview', 'quality'],
  ['/page/quality-journey', 'quality'],
  ['/page/quality-task-route', 'quality'],
  ['/page/receivable-preview', 'finance'],
  ['/page/recovery-execution', 'production'],
  ['/page/recovery-scheduling', 'planning'],
  ['/page/report-correction-preview', 'production'],
  ['/page/report-preview', 'document-review'],
  ['/page/rule-comparison', 'configuration'],
  ['/page/sales-risk-overview', 'customer-demand'],
  // 2026-12-07 补齐：视觉稿 parentRoute 把客户信用审核归「客户与需求」域（App.jsx 711 行 includes 分支）。
  ['/page/customer-credit-review', 'customer-demand'],
  ['/page/settlement-journey', 'finance'],
  ['/page/shop-floor', 'production'],
  ['/page/subcontract-journey', 'procurement'],
  ['/page/supplier-comparison', 'procurement'],
  ['/page/tooling-journey', 'tooling'],
  ['/page/tooling-task-route', 'tooling'],
  ['/page/transport-preview', 'warehouse'],
  ['/page/warehouse-journey', 'warehouse'],
  ['/page/warehouse-task-route', 'warehouse'],
  ['/planning', 'planning'],
  ['/production', 'production'],
  ['/equipment/tooling', 'tooling'],
  ['/equipment', 'equipment'],
  ['/stock', 'warehouse'],
  ['/quality', 'quality'],
  ['/purchase', 'procurement'],
  ['/finance', 'finance'],
  ['/hr', 'people'],
  ['/documents', 'document-review'],
  ['/system', 'account-access'],
  ['/x/aux-material', 'warehouse'],
];

function visualDomainOf(path: string): string {
  if (path === '/' || path === '/workbench') return 'workbench';
  const hit = VISUAL_DOMAIN.find(([prefix]) => path === prefix || path.startsWith(`${prefix}/`));
  // 视觉稿口径（App.jsx 711 行）：未命中映射表时 parentRoute = route 自身，
  // 而非 workbench——bcn 据此找所在链，找不到再自身兜底。
  return hit ? hit[1] : pageRouteOf(path);
}

/**
 * 业务 hash 路径 → 视觉稿页面 route（BusinessChainNavigation 的 route prop 用页面级 route，
 * parentRoute 用域 id——视觉稿 App.jsx 711/779 双参口径）。
 * /page/<name> → <name>；/quality/<x> 等域内多页 → 取段名（flowData 未收录时 bcn 自动降级 standalone）。
 */
function pageRouteOf(path: string): string {
  if (path === '/' || path === '/workbench') return 'workbench';
  const seg = path.split('/').filter(Boolean);
  return seg[seg.length - 1] || 'workbench';
}

// 视觉稿 App.jsx 717 行 currentNav 的「页面名」表（route → name）。
// 这些路由不在侧栏导航里，但视觉稿面包屑会显式带上页名（「我的工作 / 任务全程」）。
// 未列出的散页视觉稿只显示「我的工作」一级——不要用路由 title 兜底，否则会多出一段。
const PAGE_NAV_NAME: Record<string, string> = {
  'approval-center': '待我审阅',
  'mobile-approvals': '待我审阅',
  'mobile-inspection': '检验任务',
  'mobile-receiving': '到货收货',
  'mobile-tasks': '交接任务',
  'task-search': '查找工作区',
  'task-route': '任务全程',
};

export interface NavItem {
  path: string;
  label: string;
  group: string;
  /** 收起态（68px）显示的两字短名；不填则取 label 前两个字 */
  short?: string;
}

/** 侧栏导航：按视觉稿 App.jsx navigation 数组重排（2026-12-06 用户验收纠偏，七十四节）。
 *  口径与视觉稿完全一致：5 分组（我的/业务办理/资源与支撑/治理/汇总与商业），
 *  47 项业务域导航，短名（收起态两字）取视觉稿 short 字段。
 *  映射原则：视觉稿 id → 业务路由表现有页面；4 个无路由项按视觉稿口径挂最近页面。 */
export const NAV_ITEMS: readonly NavItem[] = [
  // ── 我的 ──
  { path: '/', short: '首页', label: '我的工作', group: '我的' },
  { path: '/page/messages', short: '消息', label: '任务消息', group: '我的' },
  { path: '/page/collaboration', short: '协同', label: '跨岗协同', group: '我的' },

  // ── 业务办理 ──
  { path: '/page/customer-demand', short: '需求', label: '客户与需求', group: '业务办理' },
  { path: '/page/product-specification', short: '工程', label: '产品与工程', group: '业务办理' },
  { path: '/page/planning', short: '计划', label: '计划与排程', group: '业务办理' },
  { path: '/page/procurement', short: '采购', label: '采购与供应', group: '业务办理' },
  { path: '/page/warehouse', short: '物料', label: '物料与仓储', group: '业务办理' },
  { path: '/page/production', short: '生产', label: '生产执行', group: '业务办理' },
  { path: '/page/inspection-standards', short: '质量', label: '质量与处置', group: '业务办理' },
  { path: '/page/period-close', short: '资金', label: '资金与核销', group: '业务办理' },
  { path: '/page/work-order-summary', short: '作业令', label: '作业令汇总', group: '业务办理' },
  { path: '/page/order-calendar', short: '日历', label: '订单日历', group: '业务办理' },
  { path: '/page/order-transfer', short: '调拨', label: '调拨订单', group: '业务办理' },
  { path: '/stock/flow-balance', short: '库存账', label: '库存账表', group: '业务办理' },
  { path: '/page/unstarted-demand', short: '未产', label: '未产订单余量', group: '业务办理' },
  { path: '/stock/theoretical', short: '理论库存', label: '理论订单库存', group: '业务办理' },
  { path: '/page/material-consumption', short: '材料差异', label: '材料差异明细', group: '业务办理' },
  { path: '/page/spot-balance', short: '现货', label: '现货平衡', group: '业务办理' },
  { path: '/page/quick-stats', short: '流转', label: '产品流转平衡', group: '业务办理' },
  { path: '/stock/material-consumption', short: '材质', label: '材质统计', group: '业务办理' },
  { path: '/production/yield-exception', short: '成品率', label: '异常成品率', group: '业务办理' },
  { path: '/finance/sales-fee-settlement', short: '业务费', label: '业务费用结算', group: '业务办理' },
  { path: '/page/payable-import', short: '应付导入', label: '导入应付明细', group: '业务办理' },
  { path: '/finance/aluminium-price', short: '铝价', label: '铝锭价格', group: '业务办理' },
  { path: '/page/futures-book', short: '期货', label: '期货交易台账', group: '业务办理' },
  { path: '/finance/hedge-closing', short: '收盘', label: '套保当日收盘', group: '业务办理' },
  { path: '/page/invoice-match', short: '对账', label: '客户对账单核对', group: '业务办理' },
  { path: '/x/aux-material', short: '辅料', label: '辅料领用与入库', group: '业务办理' },

  // ── 资源与支撑 ──
  { path: '/page/tooling', short: '模具', label: '模具与工装', group: '资源与支撑' },
  { path: '/page/equipment', short: '设备', label: '设备与资源', group: '资源与支撑' },
  { path: '/page/people', short: '人事', label: '人事与资格', group: '资源与支撑' },
  { path: '/page/document-review', short: '文件', label: '文件与知识', group: '资源与支撑' },
  { path: '/page/job-system', short: '职务', label: '职务体系', group: '资源与支撑' },
  { path: '/hr/labor-quota', short: '定额', label: '员工定额', group: '资源与支撑' },

  // ── 治理 ──
  // 2026-12-07：指向视觉稿版「账号与权限」页（#account-access）；旧版 /system/role-browse 保留可直达，
  // 但仍被 jobSystem / taskFilterRecovery 等页面引用，不删路由。
  { path: '/page/account-access', short: '权限', label: '账号与权限', group: '治理' },
  { path: '/page/master-imports', short: '配置', label: '配置与终端', group: '治理' },
  { path: '/stock/location-master', short: '库位', label: '库位主数据', group: '治理' },
  { path: '/page/opening-balance', short: '期初', label: '期初建账', group: '治理' },
  { path: '/page/operation-log', short: '日志', label: '操作日志', group: '治理' },
  { path: '/production/correction-recovery', short: '恢复', label: '审计恢复与安全诊断', group: '治理' },

  // ── 汇总与商业 ──
  { path: '/page/material-consumption', short: '消耗', label: '物料消耗统计', group: '汇总与商业' },
  { path: '/page/cost-monthly', short: '月成本', label: '成本月度汇总', group: '汇总与商业' },
  { path: '/page/quick-stats', short: '小助手', label: '统计小助手', group: '汇总与商业' },
  // 2026-12-07：视觉稿侧栏该项是 #reports（经营指标与风险），本侧原指向 controlled-output（视觉稿里那是
  // 文档域的输出页，同文案不同目标）。改为 reports，controlled-output 路由保留可直达。
  { path: '/page/reports', short: '报表', label: '报表与经营', group: '汇总与商业' },
  { path: '/page/customer-service', short: '服务', label: '企业服务与模型额度', group: '汇总与商业' },
];


const GROUP_ORDER = ['我的', '业务办理', '资源与支撑', '治理', '汇总与商业'];

/** 极简图标集（线性 16px，描边 currentColor），避免引第三方图标包。键按视觉稿 5 分组。 */
const ICONS: Record<string, React.ReactNode> = {
  我的: <path d="M8 7a3 3 0 100-6 3 3 0 000 6zM2.5 14a5.5 5.5 0 0111 0" />,
  业务办理: <path d="M2 3h2l1.5 8h8L15 5H5M6.5 14a1 1 0 100-2 1 1 0 000 2zm6 0a1 1 0 100-2 1 1 0 000 2z" />,
  资源与支撑: <path d="M8 5.5A2.5 2.5 0 108 10.5 2.5 2.5 0 008 5.5zM8 1v2M8 13v2M1 8h2M13 8h2M3 3l1.5 1.5M11.5 11.5L13 13M13 3l-1.5 1.5M4.5 11.5L3 13" />,
  治理: <path d="M8 2l5 2v4c0 3-2 5-5 6-3-1-5-3-5-6V4l5-2zM6 8l1.5 1.5L11 7" />,
  汇总与商业: <path d="M3 13V9M6.5 13V5M10 13V7M13 13V3" />,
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
  const [login, setLogin] = React.useState<LoginState>(() => readLogin());
  React.useEffect(() => {
    const sync = () => setLogin(readLogin());
    window.addEventListener('storage', sync);
    window.addEventListener('hashchange', sync);
    window.addEventListener('mes-login-changed', sync); // 岗位切换（RoleHome）同页联动
    return () => {
      window.removeEventListener('storage', sync);
      window.removeEventListener('hashchange', sync);
      window.removeEventListener('mes-login-changed', sync);
    };
  }, []);
  const active = NAV_ITEMS.find((n) => n.path === path);
  const groups = GROUP_ORDER.map((g) => [g, NAV_ITEMS.filter((n) => n.group === g)] as const).filter(
    ([, items]) => items.length > 0,
  );
  const short = (item: NavItem) => item.short ?? (item.label.length <= 2 ? item.label : item.label.slice(0, 2));

  // 视觉稿口径（App.jsx 508 行）：登录页只留侧栏，不渲染顶栏与业务链导航。
  const isLoginPage = path === '/page/session-preview';
  // 样式作用域标记（2026-12-07）：app.css 里 20 条 [class$='-xxx'] 属性选择器是旧业务系统的
  // 「偷懒式通用样式」，会误伤视觉稿的类名体系（前缀-语义，如 bcn-special-card / pln-page）。
  // 实测：业务链导航两个卡片被强加 padding/margin/border，每页多占 69px。
  // 这里按路由打标，app.css 侧用 :where(html[data-page-kind='legacy']) 前缀把规则限定回旧页；
  // 用 :where() 是为了保持原 specificity(0,1,0) 不变，旧页内部层叠关系不受影响。
  // 用 useLayoutEffect 在首次 paint 前写入，避免视觉稿页闪一帧旧样式。
  React.useLayoutEffect(() => {
    document.documentElement.dataset.pageKind = VISUAL_ROUTES.has(pageRouteOf(path)) ? 'visual' : 'legacy';
  }, [path]);
  // 视觉稿口径（App.jsx 顶栏）：面包屑 = 本页所属「导航域」的显示名（如「计划与排程」「质量与处置」），
  // 不是页名也不是分组名。域名从侧栏 NAV_ITEMS 反查（域首页条目优先）。
  const domainLabel = (() => {
    const dom = visualDomainOf(path);
    const home = NAV_ITEMS.find((n) => n.path === `/page/${dom}`);
    if (home) return home.label;
    const any = NAV_ITEMS.find((n) => visualDomainOf(n.path) === dom);
    return any ? any.label : null;
  })();
  // 面包屑严格照视觉稿 App.jsx 顶栏口径（778 行）：
  //   ① 域名解析成功 → 只显示「我的工作 / 域名」；
  //   ② 解析不到域但页面本身是侧栏项（散页有导航项）→「我的工作 / 页名」；
  //   ③ 都不成立（视觉稿 activeDomainId 回退 workbench、currentNav 也是 workbench）→ 只留「我的工作」。
  // 注意：视觉稿**没有**「全部页面」这一级。之前本侧自创的 notInNav → ['全部页面', tail]
  // 会让散页（如 quote-review-demo）多出两段面包屑，双站全文 diff 能直接抓到（2026-12-07 修）。
  const crumbsValue = domainLabel
    ? [domainLabel]
    : PAGE_NAV_NAME[pageRouteOf(path)]
      ? [PAGE_NAV_NAME[pageRouteOf(path)]]
      : active
        ? [title ?? active.label]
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
        {!isLoginPage && (
          <div className="topbar">
          <div className="breadcrumbs">
            <a href="#/workbench">我的工作</a>
            {crumbsValue.map((crumb, index) => (
              <React.Fragment key={`${crumb}-${index}`}>
                <span>/</span>
                {index === crumbsValue.length - 1 ? <strong>{crumb}</strong> : <span>{crumb}</span>}
              </React.Fragment>
            ))}
            </div>
          <div className="account-area">
            {/* 视觉稿三要素（2026-12-06 七十四节对齐）：查找 / 工厂范围 / 人员卡片 */}
            <a className="topbar-search" href="#/page/task-search" aria-label="查找工作区与任务" title="查找工作区与任务">
              <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
                <circle cx="7" cy="7" r="4.5" />
                <path d="M10.5 10.5L14 14" />
              </svg>
              <span>查找</span>
            </a>
            <span className="site-label" title="当前工作范围：一厂">
              一厂
              <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
                <path d="M4 6l4 4 4-4" />
              </svg>
            </span>
            <span className="account-divider" />
            <button
              type="button"
              className="account-button"
              title="切换人员与工作范围"
              aria-label="切换人员与工作范围"
              onClick={() => { window.location.hash = '#/page/session-preview'; }}
            >
              <span className="avatar" aria-hidden="true">{login.person.slice(0, 1)}</span>
              <span className="account-text">
                <strong>{login.person}</strong>
                <small>{(() => { try { return window.localStorage.getItem('mes-login-v1') ? login.roleName : '我的工作'; } catch { return '我的工作'; } })()}</small>
              </span>
              <svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
                <path d="M4 6l4 4 4-4" />
              </svg>
            </button>
          </div>
        </div>
        )}
        {/* 业务链定位（视觉稿 App.jsx 779 行同款位置：topbar 之后、内容之前，全站级） */}
        {/* 视觉稿口径（App.jsx 711/779）：route=页面 route（hash 尾段），parentRoute=域 id。
            本侧业务路径 → 视觉稿 route：/page/<name> 取 <name>；/quality/x → quality 域页签名另查；
            工程域 4 页签已挂 /page/engineering-bundle|parameters|change，与 flowData route 同名。
            登录页（session-preview）不渲染（视觉稿 779 行 !isLoginPage 口径）。 */}
        {!isLoginPage && (
          <BusinessChainNavigation
            route={pageRouteOf(path)}
            parentRoute={visualDomainOf(path)}
          />
        )}
        <div className="app-content">
          {children}
          {/* 视觉稿 App.jsx 790 行：旅程页 AI 核对 + 下游去向（19 页共用） */}
          {(() => { const r = pageRouteOf(path); return (journeyStuck as Record<string, unknown>)[r] ? <JourneyReviewMount key={r} route={r} /> : null; })()}
          {(() => { const r = pageRouteOf(path); return (journeyDownstream as Record<string, unknown>)[r] ? <JourneyDownstream item={(journeyDownstream as Record<string, unknown>)[r]} /> : null; })()}
          <TableAutoPager />
          <PageEmptyHint />
        </div>
        <MesAssistantChat route={pageRouteOf(path)} />
      </main>
    </div>
  );
}

export default AppShell;
