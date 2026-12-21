/**
 * H01 · 页型元数据（方案《三未扫页面族共性-导航壳页型豁免与隐性越界-域级方案-20261219》§2.1）
 *
 * 背景：导航壳（AppShell → BusinessChainNavigation）此前对所有页面一视同仁注入 4 层导航 + 15 段主链，
 * 移动端作业页（390）、评审目录页、设计演示页被挂满业务链——语义与空间双重错配（E20/E23）。
 * 本模块给全站引入「页型」概念（展示层分类，不改业务归属/不改 businessChainMap/不改数据）：
 *   business 业务办理（默认，全链保持）/ mobile 移动作业（链收敛单行）/ review 评审目录（不挂链）
 *   / design 设计演示（不挂链）。
 * 识别方式按方案 §6 待确认口径之一：路由前缀自动识别（无需显式清单维护）。
 */

export type PageKind = 'business' | 'mobile' | 'review' | 'design' | 'tool' | 'workbench';

/** 路由 → 页型（前缀识别；未匹配一律 business，不误伤既有业务页） */
export function resolvePageKind(path: string): PageKind {
  const p = path.split('?')[0];
  // B116 P5①：个人工作类页（挂 workbench 域的横切页）不挂业务链——「我的工作」延伸与 P7 同构
  if (/^\/page\/(messages|collaboration|approval-center|mobile-approvals|task-search|multi-window-draft|role-todo-browse|delegation-review|mobile-notice-todo|scan-fallback|mobile-approval-view|factory-selector-review|session-preview|collaboration-conversation-workspace)$/.test(p)) return 'workbench';
  // 移动端作业页：page/m/* 与 mobile-*、warehouse-mobile-*
  if (/^\/page\/m\//.test(p) || /(^|\/)mobile-/.test(p) || /(^|\/)[\w-]*-mobile-/.test(p)) return 'mobile';
  // 评审目录页：review-*、*-review-walkthrough（跨域评审浏览）
  if (/\/review-/.test(p) || /-review-walkthrough$/.test(p) || /\/sales-review-overview$/.test(p)) return 'review';
  // 设计演示页：design-*、*-selector-review、visual 稿 preview 演示页
  // （B101 修正：order-change / report / transport / planning-legacy / session 是业务预览页，
  //   从 -preview 演示规则排除，不误伤业务路由挂链）
  if (
    (/\/design-/.test(p) && !/\/(?:engineering\/design-versions|page\/design-versions)$/.test(p)) || /-selector-review$/.test(p)
    || (/(-preview)$/.test(p) && !/\/(?:order\/change-preview|page\/order-change-preview|page\/report-preview|page\/transport-preview|page\/planning-legacy-preview|page\/session-preview|page\/fund-plan-preview|page\/receivable-preview|page\/expense-preview)$/.test(p))
  ) return 'design';
  // F110 修正：排模号版本（/engineering/design-versions、/page/design-versions）是真实工程业务页，
  // 不是 design 演示页；从 /\/design-/ 词根盲区排除，使其挂工程链 ENG-01。
  // 查询工具页（/trace/*）：输入单号查链条，不挂业务链定位（X17）
  if (/^\/trace\//.test(p)) return 'tool';
  return 'business';
}

/** §2.4 页型标准边界话（共享层一句，各页不再重复长免责句；business 无需） */
export const PAGE_KIND_LABEL: Record<PageKind, string> = {
  business: '',
  mobile: '本页可查看与暂存草稿，正式办理在工作区完成',
  review: '本目录用于界面预览，跳转后请在目标页选择单据',
  design: '界面演示，不代表真实办理',
  tool: '',
};

/** §2.1 页型 → 链导航形态：business 全链 / mobile 收敛单行 / review 与 design 不渲染业务链 */
export type ChainNavMode = 'full' | 'compact' | 'none';

export function chainNavModeFor(kind: PageKind): ChainNavMode {
  switch (kind) {
    case 'mobile':
      return 'compact';
    case 'review':
    case 'design':
    case 'tool':
    case 'workbench':
      return 'none';
    default:
      return 'full';
  }
}
