import React from 'react';
import NodeStepper, { type NodeStepperStep } from '../../../components/visualShared/NodeStepper';
import Pager from '../../../components/visualShared/Pager';
import type {
  FinanceRealityResponse,
  FxMatchCandidatesResponse,
  FxMatchReceiptsResponse,
  PaymentAllocationRealityResponse,
  SalesSettlementSummaryResponse,
} from './financeApi';

export type FinanceTab = 'source' | 'alloc' | 'fx';
export type AllocCategory = 'employee' | 'supplier' | 'supplierFx' | 'repurpose' | 'other';

export const CANDIDATE_PAGE_SIZE = 10;

export const FINANCE_NODE_STEPS: NodeStepperStep[] = [
  { no: 1, label: '实际收付与票据', hint: 'FIN-04 · N45', state: 'todo', route: '/page/payments' },
  { no: 2, label: '核销资金与债务', hint: 'FIN-03 · N46', state: 'current', route: '/page/finance' },
  { no: 3, label: '核算成本与用途', hint: 'FIN-05 · N47', state: 'todo', route: '/page/costing' },
];

export const FINANCE_ROLES = ['会计（核销）', '财务复核', '出纳'] as const;

export const FINANCE_STEPS: Array<{ no: number; label: string; owner: string; desc: string }> = [
  {
    no: 1,
    label: '原款与可核范围',
    owner: '出纳 / 资金核验岗',
    desc: '核真实资金（原款 + 稳定成功行 + 当前有权余额），支付币 / 债务币 / 本位币三口径齐全才可继续。',
  },
  {
    no: 2,
    label: '债务核销与反核销',
    owner: '结算会计 → 获权核销岗 / 必要复核岗',
    desc: '选真实债务（同主体同往来同方向），填核销分量并预检；核准后有界核销，原分配反核销须另走有界反核销。',
  },
  {
    no: 3,
    label: '双币对账与交接',
    owner: '结算会计 → 对账岗位',
    desc: '看逐笔分配、两份原估值与汇兑差额、用途变更与未核余额，交对账岗位核对。',
  },
];

export interface AllocCategoryMeta {
  key: AllocCategory;
  name: string;
  scope: string;
  gap: string;
}

export const ALLOC_CATEGORIES: AllocCategoryMeta[] = [
  {
    key: 'employee',
    name: '员工款项核销',
    scope: '员工借款 / 备用金 / 垫付与员工往来款核销；要求同员工、同方向、有原款与债务行。',
    gap: '员工往来款与员工债务主数据未建（0 行），无真实原款或债务可核',
  },
  {
    key: 'supplier',
    name: '供应商款项核销',
    scope: '供应商应付账款与已登记付款按同主体、同往来、同方向核销。',
    gap: 'trade_settlement 0 行、payment 0 行，供应商侧无真实原款或债务行',
  },
  {
    key: 'supplierFx',
    name: '供应商跨币核销',
    scope: '支付币与债务币不同币种时按两份原估值核销，单独列汇兑差额。',
    gap: '老库外币流水 0 条（hkhl 汇率全为 1），且无跨币债务行',
  },
  {
    key: 'repurpose',
    name: '原款另有用途待补关联单据',
    scope: '原款已用于其他用途但缺关联单据，须先补证再进入核销。',
    gap: 'payment_use_event 0 行，无待补证事项',
  },
  {
    key: 'other',
    name: '其他核销',
    scope: '预收冲抵 / 预付款冲抵等其余有界核销情形。',
    gap: 'payment_use_scope / credit_offset 0 行，无预收或预付款占用',
  },
];

export const FINANCE_ACTIONS: Array<{ key: string; name: string; hint: string }> = [
  { key: 'allocate', name: '核销预检（payment.allocate 预备）', hint: '校验原款可用余额、债务余额与双币估值，不写库' },
  { key: 'submit', name: '提交核销（payment.allocate）', hint: '核准后形成分配，写 payment_use_event / payment_use_scope 与 credit_offset' },
  { key: 'cancel', name: '有界反核销（payment.cancelAllocation）', hint: '从原分配进入，不退款、不自动释放用途、受期间保护（N42）' },
  { key: 'repurpose', name: '补关联单据', hint: '原款另有用途时补证，缺证不核销' },
];

export function formatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) return '—';
  return Number(value).toLocaleString('en-US');
}

export function formatMoney(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) return '—';
  return Number(value).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function candidatePages(total: number): number {
  return Math.max(1, Math.ceil(total / CANDIDATE_PAGE_SIZE));
}

export interface FinanceViewProps {
  tab: FinanceTab;
  onTabChange: (tab: FinanceTab) => void;
  loading: boolean;
  error: string | null;
  onReload: () => void;
  reality: FinanceRealityResponse | null;
  allocation: PaymentAllocationRealityResponse | null;
  receipts: FxMatchReceiptsResponse | null;
  candidates: FxMatchCandidatesResponse | null;
  candidatePage: number;
  onCandidatePageChange: (page: number) => void;
  candidateKeyword: string;
  onCandidateKeywordChange: (keyword: string) => void;
  candidateLoading: boolean;
  settlement: SalesSettlementSummaryResponse | null;
  category: AllocCategory;
  onCategoryChange: (category: AllocCategory) => void;
  drawerOpen: boolean;
  onDrawerOpenChange: (open: boolean) => void;
}

export default function FinanceWorkspaceView(props: FinanceViewProps) {
  const {
    tab,
    onTabChange,
    loading,
    error,
    onReload,
    reality,
    allocation,
    receipts,
    candidates,
    candidatePage,
    onCandidatePageChange,
    candidateKeyword,
    onCandidateKeywordChange,
    candidateLoading,
    settlement,
    category,
    onCategoryChange,
    drawerOpen,
    onDrawerOpenChange,
  } = props;

  const paymentsCount = reality?.summary.payments ?? null;
  const cashCount = reality?.summary.cashMovements ?? null;
  const planCount = reality?.summary.fundPlans ?? null;
  const customersCount = reality?.summary.customers ?? null;
  const usesCount = allocation?.summary.uses ?? null;
  const settleHeaders = allocation?.summary.settleHeaders ?? null;
  const settleLines = allocation?.summary.settleLines ?? null;
  const settles = allocation?.settles ?? [];
  // 新库无债务行（trade_settlement 0）与原款（payment 0），可核销原款与分配恒为 0。
  const debtCount = 0;
  const pendingAlloc = paymentsCount === 0 ? 0 : null;
  const fxReceiptTotal = receipts?.total ?? null;
  const candidateItems = candidates?.items ?? [];
  const candidateTotal = candidates?.total ?? 0;
  const legacyReceipts = settlement?.summary.receipts ?? null;
  const legacyPayRows = settlement?.summary.paymentRows ?? null;
  const activeCategory = ALLOC_CATEGORIES.find((c) => c.key === category) ?? ALLOC_CATEGORIES[0];

  return (
    <div className="fvw-page compact-stack">
      <NodeStepper
        steps={FINANCE_NODE_STEPS}
        goal="实际收付与票据 → 资金与债务核销 → 成本核算与用途链"
        currentHint="本页办理资金与债务核销及双币对账：先看原款与可核范围，再选债务与核销分量，最后看双币对账与逐笔结果"
      />

      <header className="compact-surface compact-stack fvw-head">
        <div className="compact-head">
          <div className="fvw-title">
            <p className="fvw-kicker">财务与资金 · FIN-03 · N46</p>
            <h1>资金核销与双币对账</h1>
          </div>
          <div className="compact-row fvw-head-actions">
            <a className="fvw-link" href="#/page/payments">
              实际收付与票据
            </a>
            <a className="fvw-link" href="#/page/costing">
              成本核算与用途链
            </a>
            <button type="button" className="button" onClick={onReload}>
              刷新
            </button>
            <button type="button" className="button" onClick={() => onDrawerOpenChange(true)}>
              口径与来源
            </button>
          </div>
        </div>

        <div className="fvw-stats">
          <div className="fvw-stat">
            <small>原款</small>
            <strong>{formatNumber(paymentsCount)}</strong>
            <span>payment / payment_use_scope · 新表全 0</span>
          </div>
          <div className="fvw-stat">
            <small>债务</small>
            <strong>{formatNumber(debtCount)}</strong>
            <span>trade_settlement 0 行 · 无债务行</span>
          </div>
          <div className="fvw-stat">
            <small>核销分配</small>
            <strong>{formatNumber(usesCount)}</strong>
            <span>credit_offset / debt_valuation_* 0 行</span>
          </div>
          <div className="fvw-stat">
            <small>待核销</small>
            <strong>{formatNumber(pendingAlloc)}</strong>
            <span>可用原款 0 · 待核债务 0</span>
          </div>
        </div>

        <div className="fvw-roles" aria-label="相关岗位">
          <span className="fvw-role-label">身份</span>
          {FINANCE_ROLES.map((role) => (
            <span className="fvw-role" key={role}>
              {role}
            </span>
          ))}
        </div>

        <p className="compact-muted">
          真实口径来自资金真口径（page/finance-reality-summary：资金计划 {formatNumber(planCount)} / 资金流水{' '}
          {formatNumber(cashCount)} / 收付款 {formatNumber(paymentsCount)} / 客户 {formatNumber(customersCount)}）、收付与核销底数（page/payment-allocation-reality：已用核销{' '}
          {formatNumber(usesCount)} / 结算单 {formatNumber(settleHeaders)} 张）、老库外币流水与应收候选（page/foreignCurrencyMatch/receipts、candidates）与老库回款底数（page/sales-settlement-summary）。核销主表 payment_use_scope / payment_use_event / credit_offset / debt_valuation_snapshot / debt_valuation_evidence / tax_debt_allocation 全 0 行，服务端无核销与反核销写端点；原本地合成案例已移除。
        </p>
        {loading ? (
          <p className="compact-muted" role="status">
            正在读取资金真口径、核销底数与老库外币对照…
          </p>
        ) : null}
      </header>

      <div className="compact-tabs fvw-tabs" role="tablist" aria-label="资金与债务核销分区">
        <button type="button" role="tab" aria-selected={tab === 'source'} onClick={() => onTabChange('source')}>
          ① 原款与可核范围（原款 / 债务 / 核销分量）
        </button>
        <button type="button" role="tab" aria-selected={tab === 'alloc'} onClick={() => onTabChange('alloc')}>
          ② 核销分配与反核销（类别 / 待办 / 记录）
        </button>
        <button type="button" role="tab" aria-selected={tab === 'fx'} onClick={() => onTabChange('fx')}>
          ③ 双币对账（汇兑差额 / 外币流水 / 应收候选）
        </button>
      </div>

      {error ? (
        <section className="compact-surface fvw-error" role="alert">
          <strong>核销数据读取失败</strong>
          <p>{error}</p>
          <button type="button" className="button" onClick={onReload}>
            重新读取
          </button>
        </section>
      ) : null}

      {tab === 'source' ? (
        <div className="fvw-two-col">
          <div className="compact-stack fvw-left-col">
            <section className="compact-surface compact-stack" aria-label="原款台账">
              <div className="compact-head">
                <h3>原款与可核范围</h3>
                <span className="compact-count">
                  {reality ? `原款 ${formatNumber(paymentsCount)} 条 · 可用余额 0 · 已核销 0` : '读取中…'}
                </span>
              </div>
              <div className="compact-row fvw-filters">
                <span className="fvw-filter-label">来源</span>
                <span className="fvw-chip is-active">全部来源</span>
                <span className="fvw-chip">收付款</span>
                <span className="fvw-chip">预收</span>
                <span className="fvw-chip">预付款</span>
                <span className="fvw-filter-label">状态</span>
                <span className="fvw-chip is-active">全部状态</span>
                <span className="fvw-chip">可用</span>
                <span className="fvw-chip">部分核销</span>
                <span className="fvw-chip">已用完</span>
                <span className="fvw-spacer" />
                <button type="button" className="button" onClick={onReload}>
                  刷新
                </button>
              </div>
              <div className="fvw-table-scroll">
                <table className="compact-dense fvw-source-table" data-no-pager>
                  <thead>
                    <tr>
                      <th>原款号</th>
                      <th>来源</th>
                      <th>对方</th>
                      <th>原币金额</th>
                      <th>已核销</th>
                      <th>可用余额</th>
                      <th>状态</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td colSpan={7} className="fvw-empty-cell">
                        暂无原款（payment / payment_use_scope / payment_counterparty_line 0 行；原本地合成案例已移除；依赖 N45 收付款登记写端点）
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p className="compact-muted">
                原款来源分收付款 / 预收 / 预付款；双币核销须带支付币、债务币、本位币三口径。可用余额 = 原币金额 − 已核销占用 − 其他用途占用，须由有权来源独立读取，不按历史回执推算。
              </p>
            </section>

            <section className="compact-surface compact-stack" aria-label="债务选择">
              <div className="compact-head">
                <h3>选择需要核对的债务</h3>
                <span className="compact-count">共 {formatNumber(debtCount)} 条</span>
              </div>
              <div className="compact-row fvw-filters">
                <span className="fvw-filter-label">类型</span>
                <span className="fvw-chip is-active">全部类型</span>
                <span className="fvw-chip">应付账款</span>
                <span className="fvw-chip">应收</span>
                <span className="fvw-chip">员工款</span>
              </div>
              <div className="fvw-table-scroll">
                <table className="compact-dense fvw-debt-table" data-no-pager>
                  <thead>
                    <tr>
                      <th>债务号</th>
                      <th>类型</th>
                      <th>币种</th>
                      <th>未结金额</th>
                      <th>对方</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td colSpan={5} className="fvw-empty-cell">
                        暂无债务（trade_settlement 等债务来源表 0 行；原本地合成案例已移除；依赖 N43 结算债务行落库）
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p className="compact-muted">
                债务来自结算 / 应付 / 应收 / 员工应付款真实行；核销须同主体、同往来、同方向，不能因同金额自动关联。债务不是发票、付款计划或实际资金。
              </p>
            </section>
          </div>

          <div className="compact-stack fvw-right-col">
            <section className="compact-surface compact-stack" aria-label="核销分量">
              <div className="compact-head">
                <h3>核销分量</h3>
                <span className="compact-count">写端点未落库 · 仅展示口径</span>
              </div>
              <div className="fvw-form-grid">
                <label className="fvw-field">
                  <span>分配</span>
                  <input type="text" disabled placeholder="选中原款与债务后生成" />
                </label>
                <label className="fvw-field">
                  <span>原款</span>
                  <input type="text" disabled placeholder="原款号" />
                </label>
                <label className="fvw-field">
                  <span>债务</span>
                  <input type="text" disabled placeholder="债务号" />
                </label>
                <label className="fvw-field">
                  <span>核销金额</span>
                  <input type="text" disabled placeholder="不超可用余额与未结金额" />
                </label>
                <label className="fvw-field">
                  <span>支付币</span>
                  <select disabled>
                    <option>CNY</option>
                    <option>USD</option>
                  </select>
                </label>
                <label className="fvw-field">
                  <span>债务币</span>
                  <select disabled>
                    <option>CNY</option>
                    <option>USD</option>
                  </select>
                </label>
                <label className="fvw-field">
                  <span>本位币估值</span>
                  <input type="text" disabled placeholder="按原估值，不按今日汇率覆盖" />
                </label>
                <label className="fvw-field">
                  <span>用途</span>
                  <select disabled>
                    <option>结算核销</option>
                    <option>预付款冲抵</option>
                  </select>
                </label>
              </div>
              <div className="compact-row fvw-form-actions">
                <button type="button" className="button" disabled title="无真实原款与债务行，预检无对象可校验">
                  预检
                </button>
                <button type="button" className="button primary" disabled title="核销办理尚未开放，本页不生成分配结果">
                  提交核销
                </button>
              </div>
              <p className="compact-muted">
                反核销：不退款、不自动释放用途、受期间保护（N42）；原分配反核销须另走有界反核销，不更换原幂等键。
              </p>
            </section>

            <section className="compact-surface compact-stack" aria-label="结算底数只读对照">
              <div className="compact-head">
                <h3>结算底数只读对照</h3>
                <span className="compact-count">
                  {allocation
                    ? `结算单 ${formatNumber(settleHeaders)} 张 / 明细 ${formatNumber(settleLines)} 行`
                    : '读取中…'}
                </span>
              </div>
              <div className="fvw-table-scroll">
                <table className="compact-dense fvw-settle-table" data-no-pager>
                  <thead>
                    <tr>
                      <th>结算单号</th>
                      <th>客户</th>
                      <th>金额（元）</th>
                      <th>结算日期</th>
                    </tr>
                  </thead>
                  <tbody>
                    {settles.length > 0 ? (
                      settles.map((s) => (
                        <tr key={s.settleNo}>
                          <td>{s.settleNo}</td>
                          <td>{s.customerName || s.customerCode || '—'}</td>
                          <td className="fvw-num">{formatMoney(Number(s.amount))}</td>
                          <td>{(s.settleDate || '').slice(0, 10) || '—'}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={4} className="fvw-empty-cell">
                          {allocation ? '暂无结算单底数' : '正在读取结算底数…'}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              <p className="compact-muted">
                结算单来自 page/payment-allocation-reality 只读对照，不是已登记债务行（trade_settlement 0 行），不能直接充当可核债务。
              </p>
            </section>
          </div>
        </div>
      ) : null}

      {tab === 'alloc' ? (
        <>
          <section className="compact-surface compact-stack" aria-label="核销业务类别">
            <div className="compact-head">
              <h3>核销业务类别</h3>
              <span className="compact-count">5 个类别 · 每类记录均来自 payment_use_event / credit_offset（现 0 行）</span>
            </div>
            <div className="compact-row fvw-cat-row" role="tablist" aria-label="核销业务类别">
              {ALLOC_CATEGORIES.map((c) => (
                <button
                  key={c.key}
                  type="button"
                  role="tab"
                  aria-selected={category === c.key}
                  className={`fvw-chip${category === c.key ? ' is-active' : ''}`}
                  onClick={() => onCategoryChange(c.key)}
                >
                  {c.name}
                </button>
              ))}
            </div>
            <p className="fvw-rules">{activeCategory.scope}</p>
          </section>

          <div className="fvw-two-col">
            <section className="compact-surface compact-stack" aria-label="核销分配记录">
              <div className="compact-head">
                <h3>{activeCategory.name} · 分配记录</h3>
                <span className="compact-count">
                  {allocation
                    ? `共 0 条 · 已用核销 ${formatNumber(usesCount)} · 银行事件 ${formatNumber(allocation.summary.bankEvents)}`
                    : '读取中…'}
                </span>
              </div>
              <div className="fvw-table-scroll">
                <table className="compact-dense fvw-alloc-table" data-no-pager>
                  <thead>
                    <tr>
                      <th>分配号</th>
                      <th>原款</th>
                      <th>债务</th>
                      <th>核销金额</th>
                      <th>支付币</th>
                      <th>债务币</th>
                      <th>本位币估值</th>
                      <th>用途</th>
                      <th>状态</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td colSpan={9} className="fvw-empty-cell">
                        暂无{activeCategory.name}分配记录（{activeCategory.gap}）
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p className="compact-muted">
                每笔分配应保原款、债务、支付币金额、债务币金额、本位币估值、用途、汇兑差额与有效日期；当前无任何分配行，不伪造核销结果。
              </p>
            </section>

            <div className="compact-stack fvw-right-col">
              <section className="compact-surface compact-stack" aria-label="核销待办">
                <div className="compact-head">
                  <h3>待办</h3>
                  <span className="compact-count">按真实表计数 · 全部 0</span>
                </div>
                <dl className="fvw-facts">
                  <dt>待核原款</dt>
                  <dd>0 条（payment 0 行）</dd>
                  <dt>待批准</dt>
                  <dd>0 条（无待核销申请）</dd>
                  <dt>待核对</dt>
                  <dd>0 条（对账岗位无待核分配）</dd>
                  <dt>缺证补证</dt>
                  <dd>0 条（payment_use_event 0 行）</dd>
                </dl>
              </section>

              <section className="compact-surface compact-stack" aria-label="核销与反核销动作">
                <div className="compact-head">
                  <h3>核销与反核销</h3>
                  <span className="compact-count">2 个人工主身份 · 该办理尚未开放</span>
                </div>
                <div className="compact-row fvw-form-actions">
                  <button type="button" className="button primary" disabled title="核销办理尚未开放，本页不生成分配结果">
                    提交核销
                  </button>
                  <button type="button" className="button" disabled title="反核销办理尚未开放，本页不生成撤销结果">
                    有界反核销
                  </button>
                  <button type="button" className="button" disabled title="无原款用途事件，补证入口禁用">
                    补关联单据
                  </button>
                </div>
                <ul className="fvw-list">
                  <li>核销（payment.allocate）与有界反核销（payment.cancelAllocation）为人工主身份。</li>
                  <li>超可用余额或超未结金额须由服务端拒绝；反核销不退款、不自动释放用途、受期间保护（N42）。</li>
                  <li>原核销尝试结果未知时：先查原回执，未查到不授权重做，不更换幂等键。</li>
                </ul>
              </section>
            </div>
          </div>
        </>
      ) : null}

      {tab === 'fx' ? (
        <>
          <div className="fvw-two-col">
            <section className="compact-surface compact-stack" aria-label="双币对账">
              <div className="compact-head">
                <h3>双币对账 · 汇兑差额</h3>
                <span className="compact-count">
                  {reality ? `debt_valuation_snapshot / debt_valuation_evidence 各 ${formatNumber(0)} 行` : '读取中…'}
                </span>
              </div>
              <div className="fvw-table-scroll">
                <table className="compact-dense fvw-fx-table" data-no-pager>
                  <thead>
                    <tr>
                      <th>债务号</th>
                      <th>债务币金额</th>
                      <th>支付币金额</th>
                      <th>本位币估值</th>
                      <th>汇兑差额</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td colSpan={5} className="fvw-empty-cell">
                        暂无对账记录（debt_valuation_snapshot / debt_valuation_evidence 0 行；无核销分配即无估值快照与汇兑差额）
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <dl className="fvw-facts">
                <dt>支付币口径</dt>
                <dd>按实际支付原币记录支付币使用量，不折算后回写原币。</dd>
                <dt>债务币口径</dt>
                <dd>按债务原币核销未结金额，同币种即支付币 = 债务币。</dd>
                <dt>本位币口径</dt>
                <dd>两份原估值分别保留（支付账面本位 / 债务账面本位），不按今日汇率覆盖。</dd>
                <dt>汇兑差额</dt>
                <dd>本位币口径下支付与债务估值之差，方向依原受准政策，非现金到账。</dd>
              </dl>
            </section>

            <div className="compact-stack fvw-right-col">
              <section className="compact-surface compact-stack" aria-label="老库外币流水对照">
                <div className="compact-head">
                  <h3>老库外币流水只读对照</h3>
                  <span className="compact-count">
                    {receipts ? `外币流水 ${formatNumber(fxReceiptTotal)} 条 · hkhl 只读` : '读取中…'}
                  </span>
                </div>
                <div className="fvw-table-scroll">
                  <table className="compact-dense fvw-rx-table" data-no-pager>
                    <thead>
                      <tr>
                        <th>流水号</th>
                        <th>客户码</th>
                        <th>金额</th>
                        <th>汇率</th>
                      </tr>
                    </thead>
                    <tbody>
                      {receipts && receipts.items.length > 0 ? (
                        receipts.items.map((r) => (
                          <tr key={r.id}>
                            <td>{r.id}</td>
                            <td>{String(r['khdm'] ?? '—')}</td>
                            <td className="fvw-num">{formatNumber(Number(r['je'] ?? 0))}</td>
                            <td>{String(r['hl'] ?? '1')}</td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={4} className="fvw-empty-cell">
                            {receipts ? '暂无外币流水（老库 hkhl 汇率全为 1，无外币收付）' : '正在读取老库外币流水…'}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
                <p className="compact-muted">
                  {receipts?.note ||
                    '现有数据 hkhl 汇率实测 100% 为 1（1,601/1,601），无外币流水；跨币核销为新增能力。'}
                </p>
              </section>

              <section className="compact-surface compact-stack" aria-label="老库应收候选只读对照">
                <div className="compact-head">
                  <h3>应收余额候选只读对照</h3>
                  <span className="compact-count">
                    {candidates
                      ? `共 ${formatNumber(candidateTotal)} 户 · 未结余额全 0`
                      : '读取中…'}
                  </span>
                </div>
                <div className="compact-row fvw-filters">
                  <label className="fvw-field-inline fvw-kw">
                    <span>客户码</span>
                    <input
                      type="text"
                      value={candidateKeyword}
                      onChange={(e) => onCandidateKeywordChange(e.target.value)}
                      placeholder="如 34 / XD001"
                      aria-label="应收候选客户码"
                    />
                  </label>
                  {candidateKeyword ? (
                    <button type="button" className="button" onClick={() => onCandidateKeywordChange('')}>
                      清除筛选
                    </button>
                  ) : null}
                </div>
                <div className="fvw-table-scroll">
                  <table className="compact-dense fvw-cand-table" data-no-pager>
                    <thead>
                      <tr>
                        <th>客户码</th>
                        <th>期初余额</th>
                        <th>未结余额</th>
                        <th>币种</th>
                      </tr>
                    </thead>
                    <tbody>
                      {candidateItems.length > 0 ? (
                        candidateItems.map((c) => (
                          <tr key={c.id}>
                            <td>{c.customerCode || c.id}</td>
                            <td className="fvw-num">{formatMoney(c.openingBalance)}</td>
                            <td className="fvw-num">{formatMoney(c.unsettledBalance)}</td>
                            <td>{c.currency || 'CNY'}</td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={4} className="fvw-empty-cell">
                            {candidateLoading
                              ? '正在读取应收余额候选…'
                              : candidates
                                ? '没有符合条件的客户（按客户码筛选）'
                                : '正在读取应收余额候选…'}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
                {candidates && candidateTotal > CANDIDATE_PAGE_SIZE ? (
                  <Pager
                    page={candidatePage}
                    pages={candidatePages(candidateTotal)}
                    onChange={onCandidatePageChange}
                    total={candidateTotal}
                    unit="户"
                    size={CANDIDATE_PAGE_SIZE}
                    label="应收候选分页"
                  />
                ) : null}
                <p className="compact-muted">
                  数据来自老库应付款期初 yfkqcye 只读对照：未结余额（wjsye）全为 0、币种 CNY，不能充当新债务行；真实债务行待 N43 结算债务落库后再核销。
                </p>
              </section>
            </div>
          </div>

          <section className="compact-surface compact-stack" aria-label="真口径边界">
            <div className="compact-head">
              <h3>真口径边界（finance-reality-summary）</h3>
              <span className="compact-count">资金与债务核销前置：N45 收付款登记 + N43 结算债务行</span>
            </div>
            <div className="compact-row fvw-summary-row">
              <span className="fvw-sum-chip">资金计划 {formatNumber(planCount)}</span>
              <span className="fvw-sum-chip">资金流水 {formatNumber(cashCount)}</span>
              <span className="fvw-sum-chip">收付款 {formatNumber(paymentsCount)}</span>
              <span className="fvw-sum-chip">客户 {formatNumber(customersCount)}</span>
              <span className="fvw-sum-chip">老库回款 {formatNumber(legacyReceipts)}（对照）</span>
              <span className="fvw-sum-chip">老库订单付款 {formatNumber(legacyPayRows)}（对照）</span>
            </div>
            <p className="compact-muted">{reality?.note || '资金计划、资金流水、付款在本库都没有业务记录，页面只如实显示空态并说明缺少哪张表。'}</p>
          </section>
        </>
      ) : null}

      {drawerOpen ? (
        <aside className="compact-drawer fvw-drawer" aria-label="口径与来源">
          <header>
            <strong>口径与来源</strong>
            <button type="button" className="button" onClick={() => onDrawerOpenChange(false)}>
              关闭
            </button>
          </header>
          <div className="compact-stack">
            <section>
              <h4>真实来源与当前计数</h4>
              <ul className="fvw-list">
                <li>
                  资金真口径（GET /api/tnet/page/finance-reality-summary）：资金计划 {formatNumber(planCount)} / 资金流水{' '}
                  {formatNumber(cashCount)} / 收付款 {formatNumber(paymentsCount)} / 客户 {formatNumber(customersCount)} / 领料单{' '}
                  {formatNumber(reality?.summary.requisitions ?? null)}。
                </li>
                <li>
                  收付与核销底数（GET /api/tnet/page/payment-allocation-reality）：payment {formatNumber(paymentsCount)} / 已用核销{' '}
                  {formatNumber(usesCount)} / 银行事件 {formatNumber(allocation?.summary.bankEvents ?? null)}；结算单{' '}
                  {formatNumber(settleHeaders)} 张 / 明细 {formatNumber(settleLines)} 行。
                </li>
                <li>
                  老库外币流水（GET /api/tnet/page/foreignCurrencyMatch/receipts）：{formatNumber(fxReceiptTotal)} 条；应收候选（GET
                  /api/tnet/page/foreignCurrencyMatch/candidates）：{formatNumber(candidateTotal)} 户（未结余额全 0）。
                </li>
                <li>
                  老库回款/订单付款底数（GET /api/tnet/page/sales-settlement-summary）：回款 {formatNumber(legacyReceipts)} / 订单付款{' '}
                  {formatNumber(legacyPayRows)}（只读对照）。
                </li>
                <li>
                  写端点现状：payment / payment_use_scope / payment_use_event / credit_offset / debt_valuation_snapshot /
                  debt_valuation_evidence / tax_debt_allocation / trade_settlement 全 0 行，服务端无核销与反核销写端点；核销/反核销落库另立卡。
                </li>
              </ul>
            </section>

            <section>
              <h4>3 步办理路线（责任岗）</h4>
              <ul className="fvw-list">
                {FINANCE_STEPS.map((s) => (
                  <li key={s.no}>
                    0{s.no} {s.label}（{s.owner}）：{s.desc}
                  </li>
                ))}
              </ul>
            </section>

            <section>
              <h4>5 类核销业务类别与缺口</h4>
              <ul className="fvw-list">
                {ALLOC_CATEGORIES.map((c) => (
                  <li key={c.key}>
                    {c.name}：{c.scope}（当前：{c.gap}）
                  </li>
                ))}
              </ul>
            </section>

            <section>
              <h4>动作与落库边界</h4>
              <ul className="fvw-list">
                {FINANCE_ACTIONS.map((a) => (
                  <li key={a.key}>
                    {a.name}：{a.hint}
                  </li>
                ))}
              </ul>
              <p className="compact-muted">
                全部写动作须服务端校验（幂等键 + 版本 CAS + 岗位权限）并同事务写事件与回执；当前写端点未建，页面全部禁用并保留口径，不产生半成品。
              </p>
            </section>

            <section>
              <h4>未知回执与缺源</h4>
              <ul className="fvw-list">
                <li>原核销尝试结果未知：先查原回执，未查到不授权重做，不更换幂等键。</li>
                <li>缺源不填 0：原款可用余额、债务未结金额、两份原估值任一缺失时不推断、不按今日汇率覆盖。</li>
                <li>反核销不等退款、不自动释放用途，受期间保护（N42）与原批准约束。</li>
                <li>跨页口径：实际支付登记、退款、资金计划、票据准入归 N45；本页只做核销、有界反核销与双币对账。</li>
              </ul>
            </section>

            <section>
              <h4>老库只读对照底数</h4>
              <ul className="fvw-list">
                <li>资金流水 hkhl 1,601 条（汇率全为 1，无外币流水）；回款承兑明细 hkhlHonourDet {formatNumber(settlement?.summary.receiptHonours ?? null)} 条。</li>
                <li>订单付款明细 orderPayDet {formatNumber(legacyPayRows)} 条；应付款期初 yfkqcye 90 户（未结余额全 0）。</li>
                <li>老库数据只读对照，不改老库、不冒充新表业务数据。</li>
              </ul>
            </section>
          </div>
        </aside>
      ) : null}
    </div>
  );
}
