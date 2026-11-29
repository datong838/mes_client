import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * D.page.quoteAdoption —— 查看客户拟采纳范围
 *
 * 页面通过类型化 HTTP 客户端（T-D2-api-client）调用真实后端接口：
 *   GET /api/tnet/quote/adoption?customerId=...&draftId=...
 * 返回客户拟采纳的报价范围（按报价行分组）。
 *
 * 本文件内按 handler / service / repo 三层组织：
 *  - handler: 入参校验 + 编排 + 错误码
 *  - service: 业务聚合（分组、汇总金额）
 *  - repo:    数据访问（HTTP 客户端）
 */

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------

export interface QuoteAdoptionLine {
  lineId: string;
  itemCode: string;
  itemName: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  amount: number;
  adopted: boolean;
}

export interface QuoteAdoptionGroup {
  groupId: string;
  groupName: string;
  lines: QuoteAdoptionLine[];
  adoptedAmount: number;
  totalAmount: number;
}

export interface QuoteAdoptionView {
  customerId: string;
  customerName: string;
  draftId: string;
  groups: QuoteAdoptionGroup[];
  adoptedAmount: number;
  totalAmount: number;
  fetchedAt: string;
}

export interface QuoteAdoptionQuery {
  customerId: string;
  draftId: string;
}

export type QuoteAdoptionErrorCode =
  | 'INVALID_ARGUMENT'
  | 'NOT_FOUND'
  | 'UPSTREAM_ERROR'
  | 'NETWORK_ERROR';

export interface QuoteAdoptionError {
  code: QuoteAdoptionErrorCode;
  message: string;
}

export type QuoteAdoptionResult =
  | { ok: true; data: QuoteAdoptionView }
  | { ok: false; error: QuoteAdoptionError };

/** 类型化 HTTP 客户端的最小接口（由 T-D2-api-client 提供实现）。 */
export interface HttpClient {
  get<T>(path: string, query?: Record<string, string>): Promise<T>;
}

// ---------------------------------------------------------------------------
// repo：数据访问
// ---------------------------------------------------------------------------

export interface QuoteAdoptionRepo {
  fetchAdoption(query: QuoteAdoptionQuery): Promise<QuoteAdoptionView>;
}

export function createQuoteAdoptionRepo(http: HttpClient): QuoteAdoptionRepo {
  return {
    async fetchAdoption(query: QuoteAdoptionQuery): Promise<QuoteAdoptionView> {
      const raw = await http.get<unknown>('/api/tnet/quote/adoption', {
        customerId: query.customerId,
        draftId: query.draftId,
      });
      return normalizeView(raw);
    },
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function asNumber(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function normalizeLine(raw: unknown): QuoteAdoptionLine {
  const rec = isRecord(raw) ? raw : {};
  const quantity = asNumber(rec.quantity);
  const unitPrice = asNumber(rec.unitPrice);
  const amount = asNumber(rec.amount, quantity * unitPrice);
  return {
    lineId: asString(rec.lineId),
    itemCode: asString(rec.itemCode),
    itemName: asString(rec.itemName),
    unit: asString(rec.unit),
    quantity,
    unitPrice,
    amount,
    adopted: rec.adopted === true,
  };
}

function normalizeGroup(raw: unknown): QuoteAdoptionGroup {
  const rec = isRecord(raw) ? raw : {};
  const rawLines = Array.isArray(rec.lines) ? rec.lines : [];
  const lines = rawLines.map(normalizeLine);
  const totalAmount = asNumber(
    rec.totalAmount,
    lines.reduce((sum, line) => sum + line.amount, 0),
  );
  const adoptedAmount = asNumber(
    rec.adoptedAmount,
    lines.filter((line) => line.adopted).reduce((sum, line) => sum + line.amount, 0),
  );
  return {
    groupId: asString(rec.groupId),
    groupName: asString(rec.groupName),
    lines,
    adoptedAmount,
    totalAmount,
  };
}

function normalizeView(raw: unknown): QuoteAdoptionView {
  if (!isRecord(raw)) {
    throw new Error('malformed adoption payload');
  }
  const rawGroups = Array.isArray(raw.groups) ? raw.groups : [];
  const groups = rawGroups.map(normalizeGroup);
  const totalAmount = asNumber(
    raw.totalAmount,
    groups.reduce((sum, group) => sum + group.totalAmount, 0),
  );
  const adoptedAmount = asNumber(
    raw.adoptedAmount,
    groups.reduce((sum, group) => sum + group.adoptedAmount, 0),
  );
  return {
    customerId: asString(raw.customerId),
    customerName: asString(raw.customerName),
    draftId: asString(raw.draftId),
    groups,
    adoptedAmount,
    totalAmount,
    fetchedAt: asString(raw.fetchedAt, new Date().toISOString()),
  };
}

// ---------------------------------------------------------------------------
// service：业务聚合
// ---------------------------------------------------------------------------

export interface QuoteAdoptionService {
  loadAdoption(query: QuoteAdoptionQuery): Promise<QuoteAdoptionView>;
}

export function createQuoteAdoptionService(repo: QuoteAdoptionRepo): QuoteAdoptionService {
  return {
    async loadAdoption(query: QuoteAdoptionQuery): Promise<QuoteAdoptionView> {
      const view = await repo.fetchAdoption(query);
      // 业务侧兜底：按 groupId 去重，保持后端顺序
      const seen = new Set<string>();
      const groups: QuoteAdoptionGroup[] = [];
      for (const group of view.groups) {
        const key = group.groupId || group.groupName;
        if (seen.has(key)) {
          continue;
        }
        seen.add(key);
        groups.push(group);
      }
      return { ...view, groups };
    },
  };
}

// ---------------------------------------------------------------------------
// handler：入参校验 + 编排 + 错误码
// ---------------------------------------------------------------------------

export interface QuoteAdoptionHandler {
  handle(query: QuoteAdoptionQuery): Promise<QuoteAdoptionResult>;
}

export function validateQuery(query: QuoteAdoptionQuery): QuoteAdoptionError | null {
  if (!isRecord(query)) {
    return { code: 'INVALID_ARGUMENT', message: 'query 必须是对象' };
  }
  if (typeof query.customerId !== 'string' || query.customerId.trim() === '') {
    return { code: 'INVALID_ARGUMENT', message: 'customerId 不能为空' };
  }
  if (typeof query.draftId !== 'string' || query.draftId.trim() === '') {
    return { code: 'INVALID_ARGUMENT', message: 'draftId 不能为空' };
  }
  return null;
}

export function createQuoteAdoptionHandler(service: QuoteAdoptionService): QuoteAdoptionHandler {
  return {
    async handle(query: QuoteAdoptionQuery): Promise<QuoteAdoptionResult> {
      const invalid = validateQuery(query);
      if (invalid) {
        return { ok: false, error: invalid };
      }
      try {
        const data = await service.loadAdoption({
          customerId: query.customerId.trim(),
          draftId: query.draftId.trim(),
        });
        return { ok: true, data };
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        if (/404|not\s*found/i.test(message)) {
          return { ok: false, error: { code: 'NOT_FOUND', message } };
        }
        if (/network|fetch|ECONN|timeout/i.test(message)) {
          return { ok: false, error: { code: 'NETWORK_ERROR', message } };
        }
        return { ok: false, error: { code: 'UPSTREAM_ERROR', message } };
      }
    },
  };
}

// ---------------------------------------------------------------------------
// 默认 HTTP 客户端：基于全局 fetch 的真实实现（不 mock）
// ---------------------------------------------------------------------------

export function createFetchHttpClient(baseUrl = ''): HttpClient {
  return {
    async get<T>(path: string, query?: Record<string, string>): Promise<T> {
      const search = new URLSearchParams(query ?? {}).toString();
      const url = `${baseUrl}${path}${search ? `?${search}` : ''}`;
      const res = await fetch(url, {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} ${res.statusText}`);
      }
      return (await res.json()) as T;
    },
  };
}

// ---------------------------------------------------------------------------
// 展示辅助
// ---------------------------------------------------------------------------

export function formatMoney(value: number): string {
  if (!Number.isFinite(value)) {
    return '0.00';
  }
  return value.toFixed(2);
}

export function adoptionRate(adopted: number, total: number): number {
  if (!Number.isFinite(total) || total <= 0) {
    return 0;
  }
  const rate = adopted / total;
  return Math.max(0, Math.min(1, rate));
}

// ---------------------------------------------------------------------------
// React 页面组件
// ---------------------------------------------------------------------------

export interface QuoteAdoptionPageProps {
  customerId: string;
  draftId: string;
  /** 可注入的 handler，默认使用真实 fetch 客户端。 */
  handler?: QuoteAdoptionHandler;
}

function createDefaultHandler(): QuoteAdoptionHandler {
  const repo = createQuoteAdoptionRepo(createFetchHttpClient());
  const service = createQuoteAdoptionService(repo);
  return createQuoteAdoptionHandler(service);
}

export const QuoteAdoptionPage: React.FC<QuoteAdoptionPageProps> = ({
  customerId,
  draftId,
  handler,
}) => {
  const [state, setState] = useState<
    | { status: 'idle' }
    | { status: 'loading' }
    | { status: 'error'; error: QuoteAdoptionError }
    | { status: 'ready'; data: QuoteAdoptionView }
  >({ status: 'idle' });

  const activeHandler = useMemo<QuoteAdoptionHandler>(
    () => handler ?? createDefaultHandler(),
    [handler],
  );

  const load = useCallback(async () => {
    setState({ status: 'loading' });
    const result = await activeHandler.handle({ customerId, draftId });
    if (result.ok) {
      setState({ status: 'ready', data: result.data });
    } else {
      setState({ status: 'error', error: result.error });
    }
  }, [activeHandler, customerId, draftId]);

  useEffect(() => {
    void load();
  }, [load]);

  if (state.status === 'loading' || state.status === 'idle') {
    return (
      <div className="quote-adoption-page" data-testid="quote-adoption-loading">
        正在加载客户拟采纳范围…
      </div>
    );
  }

  if (state.status === 'error') {
    return (
      <div className="quote-adoption-page" data-testid="quote-adoption-error">
        <p>加载失败（{state.error.code}）：{state.error.message}</p>
        <button type="button" onClick={() => void load()}>
          重试
        </button>
      </div>
    );
  }

  const { data } = state;
  const rate = adoptionRate(data.adoptedAmount, data.totalAmount);

  return (
    <div className="quote-adoption-page" data-testid="quote-adoption-page">
      <header className="quote-adoption-header">
        <h2>客户拟采纳范围</h2>
        <div className="quote-adoption-meta">
          <span>客户：{data.customerName || data.customerId}</span>
          <span>报价单：{data.draftId}</span>
        </div>
        <div className="quote-adoption-summary">
          <span>拟采纳金额：{formatMoney(data.adoptedAmount)}</span>
          <span>报价总额：{formatMoney(data.totalAmount)}</span>
          <span>采纳比例：{(rate * 100).toFixed(1)}%</span>
        </div>
      </header>

      {data.groups.length === 0 ? (
        <p data-testid="quote-adoption-empty">暂无拟采纳范围</p>
      ) : (
        <table className="quote-adoption-table">
          <thead>
            <tr>
              <th>分组</th>
              <th>物料编码</th>
              <th>物料名称</th>
              <th>单位</th>
              <th>数量</th>
              <th>单价</th>
              <th>金额</th>
              <th>是否采纳</th>
            </tr>
          </thead>
          <tbody>
            {data.groups.map((group) =>
              group.lines.map((line) => (
                <tr
                  key={`${group.groupId}-${line.lineId}`}
                  data-adopted={line.adopted ? 'true' : 'false'}
                >
                  <td>{group.groupName || group.groupId}</td>
                  <td>{line.itemCode}</td>
                  <td>{line.itemName}</td>
                  <td>{line.unit}</td>
                  <td>{line.quantity}</td>
                  <td>{formatMoney(line.unitPrice)}</td>
                  <td>{formatMoney(line.amount)}</td>
                  <td>{line.adopted ? '已采纳' : '未采纳'}</td>
                </tr>
              )),
            )}
          </tbody>
        </table>
      )}
    </div>
  );
};

export default QuoteAdoptionPage;
