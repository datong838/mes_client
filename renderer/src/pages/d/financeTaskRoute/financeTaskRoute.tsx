import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection } from '../../../components/ProtoLayout.js';

export type FinanceTaskStatus = 'pending' | 'processing' | 'done' | 'rejected';

export interface FinanceTaskRouteItem {
  id: string;
  taskNo: string;
  direction: 'receipt' | 'payment';
  counterparty: string;
  amount: number;
  currency: string;
  status: FinanceTaskStatus;
  // 服务端（hkhl 真实流水）没有"到期日"字段——发生日 occurredOn ≠ 到期日，
  // 不硬映射；null 时页面显示「—」（接线台账口径：无数据源不编造）。
  dueDate: string | null;
  writeOffRef?: string;
  remark?: string;
}

export interface FinanceTaskRouteListResult {
  items: FinanceTaskRouteItem[];
  total: number;
  page: number;
  pageSize: number;
}

export interface FinanceTaskRouteQuery {
  keyword?: string;
  status?: FinanceTaskStatus | 'all';
  direction?: 'receipt' | 'payment' | 'all';
  page?: number;
  pageSize?: number;
}

export interface FinanceTaskRouteApi {
  list(query: FinanceTaskRouteQuery): Promise<FinanceTaskRouteListResult>;
  writeOff(id: string, writeOffRef: string): Promise<FinanceTaskRouteItem>;
}

export type FinanceTaskRouteErrorCode =
  | 'INVALID_QUERY'
  | 'INVALID_WRITE_OFF'
  | 'DUPLICATE_WRITE_OFF'
  | 'NOT_FOUND'
  | 'NETWORK_ERROR';

export class FinanceTaskRouteError extends Error {
  readonly code: FinanceTaskRouteErrorCode;

  constructor(code: FinanceTaskRouteErrorCode, message: string) {
    super(message);
    this.name = 'FinanceTaskRouteError';
    this.code = code;
  }
}

export const FINANCE_TASK_STATUS_LABEL: Record<FinanceTaskStatus, string> = {
  pending: '待处理',
  processing: '处理中',
  done: '已核销',
  rejected: '已驳回',
};

export const FINANCE_TASK_DIRECTION_LABEL: Record<'receipt' | 'payment', string> = {
  receipt: '收款',
  payment: '付款',
};

const DEFAULT_PAGE_SIZE = 20;

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

export function validateQuery(query: FinanceTaskRouteQuery): FinanceTaskRouteQuery {
  const page = query.page ?? 1;
  const pageSize = query.pageSize ?? DEFAULT_PAGE_SIZE;
  if (!Number.isInteger(page) || page < 1) {
    throw new FinanceTaskRouteError('INVALID_QUERY', 'page 必须为正整数');
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 200) {
    throw new FinanceTaskRouteError('INVALID_QUERY', 'pageSize 必须在 1-200 之间');
  }
  if (query.status !== undefined && !['all', 'pending', 'processing', 'done', 'rejected'].includes(query.status)) {
    throw new FinanceTaskRouteError('INVALID_QUERY', 'status 非法');
  }
  if (query.direction !== undefined && !['all', 'receipt', 'payment'].includes(query.direction)) {
    throw new FinanceTaskRouteError('INVALID_QUERY', 'direction 非法');
  }
  return {
    keyword: isNonEmptyString(query.keyword) ? query.keyword.trim() : undefined,
    status: query.status ?? 'all',
    direction: query.direction ?? 'all',
    page,
    pageSize,
  };
}

export function validateWriteOff(id: string, writeOffRef: string): { id: string; writeOffRef: string } {
  if (!isNonEmptyString(id)) {
    throw new FinanceTaskRouteError('INVALID_WRITE_OFF', '任务 ID 不能为空');
  }
  if (!isNonEmptyString(writeOffRef)) {
    throw new FinanceTaskRouteError('INVALID_WRITE_OFF', '核销单号不能为空');
  }
  return { id: id.trim(), writeOffRef: writeOffRef.trim() };
}

export function formatAmount(amount: number, currency: string): string {
  if (!Number.isFinite(amount)) {
    return '-';
  }
  const fixed = amount.toFixed(2);
  return `${currency} ${fixed}`;
}

export interface FinanceTaskRoutePageProps {
  api: FinanceTaskRouteApi;
}

export function FinanceTaskRoutePage({ api }: FinanceTaskRoutePageProps): JSX.Element {
  const [keyword, setKeyword] = useState('');
  const [status, setStatus] = useState<FinanceTaskStatus | 'all'>('all');
  const [direction, setDirection] = useState<'receipt' | 'payment' | 'all'>('all');
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<FinanceTaskRouteItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [writeOffTarget, setWriteOffTarget] = useState<FinanceTaskRouteItem | null>(null);
  const [writeOffRef, setWriteOffRef] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const pageSize = DEFAULT_PAGE_SIZE;

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const query = validateQuery({ keyword, status, direction, page, pageSize });
      const result = await api.list(query);
      setItems(result.items);
      setTotal(result.total);
    } catch (err) {
      const message = err instanceof FinanceTaskRouteError ? err.message : '加载资金收付任务失败';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [api, keyword, status, direction, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalPages = useMemo(() => Math.max(1, Math.ceil(total / pageSize)), [total]);

  const openWriteOff = useCallback((item: FinanceTaskRouteItem) => {
    if (item.status === 'done') {
      setError('该任务已完成核销，不能重复提交');
      return;
    }
    setWriteOffTarget(item);
    setWriteOffRef(item.writeOffRef ?? '');
    setError(null);
  }, []);

  const submitWriteOff = useCallback(async () => {
    if (!writeOffTarget) {
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const payload = validateWriteOff(writeOffTarget.id, writeOffRef);
      const updated = await api.writeOff(payload.id, payload.writeOffRef);
      setItems((prev) => prev.map((it) => (it.id === updated.id ? updated : it)));
      setWriteOffTarget(null);
      setWriteOffRef('');
    } catch (err) {
      const message = err instanceof FinanceTaskRouteError ? err.message : '核销提交失败';
      setError(message);
    } finally {
      setSubmitting(false);
    }
  }, [api, writeOffTarget, writeOffRef]);

  return (
    <div className="finance-task-route-page" data-testid="finance-task-route-page">
      <ProtoPage
        eyebrow="FIN-04 / 实际收付与核销"
        title="资金收付与核销跟进"
        hint={<>跟踪资金收付任务，完成核销登记与跟进。<strong>确认已发生，再登记</strong>：先有银行动作（回单 / 流水），才有系统记录；本页不是指令银行付款的地方。</>}
        tabs={[
          { label: '税票登记与期间审核', path: '/finance/invoicing' },
          { label: '资金流水审批', path: '/finance/review-walkthrough' },
          { label: '资金收付任务（本步骤）', path: '/finance/task-route', current: true },
          { label: '客户结算与授信', path: '/finance/customer-credit' },
        ]}
        stepLabel={{ title: '财务链', note: '债 → 票 → 钱 → 核销 → 关账' }}
        steps={[
          { title: '发货产生债', owner: '销售 / 发货', state: 'done' },
          { title: '开票产生票', owner: '财务 / 开票', state: 'done' },
          { title: '到账产生钱', owner: '财务 / 出纳', state: 'current' },
          { title: '核销连起来', owner: '财务 / 会计' },
          { title: '期间关账', owner: '财务' },
        ]}
      >
        <ProtoSection title="按任务号 / 往来单位筛选" bleed={false} meta="收付任务台账">
      <section className="finance-task-route-filters" aria-label="筛选条件">
        <input
          type="text"
          placeholder="任务号 / 往来单位"
          value={keyword}
          onChange={(e) => {
            setKeyword(e.target.value);
            setPage(1);
          }}
          aria-label="关键字"
        />
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as FinanceTaskStatus | 'all');
            setPage(1);
          }}
          aria-label="状态"
        >
          <option value="all">全部状态</option>
          <option value="pending">待处理</option>
          <option value="processing">处理中</option>
          <option value="done">已核销</option>
          <option value="rejected">已驳回</option>
        </select>
        <select
          value={direction}
          onChange={(e) => {
            setDirection(e.target.value as 'receipt' | 'payment' | 'all');
            setPage(1);
          }}
          aria-label="收付方向"
        >
          <option value="all">全部方向</option>
          <option value="receipt">收款</option>
          <option value="payment">付款</option>
        </select>
        <button type="button" onClick={() => void load()} disabled={loading}>
          {loading ? '加载中…' : '刷新'}
        </button>
      </section>
        </ProtoSection>

      {error ? (
        <div className="finance-task-route-error" role="alert">
          {error}
        </div>
      ) : null}

      <ProtoSection
        title="资金任务清单"
        meta={`共 ${total} 条 · 第 ${page} / ${totalPages} 页`}
        lead={<>账户、金额、成功行三样要对上；付款被退回要登记退回，<strong>不能删原记录</strong>——删了这笔钱就消失了。</>}
        aside={
          <>
            <small>下一步</small>
            <strong>核销要连到票</strong>
            <p>本页只跟任务状态；审批留痕在资金流水审批页。开票不等于收钱，收钱也不等于核销。</p>
            <a className="button" href="#/finance/review-walkthrough">看资金流水审批</a>
          </>
        }
      >
      <div className="table-scroll">
      <table className="finance-task-route-table">
        <thead>
          <tr>
            <th>任务号</th>
            <th>方向</th>
            <th>往来单位</th>
            <th>金额</th>
            <th>到期日（现有数据没有）</th>
            <th>状态</th>
            <th>核销单号</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          {items.length === 0 && !loading ? (
            <tr>
              <td colSpan={8} className="finance-task-route-empty">
                暂无资金收付任务
              </td>
            </tr>
          ) : null}
          {items.map((item) => (
            <tr key={item.id} data-testid={`finance-task-row-${item.id}`}>
              <td>{item.taskNo}</td>
              <td>{FINANCE_TASK_DIRECTION_LABEL[item.direction]}</td>
              <td>{item.counterparty}</td>
              <td>{formatAmount(item.amount, item.currency)}</td>
              <td>{item.dueDate ?? '—'}</td>
              <td>{FINANCE_TASK_STATUS_LABEL[item.status]}</td>
              <td>{item.writeOffRef ?? '-'}</td>
              <td>
                <button
                  type="button"
                  onClick={() => openWriteOff(item)}
                  disabled={item.status === 'done'}
                >
                  {item.status === 'done' ? '已核销' : '核销'}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>

      <footer className="finance-task-route-pager">
        <button type="button" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1 || loading}>
          上一页
        </button>
        <span>
          第 {page} / {totalPages} 页，共 {total} 条
        </span>
        <button
          type="button"
          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          disabled={page >= totalPages || loading}
        >
          下一页
        </button>
      </footer>

      {writeOffTarget ? (
        <div className="finance-task-route-dialog" role="dialog" aria-label="核销登记">
          <h2>核销登记 - {writeOffTarget.taskNo}</h2>
          <label>
            核销单号
            <input
              type="text"
              value={writeOffRef}
              onChange={(e) => setWriteOffRef(e.target.value)}
              aria-label="核销单号"
            />
          </label>
          <div className="finance-task-route-dialog-actions">
            <button type="button" onClick={() => void submitWriteOff()} disabled={submitting}>
              {submitting ? '提交中…' : '提交核销'}
            </button>
            <button
              type="button"
              onClick={() => {
                setWriteOffTarget(null);
                setWriteOffRef('');
              }}
              disabled={submitting}
            >
              取消
            </button>
          </div>
        </div>
      ) : null}
      </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default FinanceTaskRoutePage;

// ── 真服务接线（M4-映射台账：GET /api/tnet/page/financeTaskRoute）──────────────
// 字段映射（接线台账 2026-12-02）：
//   direction：服务端 receive/pay → 页面 receipt/payment（同语义归一）
//   counterparty ← customerCode（服务端只有客户编码，无中文名 → 原样显示编码并加 title）
//   dueDate ← null（发生日 occurredOn ≠ 到期日，不硬映射，页面显示「—」）
//   remark ← statusNote
// writeOff：服务端**没有核销接口**（只有 POST …/{}/status 状态流转，语义不同），
//   这里诚实报未实现，不拿状态流转冒充核销。
export interface HttpFinanceTaskRouteApiOptions {
  baseUrl: string;
  fetchImpl?: typeof fetch;
}

export function createHttpFinanceTaskRouteApi(
  options: HttpFinanceTaskRouteApiOptions,
): FinanceTaskRouteApi {
  const fetchImpl = options.fetchImpl ?? fetch;
  const baseUrl = options.baseUrl.replace(/\/+$/, '');

  async function getJson(path: string, init?: RequestInit): Promise<unknown> {
    let res: Response;
    try { res = await fetchImpl(`${baseUrl}${path}`, init); } catch (err) {
      throw new Error(`网络请求失败：${err instanceof Error ? err.message : String(err)}`);
    }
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

  return {
    async list(query: FinanceTaskRouteQuery): Promise<FinanceTaskRouteListResult> {
      const qs = new URLSearchParams();
      if (query.page) qs.set('page', String(query.page));
      if (query.pageSize) qs.set('pageSize', String(query.pageSize));
      if (query.keyword) qs.set('keyword', query.keyword);
      if (query.status && query.status !== 'all') qs.set('status', query.status);
      const data = await getJson(`/api/tnet/page/financeTaskRoute?${qs.toString()}`) as Record<string, unknown>;
      const raw = Array.isArray(data.items) ? data.items as Array<Record<string, unknown>> : [];
      const items: FinanceTaskRouteItem[] = raw.map((r) => {
        const dir = String(r.direction ?? '');
        return {
          id: String(r.id ?? ''),
          taskNo: String(r.taskNo ?? r.id ?? ''),
          direction: dir === 'receive' || dir === 'receipt' ? 'receipt' : 'payment',
          counterparty: String(r.customerCode ?? ''),
          amount: typeof r.amount === 'number' ? r.amount : Number(r.amount ?? 0),
          currency: String(r.currency ?? 'CNY'),
          status: (String(r.status ?? 'pending') as FinanceTaskStatus),
          dueDate: null,
          remark: r.statusNote == null ? undefined : String(r.statusNote),
        };
      });
      return {
        items,
        total: typeof data.total === 'number' ? data.total : items.length,
        page: typeof data.page === 'number' ? data.page : (query.page ?? 1),
        pageSize: typeof data.pageSize === 'number' ? data.pageSize : (query.pageSize ?? 20),
      };
    },
    async writeOff(): Promise<FinanceTaskRouteItem> {
      throw new Error('服务端未提供核销接口（只有状态流转 POST …/{}/status），本操作暂不可用');
    },
  };
}
