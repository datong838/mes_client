import React from 'react';
import { type NodeStepperStep } from '../../../components/visualShared/NodeStepper';
import {DesignTool} from '../../../components/visualShared/DesignReviewTools';
import Pager from '../../../components/visualShared/Pager';
import type {
  FundPlanCompareResponse,
  FundPlanPreviewRealityResponse,
  FundPlanPreviewResponse,
  LegacyBankAccountResponse,
  LegacyFlowResponse,
  PaymentAllocationRealityResponse,
  SalesSettlementSummaryResponse,
} from './paymentsApi';

export type PaymentsTab = 'money' | 'bills' | 'plans';
export type FlowDirectionFilter = 'all' | 'receive' | 'pay';

export const FLOW_PAGE_SIZE = 12; // 2026-12-21 紧凑化：20 条/页 × 644px → 12 条/页
export const COMPARE_PAGE_SIZE = 10;

export const PAYMENT_NODE_STEPS: NodeStepperStep[] = [
  { no: 1, label: '税票与期间审核', hint: 'FIN-02 · N44', state: 'todo', route: '/page/invoicing' },
  { no: 2, label: '登记实际收付与票据', hint: 'FIN-04 · N45', state: 'current', route: '/page/payments' },
  { no: 3, label: '核销资金与债务', hint: 'FIN-03 · N46', state: 'todo', route: '/page/finance' },
];

// P42：3 节点子链路（节点2 route=/page/payments 自指本页假链接、节点1/3 相邻段换名、hint 全为 FIN-0x · N4x 域号）整条不画；
// R35 无 /page/payments 行；导出常量保留供测试。
export const PAYMENT_BOUNDARY = '本页办理真实收付登记、承兑票据与资金计划；不发送银行指令，收付登记、承兑票据、资金计划分见下方三页签。';
export const PAYMENT_ROLES = ['财务出纳', '复核岗', '会计', '资金管理岗'] as const;

export const PAYMENT_GROUPS: Array<{ key: string; name: string; scope: string; count: number }> = [
  { key: 'money', name: '实际收付与更正', scope: '收款登记 · 付款登记 · 原款更正', count: 2 },
  { key: 'bills', name: '承兑票据', scope: '收票 · 背书 · 换开 · 到期核对', count: 8 },
  { key: 'plans', name: '资金计划', scope: '编制 · 审批 · 匹配 · 余量管理', count: 14 },
  { key: 'accounts', name: '账户与现金保管', scope: '银行账户 · 现金保管交接', count: 7 },
];

export const PAYMENT_TOTAL_IDENTITIES = PAYMENT_GROUPS.reduce((sum, g) => sum + g.count, 0);

export const PAYMENT_STEPS: Array<{ no: number; label: string; owner: string; desc: string }> = [
  { no: 1, label: '核原始事实', owner: '出纳 / 资金核验岗', desc: '核真实资金已发生、账户主体、方向币种、稳定外部源与证据；未知银行结果不当成功。' },
  { no: 2, label: '准备登记', owner: '出纳', desc: '受准核验 / 必要复核岗：真实提交仍需当前身份、目的、账户与批准；本地查阅不代签。' },
  { no: 3, label: '核必要批准', owner: '受准核验 / 必要复核岗', desc: '按政策与授权核对本次收付的批准依据；缺批准不登记。' },
  { no: 4, label: '登记实际资金', owner: '获权出纳', desc: '形成收付登记与受准成功行摘要；只记录已发生，不发起银行转账。' },
  { no: 5, label: '核对并交接', owner: '出纳 → 结算会计', desc: '原金额、可核额、稳定行与未完项分看；待对方真实受领，不因提醒完成交接。' },
  { no: 6, label: '必要时纠正', owner: '获权纠正岗', desc: '分清元信息修订、真实退款或银行撤回；保原事实与用途，不直接改原金额。' },
];

export const PAYMENT_ACTIONS: Array<{ key: string; name: string; hint: string }> = [
  { key: 'register', name: '登记实际收付', hint: '只登记已发生 · 形成 payment' },
  { key: 'correct', name: '原款更正', hint: '保原金额与用途 · 不直接改原款' },
  { key: 'bill', name: '登记票据 / 背书 / 兑付', hint: '在库 · 背书 · 贴现 · 兑付' },
  { key: 'plan', name: '编制 / 送审 / 发布资金计划', hint: '预测 · 批准 · 发布 · 匹配' },
  { key: 'account', name: '银行账户资格 / 现金交接', hint: '登记 · 独立核验 · 交接' },
];

export const BILL_ROUTE_STEPS: Array<{ no: number; label: string; desc: string }> = [
  { no: 1, label: '收票', desc: '按真实收票模式登记票号、票面、出票日、到期日与证据。' },
  { no: 2, label: '核验持有', desc: '核验期初持有或已有保管，与本次物理受领分开。' },
  { no: 3, label: '背书', desc: '记录真实受让人及证据，只追加背书责任，不清债不支付。' },
  { no: 4, label: '换开', desc: '核对真实子票及总面额，原票退出可用、不可重复使用。' },
  { no: 5, label: '到期兑付与准入', desc: '先登记银行已知结果，再单独核对可采用的资金用途。' },
];

export function formatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) return '—';
  return Number(value).toLocaleString('en-US');
}

export function formatMoney(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) return '—';
  return Number(value).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function formatWan(value: number | string | null | undefined): string {
  const n = Number(value);
  if (value === null || value === undefined || !Number.isFinite(n)) return '—';
  return `${(n / 10000).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} 万`;
}

export function directionLabel(direction: string | null | undefined): string {
  if (direction === 'receive') return '收款';
  if (direction === 'pay') return '付款';
  return direction || '—';
}

export function legacyFlowStatusText(status: string | null | undefined): string {
  if (!status) return '待处理';
  if (status === 'pending') return '待处理';
  return status;
}

export function accountStatusText(statusRaw: string | null | undefined): string {
  const v = String(statusRaw ?? '');
  if (v === '1') return '原值 1（启用）';
  if (v === '0') return '原值 0（停用）';
  return `原值 ${v || '—'}`;
}

function flowPages(total: number): number {
  return Math.max(1, Math.ceil(total / FLOW_PAGE_SIZE));
}

function comparePages(total: number): number {
  return Math.max(1, Math.ceil(total / COMPARE_PAGE_SIZE));
}

export interface PaymentsViewProps {
  tab: PaymentsTab;
  onTabChange: (tab: PaymentsTab) => void;
  loading: boolean;
  error: string | null;
  onReload: () => void;
  reality: PaymentAllocationRealityResponse | null;
  planReality: FundPlanPreviewRealityResponse | null;
  preview: FundPlanPreviewResponse | null;
  compare: FundPlanCompareResponse | null;
  comparePage: number;
  onComparePageChange: (page: number) => void;
  compareKeyword: string;
  onCompareKeywordChange: (keyword: string) => void;
  compareLoading: boolean;
  flow: LegacyFlowResponse | null;
  flowPage: number;
  onFlowPageChange: (page: number) => void;
  flowDirection: FlowDirectionFilter;
  onFlowDirectionChange: (direction: FlowDirectionFilter) => void;
  flowKeyword: string;
  onFlowKeywordChange: (keyword: string) => void;
  flowLoading: boolean;
  accounts: LegacyBankAccountResponse | null;
  settlement: SalesSettlementSummaryResponse | null;
  drawerOpen: boolean;
  onDrawerOpenChange: (open: boolean) => void;
}

export default function PaymentsWorkspaceView(props: PaymentsViewProps) {
  const {
    tab,
    onTabChange,
    loading,
    error,
    onReload,
    reality,
    planReality,
    preview,
    compare,
    comparePage,
    onComparePageChange,
    compareKeyword,
    onCompareKeywordChange,
    compareLoading,
    flow,
    flowPage,
    onFlowPageChange,
    flowDirection,
    onFlowDirectionChange,
    flowKeyword,
    onFlowKeywordChange,
    flowLoading,
    accounts,
    settlement,
    drawerOpen,
    onDrawerOpenChange,
  } = props;

  const paymentsCount = reality?.summary.payments ?? null;
  const planCount = planReality?.summary.plans ?? null;
  const flowItems = flow?.items ?? [];
  const flowTotal = flow?.total ?? 0;
  const flowStats = flow?.stats;
  const compareItems = compare?.items ?? [];
  const accountItems = accounts?.items ?? [];
  const bankCount = accounts?.total ?? null;
  const legacyReceipts = settlement?.summary.receipts ?? flowStats?.receive ?? null;
  const legacyHonours = settlement?.summary.receiptHonours ?? null;
  const legacyPayRows = settlement?.summary.paymentRows ?? null;
  const ledgerRows = planReality?.summary.ledgerRows ?? null;
  const ledgerCustomers = planReality?.summary.ledgerCustomers ?? null;
  const ledgerTotal = planReality?.summary.ledgerTotal ?? null;

  return (
    <div className="pay-page compact-stack">
      <p className="pay-boundary" data-testid="pay-boundary">{PAYMENT_BOUNDARY}</p>
      {/* 2026-12-22 前后承接对向链：客户应收台账在客户往来余额（FIN-02 段族只读台账），
          核对上游在发票与结算单核对。链样式用本页已有内联范式（无独立链 css）。 */}
      <div style={{display:'flex',flexWrap:'wrap',gap:10,margin:'0 0 6px',fontSize:11.5}}>
        <a href="#/page/account-balance" style={{color:'#27489c',textDecoration:'none'}}>← 去客户往来余额台账</a>
        <a href="#/page/invoice-match" style={{color:'#27489c',textDecoration:'none'}}>核对上游：发票与结算单核对 →</a>
      </div>

      <header className="compact-surface compact-stack pay-head">
        <div className="compact-head">
          <div className="pay-title">
            <p className="pay-kicker">财务与资金 · 实际收付与承兑票据</p>
            <h1>实际收付与承兑票据</h1>
          </div>
          <div className="compact-row pay-head-actions">
            <a className="pay-link" href="#/page/sales-settlement">
              ← 上一环节：结算来源与价税确认
            </a>
            <a className="pay-link" href="#/page/finance">
              下一环节：资金与债务核销 →
            </a>
            <button type="button" className="button" onClick={onReload}>
              刷新
            </button>
            <button type="button" className="button" onClick={() => onDrawerOpenChange(true)}>
              口径与来源
            </button>
          </div>
        </div>

        <div className="pay-stats">
          <div className="pay-stat">
            <small>收付款</small>
            <strong>{formatNumber(paymentsCount)}</strong>
            <span>付款登记 · 暂无记录</span>
          </div>
          <div className="pay-stat">
            <small>票据</small>
            <strong>0</strong>
            <span>票据台账未建 · 历史承兑记录 {formatNumber(legacyHonours)} 行</span>
          </div>
          <div className="pay-stat">
            <small>资金计划</small>
            <strong>{formatNumber(planCount)}</strong>
            <span>资金计划 · 期间 {preview?.period ?? '—'}</span>
          </div>
          <div className="pay-stat">
            <small>历史资金流水</small>
            <strong>{formatNumber(flowTotal)}</strong>
            <span>
              收 {formatNumber(flowStats?.receive)} · 付 {formatNumber(flowStats?.pay)}（只读对照）
            </span>
          </div>
        </div>

        <div className="pay-roles" aria-label="相关岗位">
          <span className="pay-role-label">身份</span>
          {PAYMENT_ROLES.map((role) => (
            <span className="pay-role" key={role}>
              {role}
            </span>
          ))}
        </div>

        <p className="compact-muted">
          收付登记、资金计划与客户余额对比按现有数据如实展示；历史资金流水、银行账户与结算底数仅作只读对照。收付款、票据与资金计划当前暂无登记记录，办理动作尚未开放，原合成案例已移除。
        </p>
        {loading ? (
          <p className="compact-muted" role="status">
            正在读取收付登记、资金计划与历史流水…
          </p>
        ) : null}
      </header>

      <div className="compact-tabs pay-tabs" role="tablist" aria-label="实际收付与承兑票据分区">
        <button type="button" role="tab" aria-selected={tab === 'money'} onClick={() => onTabChange('money')}>
          ① 收付登记（明细 / 登记 / 历史流水）
        </button>
        <button type="button" role="tab" aria-selected={tab === 'bills'} onClick={() => onTabChange('bills')}>
          ② 承兑票据（台账 / 背书 / 兑付）
        </button>
        <button type="button" role="tab" aria-selected={tab === 'plans'} onClick={() => onTabChange('plans')}>
          ③ 资金计划（期间预览 / 对比 / 账户）
        </button>
      </div>

      {error ? (
        <section className="compact-surface pay-error" role="alert">
          <strong>收付数据读取失败</strong>
          <p>{error}</p>
          <button type="button" className="button" onClick={onReload}>
            重新读取
          </button>
        </section>
      ) : null}

      {tab === 'money' ? (
        <>
          <div className="pay-two-col">
            <section className="compact-surface compact-stack" aria-label="收付款明细">
              <div className="compact-head">
                <h3>收付款明细</h3>
                <span className="compact-count">
                  {reality ? `收付款共 ${formatNumber(paymentsCount)} 条 · 已用核销 ${formatNumber(reality.summary.uses)} · 银行事件 ${formatNumber(reality.summary.bankEvents)}` : '读取中…'}
                </span>
              </div>
              <div className="compact-row pay-filters">
                <span className="pay-filter-label">筛选口径</span>
                <span className="pay-chip is-active">全部方向</span>
                <span className="pay-chip">全部币种</span>
                <span className="pay-spacer" />
                <button type="button" className="button" disabled title="收付登记尚未开放，本页不保存或登记收付">
                  ＋ 登记实际收付
                </button>
              </div>
              <div className="pay-table-scroll">
                <table className="compact-dense pay-ledger-table" data-no-pager>
                  <thead>
                    <tr>
                      <th>单号</th>
                      <th>方向</th>
                      <th>对方</th>
                      <th>金额 / 币种</th>
                      <th>日期</th>
                      <th>银行账户</th>
                      <th>关联结算 / 订单</th>
                      <th>状态</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td colSpan={8} className="pay-empty-cell">
                        暂无收付款记录（当前暂无登记记录；原主区的合成对照案例已移除）
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p className="compact-muted">
                历史对照只读：回款 {formatNumber(legacyReceipts)} / 承兑 {formatNumber(legacyHonours)} / 订单付款{' '}
                {formatNumber(legacyPayRows)} / 预付款 844 / 银行账户 {formatNumber(bankCount)}。下方「历史收付流水只读对照」可逐页查看，不冒充本次收付登记。
              </p>
              <p className="compact-muted">
                已有结算底数：结算单 {formatNumber(reality?.summary.settleHeaders)} 张 / 明细{' '}
                {formatNumber(reality?.summary.settleLines)} 行；当前收付登记 0 条，故结算单暂无已登记收款可核销。
              </p>
            </section>

            <section className="compact-surface compact-stack" aria-label="登记实际收付">
              <div className="compact-head">
                <h3>登记实际收付</h3>
                <span className="compact-count">只登记已发生</span>
              </div>
              <div className="pay-form-grid">
                <label className="pay-field">
                  <span>方向</span>
                  <select disabled>
                    <option>收款</option>
                    <option>付款</option>
                  </select>
                </label>
                <label className="pay-field">
                  <span>对方</span>
                  <input type="text" disabled placeholder="往来单位 / 员工" />
                </label>
                <label className="pay-field">
                  <span>金额</span>
                  <input type="text" disabled placeholder="真实已发生金额" />
                </label>
                <label className="pay-field">
                  <span>币种</span>
                  <select disabled>
                    <option>CNY</option>
                    <option>USD</option>
                  </select>
                </label>
                <label className="pay-field">
                  <span>银行账户</span>
                  <select disabled>
                    <option>选择账户（历史账户 {formatNumber(bankCount)} 个，只读）</option>
                  </select>
                </label>
                <label className="pay-field">
                  <span>发生日期</span>
                  <input type="date" disabled />
                </label>
                <label className="pay-field pay-field-wide">
                  <span>关联单据</span>
                  <input type="text" disabled placeholder="结算单 / 订单 / 票据号" />
                </label>
              </div>
              <div className="compact-row pay-form-actions">
                <button type="button" className="button" disabled title="该办理尚未开放，本页不保存草稿">
                  存草稿
                </button>
                <button type="button" className="button primary" disabled title="该办理尚未开放，本页不生成登记结果">
                  登记
                </button>
              </div>
              <p className="compact-muted">
                只登记已经发生的收付，不向银行发送转账指令；未知银行结果不当成功。收付款登记与纠正当前尚未开放，本页不保存草稿、不伪造状态。
              </p>
            </section>
          </div>

          <section className="compact-surface compact-stack" aria-label="历史收付流水只读对照">
            <div className="compact-head">
              <h3>历史收付流水只读对照</h3>
              <span className="compact-count">
                {flow
                  ? `共 ${formatNumber(flowTotal)} 条 · 收 ${formatNumber(flow.stats.receive)} / 付 ${formatNumber(flow.stats.pay)} · 经办 ${formatNumber(flow.stats.handlers)} 人 · 最近期间 ${flow.stats.latestPeriod || '—'}`
                  : '读取中…'}
              </span>
            </div>
            <div className="compact-row pay-filters">
              {(
                [
                  { key: 'all', label: '全部方向' },
                  { key: 'receive', label: '收款' },
                  { key: 'pay', label: '付款' },
                ] as Array<{ key: FlowDirectionFilter; label: string }>
              ).map((f) => (
                <button
                  key={f.key}
                  type="button"
                  className={`pay-chip${flowDirection === f.key ? ' is-active' : ''}`}
                  aria-pressed={flowDirection === f.key}
                  onClick={() => onFlowDirectionChange(f.key)}
                >
                  {f.label}
                </button>
              ))}
              <label className="pay-field-inline pay-kw">
                <span>关键字</span>
                <input
                  type="text"
                  value={flowKeyword}
                  onChange={(e) => onFlowKeywordChange(e.target.value)}
                  placeholder="客户码 / 经办人 / 摘要"
                  aria-label="历史流水关键字"
                />
              </label>
              {flowDirection !== 'all' || flowKeyword ? (
                <button
                  type="button"
                  className="button"
                  onClick={() => {
                    onFlowDirectionChange('all');
                    onFlowKeywordChange('');
                  }}
                >
                  清除筛选
                </button>
              ) : null}
              <span className="pay-spacer" />
              <button type="button" className="button" onClick={onReload}>
                刷新
              </button>
            </div>
            <div className="pay-table-scroll">
              <table className="compact-dense pay-legacy-table" data-no-pager>
                <thead>
                  <tr>
                    <th>流水号</th>
                    <th>方向</th>
                    <th>对方客户码</th>
                    <th>金额（元）</th>
                    <th>发生日期</th>
                    <th>经办人</th>
                    <th>原审核值</th>
                    <th>页面状态</th>
                  </tr>
                </thead>
                <tbody>
                  {flowItems.length > 0 ? (
                    flowItems.map((it) => (
                      <tr key={it.id}>
                        <td>{it.taskNo || it.id}</td>
                        <td>{directionLabel(it.direction)}</td>
                        <td>{it.customerCode || '—'}</td>
                        <td className="pay-num">{formatMoney(it.amount)}</td>
                        <td>{(it.occurredOn || '').slice(0, 10) || '—'}</td>
                        <td>{it.handler || '—'}</td>
                        <td title="原系统状态暂无名称对照，按代码显示">{it.auditStateRaw || '—'}</td>
                        <td>
                          <span className="pay-badge">{legacyFlowStatusText(it.status)}</span>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={8} className="pay-empty-cell">
                        {flowLoading
                          ? '正在读取历史收付流水…'
                          : flow
                            ? '没有符合条件的流水（历史资金流水只读对照，不写入当前台账）'
                            : '正在读取历史收付流水…'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            {flow && flowTotal > FLOW_PAGE_SIZE ? (
              <Pager
                page={flowPage}
                pages={flowPages(flowTotal)}
                onChange={onFlowPageChange}
                total={flowTotal}
                unit="条"
                size={FLOW_PAGE_SIZE}
                label="历史流水分页"
              />
            ) : null}
            <p className="compact-muted">
              数据来自历史资金流水只读对照：方向按原值（1 = 收 / 0 = 付），汇率实测全为 1；原审核值 00 无字典只按原值显示，页面状态取本地流转状态（当前全为待处理）。当前收付登记 0 行，历史流水不冒充新登记收付。
            </p>
          </section>
        </>
      ) : null}

      {tab === 'bills' ? (
        <div className="pay-two-col">
          <section className="compact-surface compact-stack" aria-label="承兑票据台账">
            <div className="compact-head">
              <h3>承兑票据台账</h3>
              <span className="compact-count">当前票据 0 · 历史承兑明细 {formatNumber(legacyHonours)} 行仅作历史对照</span>
            </div>
            <div className="compact-row pay-filters">
              <span className="pay-filter-label">类型</span>
              <span className="pay-chip is-active">全部类型</span>
              <span className="pay-chip">银行承兑</span>
              <span className="pay-chip">商业承兑</span>
              <span className="pay-filter-label">状态</span>
              <span className="pay-chip is-active">全部状态</span>
              <span className="pay-chip">在库</span>
              <span className="pay-chip">背书</span>
              <span className="pay-chip">贴现</span>
              <span className="pay-chip">兑付</span>
              <span className="pay-spacer" />
              <button type="button" className="button" disabled title="票据台账尚未开放，本页不登记票据">
                ＋ 登记票据
              </button>
            </div>
            <div className="pay-table-scroll">
              <table className="compact-dense pay-bills-table" data-no-pager>
                <thead>
                  <tr>
                    <th>票据号</th>
                    <th>类型</th>
                    <th>出票人</th>
                    <th>金额</th>
                    <th>到期日</th>
                    <th>状态</th>
                    <th>操作</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td colSpan={7} className="pay-empty-cell">
                      暂无票据台账（当前票据 0 行；历史承兑明细 {formatNumber(legacyHonours)} 行仅作历史对照，尚未迁成票据台账）
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div className="compact-row pay-form-actions">
              <button type="button" className="button" disabled title="票据台账尚未开放，背书暂不可办理">
                背书
              </button>
              <button type="button" className="button" disabled title="票据台账尚未开放，兑付登记暂不可办理">
                兑付
              </button>
            </div>
            <p className="compact-muted">
              票据台账、背书 / 贴现 / 兑付与供应商跨币核销口径需一并确定。票面不是银行现金；背书不自动清债，换开父子不双计，到期观察不等准入。
            </p>
          </section>

          <div className="compact-stack pay-right-col">
            <section className="compact-surface compact-stack" aria-label="票据路线">
              <div className="compact-head">
                <h3>票据路线（5 步）</h3>
                <span className="compact-count">写端点未建 · 仅展示口径</span>
              </div>
              <div className="pay-flow" aria-label="票据五步路线">
                {BILL_ROUTE_STEPS.map((s, idx) => (
                  <React.Fragment key={s.no}>
                    {idx > 0 ? (
                      <span className="pay-flow-arrow" aria-hidden="true">
                        ›
                      </span>
                    ) : null}
                    <span className="pay-flow-step" title={`${s.label}：${s.desc}`}>
                      <i aria-hidden="true">{s.no}</i>
                      {s.label}
                    </span>
                  </React.Fragment>
                ))}
              </div>
              <dl className="pay-facts">
                {BILL_ROUTE_STEPS.map((s) => (
                  <React.Fragment key={s.no}>
                    <dt>{s.label}</dt>
                    <dd>{s.desc}</dd>
                  </React.Fragment>
                ))}
              </dl>
            </section>

            <section className="compact-surface compact-stack" aria-label="票据动作与边界">
              <div className="compact-head">
                <h3>票据动作与边界</h3>
                <span className="compact-count">bills 组 8 个身份</span>
              </div>
              <p className="compact-muted">
                收票 · 核验期初持有 · 核验已有保管 · 背书 · 取消背书 · 换开 · 到期观察 · 到期用途核对（共 8 个身份，见口径抽屉）。当前票据 0 行、办理尚未开放，全部动作禁用并保留口径，不伪造在库、背书或兑付状态。
              </p>
            </section>
          </div>
        </div>
      ) : null}

      {tab === 'plans' ? (
        <>
          <div className="pay-two-col">
            <section className="compact-surface compact-stack" aria-label="资金计划">
              <div className="compact-head">
                <h3>资金计划</h3>
                <span className="compact-count">
                  {preview ? `期间 ${preview.period} · 资金计划共 ${formatNumber(planCount)} 条` : '读取中…'}
                </span>
              </div>
              <div className="compact-row pay-summary-row" aria-label="期间资金计划预览">
                <span className="pay-sum-chip">期初应付 {formatMoney(preview?.openingPayable ?? null)}</span>
                <span className="pay-sum-chip">计划收 {formatMoney(preview?.plannedIn ?? null)}（{formatNumber(preview?.inCount ?? null)} 笔）</span>
                <span className="pay-sum-chip">计划付 {formatMoney(preview?.plannedOut ?? null)}（{formatNumber(preview?.outCount ?? null)} 笔）</span>
                <span className="pay-sum-chip">净现金 {formatMoney(preview?.netCash ?? null)}</span>
                <span className="pay-sum-chip">期末应付预估 {formatMoney(preview?.closingPayableEstimate ?? null)}</span>
              </div>
              <div className="pay-table-scroll">
                <table className="compact-dense" data-no-pager>
                  <thead>
                    <tr>
                      <th>期间</th>
                      <th>计划收</th>
                      <th>计划付</th>
                      <th>净额</th>
                      <th>状态</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td colSpan={5} className="pay-empty-cell">
                        暂无资金计划（当前暂无登记记录；当前只有上方的期间预览，尚无已编制计划）
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <div className="compact-row pay-form-actions">
                <button type="button" className="button" disabled title="资金计划尚未开放，本页不保存草稿">
                  编制计划
                </button>
                <button type="button" className="button primary" disabled title="资金计划尚未开放，本页不生成审批或发布状态">
                  提交审批
                </button>
              </div>
              <p className="compact-muted">
                期间预览来源：{preview?.source?.join(' / ') || '资金流水 / 应付余额账本'}。计划预测不是债务、实际支付或银行余额；当前无资金计划主数据与写端点，本页不伪造计划状态。
              </p>
            </section>

            <div className="compact-stack pay-right-col">
              <section className="compact-surface compact-stack" aria-label="资金计划现有底数">
                <div className="compact-head">
                  <h3>资金计划现有底数</h3>
                  <span className="compact-count">期间预览与客户余额</span>
                </div>
                <dl className="pay-facts">
                  <dt>现有登记</dt>
                  <dd>
                    计划 {formatNumber(planCount)} · 分配 {formatNumber(planReality?.summary.allocations ?? null)} · 收付{' '}
                    {formatNumber(planReality?.summary.payments ?? null)}
                  </dd>
                  <dt>历史客户余额</dt>
                  <dd>
                    {formatNumber(ledgerRows)} 行 · {formatNumber(ledgerCustomers)} 户 · 合计 {formatMoney(Number(ledgerTotal))} 元（≈ {formatWan(ledgerTotal)}）
                  </dd>
                  <dt>来源</dt>
                  <dd>历史月度快照，只读对照；不冒充资金计划或资金流水。</dd>
                </dl>
                <p className="compact-muted">
                  资金计划 12 表全 0、无主数据；预测 / 批准 / 发布 / 匹配 / 净余关开规则待业务确认，actions 组 14 个身份保留在口径抽屉。
                </p>
              </section>

              <section className="compact-surface compact-stack" aria-label="资金计划动作">
                <div className="compact-head">
                  <h3>资金计划动作（14 个身份）</h3>
                  <span className="compact-count">写端点未建 · 全部口径保留</span>
                </div>
                <p className="compact-muted">
                  编制草稿 · 修订草稿 · 提交审批 · 独立批准 · 发布 · 分支修订 · 匹配实际 · 反向匹配 · 关闭净余 · 有界重开等 14 个身份。当前无已发布计划，匹配 / 关闭 / 重开链无真实对象；本页只展示真口径与口径说明。
                </p>
              </section>
            </div>
          </div>

          <section className="compact-surface compact-stack" aria-label="客户余额对比">
            <div className="compact-head">
              <h3>客户余额对比（fundPlanCompare）</h3>
              <span className="compact-count">
                {compare ? `共 ${formatNumber(compare.total)} 户 · 每页 ${COMPARE_PAGE_SIZE} 户 · 第 ${comparePage}/${comparePages(compare.total)} 页` : '读取中…'}
              </span>
            </div>
            <div className="compact-row pay-filters">
              <label className="pay-field-inline pay-kw">
                <span>客户码</span>
                <input
                  type="text"
                  value={compareKeyword}
                  onChange={(e) => onCompareKeywordChange(e.target.value)}
                  placeholder="如 34 / XD001"
                  aria-label="客户余额对比客户码"
                />
              </label>
              {compareKeyword ? (
                <button type="button" className="button" onClick={() => onCompareKeywordChange('')}>
                  清除筛选
                </button>
              ) : null}
              <span className="pay-spacer" />
              <button type="button" className="button" onClick={onReload}>
                刷新
              </button>
            </div>
            <div className="pay-table-scroll">
              <table className="compact-dense pay-compare-table" data-no-pager>
                <thead>
                  <tr>
                    <th>客户码</th>
                    <th>账面余额</th>
                    <th>未结算余额</th>
                    <th>已开票</th>
                    <th>期间已付</th>
                    <th>调整额</th>
                  </tr>
                </thead>
                <tbody>
                  {compareItems.length > 0 ? (
                    compareItems.map((it) => (
                      <tr key={it.id}>
                        <td>{it.customerCode || it.id}</td>
                        <td className="pay-num">{formatMoney(it.openingBalance)}</td>
                        <td className="pay-num">{formatMoney(it.unsettledBalance)}</td>
                        <td className="pay-num">{formatMoney(it.invoicedAmount)}</td>
                        <td className="pay-num">{formatMoney(it.paidInPeriod)}</td>
                        <td className="pay-num">{formatMoney(it.adjustment)}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="pay-empty-cell">
                        {compareLoading ? '正在读取客户余额对比…' : compare ? '没有符合条件的客户（按客户码筛选）' : '正在读取客户余额对比…'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            {compare && compare.total > COMPARE_PAGE_SIZE ? (
              <Pager
                page={comparePage}
                pages={comparePages(compare.total)}
                onChange={onComparePageChange}
                total={compare.total}
                unit="户"
                size={COMPARE_PAGE_SIZE}
                label="客户余额对比分页"
              />
            ) : null}
            <p className="compact-muted">
              口径：调整额 = 未结算余额 −（期初余额 − 本期已付）（正数 = 少付，负数 = 多付）。注意：历史应付款期初的未结算余额 90 行全为 0、已开票全空，因此调整额无业务含义，仅作对照；余额台账为历史月度快照 {formatNumber(ledgerRows)} 行（{formatNumber(ledgerCustomers)} 户 / {formatWan(ledgerTotal)}）。
            </p>
          </section>

          <section className="compact-surface compact-stack" aria-label="历史银行账户只读对照">
            <div className="compact-head">
              <h3>历史银行账户只读对照（账户与现金保管）</h3>
              <span className="compact-count">
                {accounts ? `共 ${formatNumber(accounts.total)} 个账户 · 当前账户登记 0 行` : '读取中…'}
              </span>
            </div>
            <div className="pay-table-scroll">
              <table className="compact-dense pay-accounts-table" data-no-pager>
                <thead>
                  <tr>
                    <th>账户全称</th>
                    <th>银行简称</th>
                    <th>支行</th>
                    <th>用途</th>
                    <th>原状态值</th>
                  </tr>
                </thead>
                <tbody>
                  {accountItems.length > 0 ? (
                    accountItems.map((it) => (
                      <tr key={it.id}>
                        <td>{it.accountName || '—'}</td>
                        <td>{it.bankName || '—'}</td>
                        <td>{it.branchName || '—'}</td>
                        <td>{it.payUse || '—'}</td>
                        <td>{accountStatusText(it.statusRaw)}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={5} className="pay-empty-cell">
                        {accounts ? '暂无历史银行账户记录' : '正在读取历史银行账户…'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <p className="compact-muted">
              {accounts?.note ||
                '历史银行账户只读对照：状态字段当前没有字典，只按 1 / 0 显示原值，不猜启用或停用；当前账户登记 0 行，账户资格与现金保管交接尚未开放。'}
            </p>
          </section>
        </>
      ) : null}

      {drawerOpen ? (
        <aside className="compact-drawer pay-drawer" aria-label="口径与来源">
          <header>
            <strong>口径与来源</strong>
            <button type="button" className="button" onClick={() => onDrawerOpenChange(false)}>
              关闭
            </button>
          </header>
          <div className="compact-stack">
            <section>
              <DesignTool title="实际收付页技术核查说明"><p>域编号 FIN-04 / N45、原 3 节点子链路（FIN-02 · N44 税票与期间审核、FIN-04 · N45 登记实际收付与票据、FIN-03 · N46 核销资金与债务）及其节点 2 自指链接已停渲染；原实现清单口径（26 张新表全 0、收付底数/资金计划真底/期间预览/客户余额对比端点、hkhl / hkhlHonourDet / orderPayDet / temp_yfkqc / pubBankAccount / yfkqcye 表名）移入本核查区，客户可见统一为业务说法。</p></DesignTool>
<h4>现有数据与当前计数</h4>
              <ul className="pay-list">
                <li>
                  收付登记：收付款 {formatNumber(paymentsCount)} / 已用核销{' '}
                  {formatNumber(reality?.summary.uses)} / 银行事件 {formatNumber(reality?.summary.bankEvents)}；结算单{' '}
                  {formatNumber(reality?.summary.settleHeaders)} 张 / 明细 {formatNumber(reality?.summary.settleLines)} 行。
                </li>
                <li>
                  资金计划：计划 {formatNumber(planCount)} / 分配{' '}
                  {formatNumber(planReality?.summary.allocations ?? null)}；历史客户余额 {formatNumber(ledgerRows)} 行 /{' '}
                  {formatNumber(ledgerCustomers)} 户 / {formatMoney(Number(ledgerTotal))} 元。
                </li>
                <li>
                  期间预览：{preview?.period ?? '—'} 期初应付 {formatMoney(preview?.openingPayable ?? null)}，计划收{' '}
                  {formatMoney(preview?.plannedIn ?? null)}，计划付 {formatMoney(preview?.plannedOut ?? null)}，期末应付预估{' '}
                  {formatMoney(preview?.closingPayableEstimate ?? null)}。
                </li>
                <li>
                  客户余额对比：{formatNumber(compare?.total ?? null)} 户；注意未结算余额全 0、已开票全空，调整额无业务含义。
                </li>
                <li>
                  办理边界：收付款、票据、资金计划与账户当前暂无登记记录，办理动作尚未开放；登记、纠正、票据与计划正式办理待后续开放。
                </li>
              </ul>
            </section>

            <section>
              <h4>四组 {PAYMENT_TOTAL_IDENTITIES} 身份与边界</h4>
              <ul className="pay-list">
                {PAYMENT_GROUPS.map((g) => (
                  <li key={g.key}>
                    {g.name}（{g.count} 个身份）：{g.scope}
                  </li>
                ))}
              </ul>
              <p className="compact-muted">本页按四组口径展示入口与真实空态；31 身份完整矩阵未齐，不宣称全部身份或六端完成。</p>
            </section>

            <section>
              <h4>收付 6 步路线（责任岗）</h4>
              <ul className="pay-list">
                {PAYMENT_STEPS.map((s) => (
                  <li key={s.no}>
                    0{s.no} {s.label}（{s.owner}）：{s.desc}
                  </li>
                ))}
              </ul>
            </section>

            <section>
              <h4>未知回执与缺源</h4>
              <ul className="pay-list">
                <li>原登记尝试结果未知：先查原回执，未查到不授权重做；不更换幂等键。</li>
                <li>证据版不完整不能登记或纠正，未知不填 0；账户安全显示不可用时不猜账号、不绕过专用核验。</li>
                <li>登记只记录已经发生的收付，不向银行发送指令；未知银行结果不当成功。</li>
                <li>票据：原票身份与控制分开，票面不是银行现金；观察不等准入，换开父子不双计。</li>
              </ul>
            </section>

            <section>
              <h4>历史只读对照底数</h4>
              <ul className="pay-list">
                <li>历史资金流水：{formatNumber(flowTotal)} 条（本页可逐页查看）；承兑明细：{formatNumber(legacyHonours)} 条。</li>
                <li>历史订单付款：{formatNumber(legacyPayRows)} 条；预付款快照：{formatNumber(ledgerRows)} 行 / {formatNumber(ledgerCustomers)} 户。</li>
                <li>历史银行账户：{formatNumber(bankCount)} 个（本页可查看）；应付款期初：90 条（仅作客户余额对比来源）。</li>
                <li>历史数据只读对照，不改历史记录、不冒充当前业务登记。</li>
              </ul>
            </section>

            <section>
              <h4>动作与落库边界</h4>
              <ul className="pay-list">
                {PAYMENT_ACTIONS.map((a) => (
                  <li key={a.key}>
                    {a.name}：{a.hint}
                  </li>
                ))}
              </ul>
              <p className="compact-muted">全部写动作须服务端校验（幂等键 + 版本 CAS + 岗位权限）并同事务写事件与回执；当前写端点未建，页面全部禁用并保留口径，不产生半成品。</p>
            </section>
          </div>
        </aside>
      ) : null}
    </div>
  );
}
