import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection } from '../../../components/ProtoLayout.js';

export interface FinanceWalkthroughItem {
  id: string;
  title: string;
  amount: number;
  currency: string;
  status: 'pending' | 'approved' | 'rejected';
  submittedBy: string;
  submittedAt: string;
}

export interface FinanceWalkthroughSummary {
  totalAmount: number;
  pendingCount: number;
  approvedCount: number;
  rejectedCount: number;
}

export interface FinanceWalkthroughResponse {
  items: FinanceWalkthroughItem[];
  summary: FinanceWalkthroughSummary;
  /** P10/F33：库内流水总数（原文案写死 1,601）；拿不到为 null，页面显示「—」 */
  total?: number | null;
}

export interface ReviewFinanceWalkthroughApi {
  fetchWalkthrough(): Promise<FinanceWalkthroughResponse>;
  approve(id: string): Promise<FinanceWalkthroughItem>;
  reject(id: string): Promise<FinanceWalkthroughItem>;
}

export type ReviewFinanceWalkthroughErrorCode =
  | 'INVALID_ID'
  | 'ALREADY_DECIDED'
  | 'NETWORK_ERROR';

export class ReviewFinanceWalkthroughError extends Error {
  public readonly code: ReviewFinanceWalkthroughErrorCode;

  constructor(code: ReviewFinanceWalkthroughErrorCode, message: string) {
    super(message);
    this.name = 'ReviewFinanceWalkthroughError';
    this.code = code;
  }
}

const ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

export function validateItemId(id: unknown): string {
  if (typeof id !== 'string' || !ID_PATTERN.test(id)) {
    throw new ReviewFinanceWalkthroughError('INVALID_ID', 'invalid walkthrough item id');
  }
  return id;
}

export function computeSummary(items: FinanceWalkthroughItem[]): FinanceWalkthroughSummary {
  let totalAmount = 0;
  let pendingCount = 0;
  let approvedCount = 0;
  let rejectedCount = 0;
  for (const item of items) {
    totalAmount += item.amount;
    if (item.status === 'pending') pendingCount += 1;
    else if (item.status === 'approved') approvedCount += 1;
    else rejectedCount += 1;
  }
  return { totalAmount, pendingCount, approvedCount, rejectedCount };
}

/**
 * 页面入参：可直接给业务 api，也可只给 http 客户端 / baseUrl。
 * 路由层统一注入的是 get/post 客户端（没有 fetchWalkthrough），
 * 直接当 api 用会得到 `api.fetchWalkthrough is not a function`，页面永远打不开。
 */
function formatMoney(amount: number, currency: string): string {
  const value = amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return currency === 'CNY' ? `¥${value}` : `${value} ${currency}`;
}

const STATUS_LABEL: Record<'pending' | 'approved' | 'rejected', string> = {
  pending: '待审批',
  approved: '已通过',
  rejected: '已驳回',
};

export interface ReviewFinanceWalkthroughProps {
  api?: ReviewFinanceWalkthroughApi;
  client?: unknown;
  http?: unknown;
  baseUrl?: string;
}

export function ReviewFinanceWalkthrough(props: ReviewFinanceWalkthroughProps): JSX.Element {
  const api = React.useMemo<ReviewFinanceWalkthroughApi>(() => {
    if (props.api && typeof props.api.fetchWalkthrough === 'function') {
      return props.api;
    }
    return createHttpReviewFinanceWalkthroughApi({ baseUrl: props.baseUrl ?? '' });
  }, [props.api, props.baseUrl]);
  const [items, setItems] = useState<FinanceWalkthroughItem[]>([]);
  const [total, setTotal] = useState<number | null>(null);
  const [summaryState, setSummaryState] = useState<FinanceWalkthroughSummary | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.fetchWalkthrough();
      setItems(response.items);
      setTotal(typeof response.total === 'number' ? response.total : null);
      // 服务端给全量口径 summary（不随分页收窄）就用它；否则按当前 items 计算
      setSummaryState(response.summary ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'failed to load walkthrough');
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    void load();
  }, [load]);

  const summary = useMemo<FinanceWalkthroughSummary>(
    () => summaryState ?? computeSummary(items),
    [summaryState, items],
  );

  const decide = useCallback(
    async (id: string, action: 'approve' | 'reject'): Promise<void> => {
      let safeId: string;
      try {
        safeId = validateItemId(id);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'invalid id');
        return;
      }
      const current = items.find((it) => it.id === safeId);
      if (!current) {
        setError('item not found');
        return;
      }
      if (current.status !== 'pending') {
        setError(new ReviewFinanceWalkthroughError('ALREADY_DECIDED', 'item already decided').message);
        return;
      }
      setBusyId(safeId);
      setError(null);
      try {
        const updated = action === 'approve' ? await api.approve(safeId) : await api.reject(safeId);
        setItems((prev) => prev.map((it) => (it.id === updated.id ? updated : it)));
      } catch (err) {
        setError(err instanceof Error ? err.message : 'decision failed');
      } finally {
        setBusyId(null);
      }
    },
    [api, items],
  );

  return (
    <div className="review-finance-walkthrough" data-testid="review-finance-walkthrough">
      <ProtoPage
        eyebrow="FIN-03 / 资金流水与核销"
        title="资金流水审批（财务走查）"
        hint={
          <>
            数据口径：<code>资金流水</code> 资金流水 {total !== null ? total.toLocaleString('zh-CN') : '—'} 条真实数据（列表取最近 {items.length || '—'} 条，汇总为全量口径）；
            现有数据 <code>审核状态</code> 全 '00' 且无字典，审批通过 / 驳回是<strong>新能力</strong>，记录在新台账
            （<code>financeWalkthroughDecision</code>），不回写现有数据快照；摘要实测仅 34% 有值，空则显示「（无摘要）」。
          </>
        }
        tabs={[
          { label: '税票登记与期间审核', path: '/finance/invoicing' },
          { label: '资金流水审批（本步骤）', path: '/finance/review-walkthrough', current: true },
          { label: '资金收付任务', path: '/finance/task-route' },
          { label: '客户结算与授信', path: '/finance/customer-credit' },
        ]}
        stepLabel={{ title: '财务链', note: '债 → 票 → 钱 → 核销 → 关账' }}
        steps={[
          { title: '发货产生债', owner: '销售 / 发货', state: 'done' },
          { title: '开票产生票', owner: '财务 / 开票', state: 'done' },
          { title: '到账产生钱', owner: '财务 / 出纳', state: 'done' },
          { title: '核销连起来', owner: '财务 / 会计', state: 'current' },
          { title: '期间关账', owner: '财务' },
        ]}
      >

        <ProtoSection title="本次走查余额" bleed={false} meta="三个数独立读取">
      <div className="review-finance-walkthrough__summary" data-testid="summary">
        <span data-testid="summary-total">合计：{formatMoney(summary.totalAmount, 'CNY')}</span>
        <span data-testid="summary-pending">待处理：{summary.pendingCount}</span>
        <span data-testid="summary-approved">已通过：{summary.approvedCount}</span>
        <span data-testid="summary-rejected">已驳回：{summary.rejectedCount}</span>
      </div>
        </ProtoSection>

      {error !== null ? (
        <p className="review-finance-walkthrough__error" role="alert" data-testid="error">
          {error}
        </p>
      ) : null}

      {loading ? (
        <p data-testid="loading">加载中…</p>
      ) : (
        <ProtoSection
          title="资金流水清单"
          meta={`最近 ${items.length || '—'} 条 · 审批只写新台账`}
          lead={
            <>
              三个余额<strong>分开算，不是互相减出来的</strong>；先核余额，再准备核销单——反了就是先写结论再找证据。
              核销最忌差额挂账不处理，挂着的部分下次对账还得再找一遍。
            </>
          }
          aside={
            <>
              <small>下一步</small>
              <strong>把核销连到票</strong>
              <p>审批只留痕，不回写现有数据快照；核销要能回答「这笔钱到了，够核几张发票」。</p>
              <a className="button" href="#/finance/task-route">看资金任务</a>
            </>
          }
        >
        <div className="table-scroll">
        <table className="review-finance-walkthrough__table">
          <thead>
            <tr>
              <th>标题</th>
              <th className="number">金额</th>
              <th>提交人</th>
              <th>提交时间</th>
              <th>状态</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id} data-testid={`row-${item.id}`}>
                <td>{item.title}</td>
                <td className="number">{formatMoney(item.amount, item.currency)}</td>
                <td>{item.submittedBy}</td>
                <td>{item.submittedAt}</td>
                <td>{STATUS_LABEL[item.status]}</td>
                <td>
                  <button
                    type="button"
                    disabled={item.status !== 'pending' || busyId === item.id}
                    onClick={() => void decide(item.id, 'approve')}
                  >
                    通过
                  </button>
                  <button
                    type="button"
                    disabled={item.status !== 'pending' || busyId === item.id}
                    onClick={() => void decide(item.id, 'reject')}
                  >
                    驳回
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
        </ProtoSection>
      )}
      </ProtoPage>
    </div>
  );
}

export default ReviewFinanceWalkthrough;

// ── 真服务接线（T4，2026-12-02：GET page/financeWalkthrough + POST …/decision）──
// 形状做「有 code 按信封、无 code 视为 data」加法兼容。
export interface HttpReviewFinanceWalkthroughApiOptions {
  baseUrl: string;
  fetchImpl?: typeof fetch;
}

export function createHttpReviewFinanceWalkthroughApi(
  options: HttpReviewFinanceWalkthroughApiOptions,
): ReviewFinanceWalkthroughApi {
  const fetchImpl = options.fetchImpl ?? fetch;
  const baseUrl = options.baseUrl.replace(/\/+$/, '');

  async function call(path: string, init?: RequestInit): Promise<unknown> {
    let res: Response;
    try { res = await fetchImpl(`${baseUrl}${path}`, init); }
    catch (err) { throw new Error(`网络请求失败：${err instanceof Error ? err.message : String(err)}`); }
    let body: unknown;
    try { body = await res.json(); } catch { throw new Error('响应不是合法 JSON'); }
    const o = (body ?? {}) as Record<string, unknown>;
    if (typeof o.code === 'number') {
      if (o.code !== 0) throw new Error(String(o.message ?? `业务错误码 ${o.code}`));
      return o.data;
    }
    if (!res.ok) throw new Error(String(o.message ?? `服务端错误：HTTP ${res.status}`));
    return body;
  }

  const toItem = (r: unknown): FinanceWalkthroughItem => {
    const o = (r ?? {}) as Record<string, unknown>;
    const status = String(o.status ?? 'pending');
    return {
      id: String(o.id ?? ''),
      title: String(o.title ?? ''),
      amount: typeof o.amount === 'number' ? o.amount : Number(o.amount ?? 0),
      currency: String(o.currency ?? 'CNY'),
      status: status === 'approved' || status === 'rejected' ? status : 'pending',
      submittedBy: String(o.submittedBy ?? ''),
      submittedAt: String(o.submittedAt ?? ''),
    };
  };

  async function decide(id: string, decision: 'approved' | 'rejected'): Promise<FinanceWalkthroughItem> {
    validateItemId(id);
    const raw = await call(`/api/tnet/page/financeWalkthrough/${encodeURIComponent(id)}/decision`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ decision }),
    });
    return toItem(raw);
  }

  return {
    async fetchWalkthrough(): Promise<FinanceWalkthroughResponse> {
      const raw = await call('/api/tnet/page/financeWalkthrough?page=1&pageSize=200');
      const o = (raw ?? {}) as { items?: unknown[]; summary?: Record<string, unknown>; total?: number | null };
      const items = Array.isArray(o.items) ? o.items.map(toItem) : [];
      const s = o.summary;
      const summary: FinanceWalkthroughSummary | undefined = s
        ? {
            totalAmount: Number(s.totalAmount ?? 0),
            pendingCount: Number(s.pendingCount ?? 0),
            approvedCount: Number(s.approvedCount ?? 0),
            rejectedCount: Number(s.rejectedCount ?? 0),
          }
        : undefined;
      return { items, summary: summary ?? computeSummary(items), total: typeof o.total === 'number' ? o.total : null };
    },
    approve: (id: string) => decide(id, 'approved'),
    reject: (id: string) => decide(id, 'rejected'),
  };
}
