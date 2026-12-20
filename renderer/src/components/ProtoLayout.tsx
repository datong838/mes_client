import React from 'react';
import { stripDomainCode } from '../lib/businessTerms.js';

/**
 * 跨页页签名称统一表（2026-12-20 用户发现：同一页面在不同页的页签里叫不同名字，
 * 如 /stock/receipts 一会儿「材料入库」一会儿「材料入库台账」——48 个目标页存在此问题）。
 * 规则：以路由注册名 / 页面实际标题为准；未收录的 path 保持页面原写 label。
 * 同时统一剥掉「（本步骤）」后缀——选中态已由 aria-current 表达，无需文字重复提示。
 */
const CANONICAL_TAB_NAMES: Record<string, string> = {
  '/stock/receipts': '材料入库台账',
  '/stock/material-flow': '物料收发统计',
  '/stock/flow-balance': '物料收发平衡',
  '/stock/report-columns': '报表字段清单',
  '/more/shop-material-pick': '现场领料与材料出库',
  '/more/shop-material-use': '现场用料',
  '/more/shift-task-progress': '班组产出与工时',
  '/more/mold-records': '模具处置台账',
  '/production/output-history': '生产日报生成记录',
  '/production/actual-observation': '现场观察与班次交接',
  '/production/shortage-review': '生产备料缺口',
  '/production/task-preparation': '备产（待开工订单）',
  '/order/batch-planning': '订单分批排产',
  '/order/delivery-risk': '交付风险池',
  '/order/link-audit': '订单链路走查',
  '/page/sales-risk-overview': '订单履约风险指标',
  '/page/sales-task-route': '从客户需求到销售订单',
  '/page/schedule-review': '查看排程候选方案',
  '/page/settlement-source': '多来源结算资料核对',
  '/page/spec-entry': '物料尺寸规格录入',
  '/page/spot-balance': '在制结存与现货估值',
  '/page/warehouse-task-route': '仓储任务路由',
  '/page/admin-task-route': '账号、资料与终端管理任务路由',
  '/page/complaint-measures': '客户问题与改进措施',
  '/page/configuration-governance': '校验审批与能力治理',
  '/page/customer-service': '企业服务概览',
  '/page/employee-qualification': '员工任职与岗位资格',
  '/page/mold-retirement': '模具退役与再评估',
  '/page/people-qualifications': '人员任职与资格',
  '/page/planning-readiness': '生产准备看板',
  '/page/production-task-route': '生产任务与现场报工',
  '/page/resource-load': '设备日程与负荷',
  '/page/review-factory-walkthrough': '工厂走查',
  '/page/review-production-index': '生产执行记录审核',
  '/trace/order': '订单主线穿透',
  '/master/version-comparison': '产品版本对照',
  '/purchase/supplier-comparison': '同物料多供应商比价',
  '/system/role-browse': '用户与权限浏览',
  '/engineering/customer-products': '客户产品工程档案',
  '/finance/customer-credit': '客户结算与授信',
  '/finance/hedge-closing': '锁价平仓',
  '/finance/invoicing': '税票登记与期间审核',
  '/finance/payroll-settlement': '工资结算',
};

/** 规范化页签显示名：剥「（本步骤）」+ 统一标准名（未收录的剥后缀保原名） */
export function normalizeTabLabel(label: string, path: string): string {
  const base = label.replace(/（本步骤）\s*$/, '');
  return CANONICAL_TAB_NAMES[path] ?? base;
}

/**
 * 仓储账表族页签统一链序（2026-12-20 用户发现：同组按钮在不同页顺序各排各的）。
 * 业务序跟库存链一致：收（入库台账）→ 存（收发统计/收发平衡）→ 领（领料/用料）→ 盘（盘点差异）。
 * 只对仓储账表族的 path 生效：组内按此序排，组外 tab 原样附后；纯仓储外的页面不受影响。
 */
const WAREHOUSE_LEDGER_ORDER: Record<string, number> = {
  '/stock/receipts': 10,
  '/stock/material-flow': 20,
  '/stock/flow-balance': 21,
  '/more/shop-material-pick': 30,
  '/more/shop-material-use': 31,
  '/more/stocktake-variance': 40,
};

/** 仓储账表族页签排序：组内含 ≥2 个账表族 path 才重排（防止误伤只带 1 个互链的页面） */
function sortTabsForLedgerGroup(tabs: ProtoTab[]): ProtoTab[] {
  const inGroup = tabs.filter(t => WAREHOUSE_LEDGER_ORDER[t.path] !== undefined);
  if (inGroup.length < 2) return tabs;
  return [...tabs].sort((a, b) => {
    const oa = WAREHOUSE_LEDGER_ORDER[a.path];
    const ob = WAREHOUSE_LEDGER_ORDER[b.path];
    if (oa !== undefined && ob !== undefined) return oa - ob;
    if (oa !== undefined) return -1;
    if (ob !== undefined) return 1;
    return 0;
  });
}

/**
 * ProtoPage / ProtoSection —— 视觉稿版式适配组件（2026-12-04）
 *
 * 背景：`styles/prototype.css` 与视觉稿 `交互原型/src/styles.css` 是逐字节相同的同一份文件，
 * 但此前页面自己搭 `<section><h2>` + 表格，靠 pages.css 兜底，结构上跟视觉稿不是一回事：
 * 没有「本域 5 步流程条」「步骤页签条」「卡片标题条 + 右侧下一步」，卡片层级也因 PageShell
 * 多包一层而失效。这个组件把那套版式抽出来，页面只需要给数据，不再各写一套骨架。
 *
 * 版式来源（视觉稿 pages/shipping 等页）：
 *   .workspace-sections  步骤页签条（本步骤页面 / 全局主导 / 本条业务链）
 *   .journey-strip       本域 5 步流程条（label + steps，含当前/已完成态）
 *   .page-heading        标题区：eyebrow（业务编号）+ h1 + 右侧说明
 *   .status-line         状态行（.dot / .dot.amber）
 *   .surface             卡片容器
 *   .section-heading     卡片标题条（左标题 + 右说明/动作）
 *   .table-scroll        卡片内全宽表格
 *   .notice              提示条
 *
 * 用法：
 *   <ProtoPage eyebrow="WH-04 / 发货台账" title="发货台账" hint="…"
 *              tabs={[{label:'本步骤页面',path:'/delivery/shipping',current:true}]}
 *              steps={[{title:'发货通知'},{title:'拣配',state:'current'},…]}>
 *     <ProtoSection title="发货单" meta="7,359 单"><table>…</table></ProtoSection>
 *   </ProtoPage>
 */

export type ProtoStepState = 'done' | 'current' | 'todo';

export interface ProtoStep {
  title: string;
  owner?: string;
  state?: ProtoStepState;
}

export interface ProtoTab {
  label: string;
  path: string;
  current?: boolean;
}

export interface ProtoPageProps {
  /** 业务编号 / 域，如 "WH-04 / 发货通知拣配与实际出库" */
  eyebrow?: string;
  title: string;
  /** 标题右侧一句话说明 */
  hint?: React.ReactNode;
  tabs?: ProtoTab[];
  /** 本域 5 步流程条；不给则不渲染 */
  steps?: ProtoStep[];
  /** 流程条左侧标签 */
  stepLabel?: { title: string; note?: string };
  /** 状态行（一般放 <ProtoStatus items={[…]} />） */
  status?: React.ReactNode;
  /** 提示条 */
  notice?: React.ReactNode;
  /**
   * 紧凑变体（2026-12-20 方案 §5B：整页紧凑化，对标排程页信息密度）。
   * 2026-12-20 用户拍板全局整改后：**默认开启**（全站 152 页共用 ProtoPage，
   * 松弛根因就是共享层固定高度，逐页 opt-in 会漏页）；个别确实要宽松的页传 dense={false}。
   * pages.css 里按 .proto-page.dense scoped 压低流程条/页头/区块标题/表格行/间距。
   */
  dense?: boolean;
  /**
   * 步骤条以「极小单行指示」呈现（2026-12-20）：各域"××链"步骤条只是指示当前位置，
   * 不该占 94px 整行卡片（顶部已有主链路框承载前后关系）。默认开启；
   * 需要完整步骤卡片的页传 stepsAsHint={false}。
   */
  stepsAsHint?: boolean;
  children: React.ReactNode;
}

export function ProtoPage(props: ProtoPageProps): React.ReactElement {
  const { eyebrow, title, hint, tabs: rawTabs, steps, stepLabel, status, notice, dense = true, stepsAsHint = true, children } = props;
  const tabs = rawTabs ? sortTabsForLedgerGroup(rawTabs) : rawTabs;
  return (
    <div className={`proto-page${dense ? ' dense' : ''}`}>
      {tabs && tabs.length > 0 && (
        <nav className="workspace-sections" aria-label="步骤页面">
          {tabs.map((t) => (
            <a
              key={t.path}
              href={`#${t.path}`}
              aria-current={t.current ? 'page' : undefined}
            >
              {normalizeTabLabel(t.label, t.path)}
            </a>
          ))}
        </nav>
      )}

      {steps && steps.length > 0 && (stepsAsHint ? (
        <nav className="journey-hint" aria-label={stepLabel?.title ?? '本条业务链'}>
          <strong>{stepLabel?.title ?? '本条业务链'}</strong>
          {steps.map((s, i) => (
            <React.Fragment key={`${i}-${s.title}`}>
              {i > 0 && <span className="journey-hint-sep" aria-hidden="true">›</span>}
              <span className={`journey-hint-step${s.state === 'current' ? ' is-current' : ''}${
                s.state === 'done' ? ' is-done' : ''
              }`}>
                {s.title}
              </span>
            </React.Fragment>
          ))}
        </nav>
      ) : (
        <div className="journey-strip">
          <div className="journey-label">
            <strong>{stepLabel?.title ?? '本条业务链'}</strong>
            {stepLabel?.note && <small>{stepLabel.note}</small>}
          </div>
          <div className="journey-steps">
            {steps.map((s, i) => (
              <div
                key={`${i}-${s.title}`}
                className={`journey-step${s.state === 'current' ? ' current' : ''}${
                  s.state === 'done' ? ' finished' : ''
                }`}
              >
                <div className="step-top">
                  <span className="step-circle">{i + 1}</span>
                  <strong>{s.title}</strong>
                </div>
                {s.owner && <small>{s.owner}</small>}
              </div>
            ))}
          </div>
        </div>
      ))}

      <header className="page-heading">
        <div className="title-row">
          <div>
            {eyebrow && <small className="eyebrow">{stripDomainCode(eyebrow)}</small>}
            <h1>{title}</h1>
          </div>
          {hint && <p className="subtle proto-hint">{hint}</p>}
        </div>
      </header>

      {status}
      {notice}
      {children}
    </div>
  );
}

export interface ProtoStatusItem {
  label: string;
  value: React.ReactNode;
  /**
   * 圆点色（H05 2026-12-19 状态色收敛：全站禁绿，green 语义保留但渲染蓝点）：
   * plain = 跟随文字色（默认）；blue = --blue；green（历史调用）/blue = 蓝点 #27489c；amber = #f39a15。
   * 成功/完成/低风险语义靠 label/value 文字承载，不再靠绿色区分。
   */
  tone?: 'plain' | 'blue' | 'green' | 'amber';
}

/** 状态行：视觉稿 .status-line（7px 圆点 + 标签 + 数值，横排）；green 收敛为蓝点（H05 §2.1） */
export function ProtoStatus({ items }: { items: ProtoStatusItem[] }): React.ReactElement {
  return (
    <div className="status-line">
      {items.map((s) => {
        const dotTone = s.tone === 'green' ? 'blue' : s.tone;
        return (
          <span key={s.label}>
            <i className={dotTone && dotTone !== 'plain' ? `dot ${dotTone}` : 'dot'} />
            {s.label} {s.value}
          </span>
        );
      })}
    </div>
  );
}

export interface ProtoSectionProps {
  title: string;
  /** 标题条右侧：计数 / 说明 / 动作 */
  meta?: React.ReactNode;
  /** 标题条下方的说明段 */
  lead?: React.ReactNode;
  /** 右侧「下一步」窄栏（视觉稿 ship-review 的 aside） */
  aside?: React.ReactNode;
  /** 内容是否贴边（表格类默认贴边，文字类传 padded） */
  bleed?: boolean;
  /** 附加类名（如左列表/右明细分栏时给卡片打标记，不传则无影响） */
  className?: string;
  children: React.ReactNode;
}

/**
 * 卡片：.surface + .section-heading + 内容。
 * 表格类内容默认贴边（视觉稿表格就是撑满卡片），文字类用 bleed={false} 给 18px 内边距。
 */
export function ProtoSection(props: ProtoSectionProps): React.ReactElement {
  const { title, meta, lead, aside, bleed = true, className, children } = props;
  return (
    <section className={`surface proto-section${className ? ` ${className}` : ''}`} data-bleed={bleed ? 'true' : 'false'}>
      <div className="section-heading">
        <h2>{title}</h2>
        {meta && <span>{meta}</span>}
      </div>
      {lead && <p className="proto-lead">{lead}</p>}
      {aside ? (
        <div className="proto-split">
          <div className="proto-main">{children}</div>
          <aside className="proto-aside">{aside}</aside>
        </div>
      ) : (
        children
      )}
    </section>
  );
}

export default ProtoPage;
