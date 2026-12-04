import * as React from 'react';
import { statusLabel } from '../../../lib/statusLabel.js';

/**
 * T-D-stocktake — 盘点与差额处理页面
 *
 * 页面职责：
 *  - 展示盘点单列表（接真 API：GET /api/tnet/stocktake）
 *  - 新建盘点单（POST /api/tnet/stocktake）
 *  - 录入实盘数量并提交差额处理（POST /api/tnet/stocktake/:id/approve）
 *
 * 说明：本文件同时包含 handler（入参校验 + 编排）、service（业务规则）、
 * repo（HTTP 数据访问）三层，均以显式错误码返回结果，便于 UI 呈现。
 */

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------

export type StocktakeStatus = 'draft' | 'counting' | 'pending_approval' | 'approved';

export interface StocktakeLine {
  readonly sku: string;
  readonly bookQty: number;
  readonly countedQty: number;
}

export interface StocktakeOrder {
  readonly id: string;
  readonly warehouse: string;
  readonly status: StocktakeStatus;
  readonly lines: readonly StocktakeLine[];
  readonly createdAt: string;
}

export interface StocktakeDiff {
  readonly sku: string;
  readonly bookQty: number;
  readonly countedQty: number;
  readonly diffQty: number;
}

export type ErrorCode =
  | 'INVALID_ARGUMENT'
  | 'DUPLICATE_SUBMIT'
  | 'NOT_FOUND'
  | 'NETWORK_ERROR'
  | 'SERVER_ERROR';

export interface Ok<T> {
  readonly ok: true;
  readonly data: T;
}

export interface Err {
  readonly ok: false;
  readonly code: ErrorCode;
  readonly message: string;
}

export type Result<T> = Ok<T> | Err;

// ---------------------------------------------------------------------------
// repo 层：类型化 HTTP 客户端（接真 API，不 mock）
// ---------------------------------------------------------------------------

export interface HttpClient {
  get<T>(path: string): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
}

const API_BASE = '/api/tnet';

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null;
}

function toErrorCode(status: number): ErrorCode {
  if (status === 400 || status === 422) return 'INVALID_ARGUMENT';
  if (status === 404) return 'NOT_FOUND';
  if (status === 409) return 'DUPLICATE_SUBMIT';
  return 'SERVER_ERROR';
}

/** 默认基于 fetch 的客户端实现。 */
export function createFetchClient(fetchImpl: typeof fetch = fetch): HttpClient {
  async function request<T>(method: 'GET' | 'POST', path: string, body?: unknown): Promise<T> {
    const res = await fetchImpl(`${API_BASE}${path}`, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!res.ok) {
      const err = new Error(`HTTP ${res.status}`) as Error & { status?: number };
      err.status = res.status;
      throw err;
    }
    return (await res.json()) as T;
  }
  return {
    get: <T,>(path: string) => request<T>('GET', path),
    post: <T,>(path: string, body: unknown) => request<T>('POST', path, body),
  };
}

function wrapError(e: unknown): Err {
  if (isRecord(e) && typeof e['status'] === 'number') {
    const status = e['status'] as number;
    return { ok: false, code: toErrorCode(status), message: `请求失败（HTTP ${status}）` };
  }
  return { ok: false, code: 'NETWORK_ERROR', message: '网络异常，请稍后重试' };
}

// ---------------------------------------------------------------------------
// service 层：业务规则
// ---------------------------------------------------------------------------

export function computeDiffs(lines: readonly StocktakeLine[]): StocktakeDiff[] {
  return lines.map((l) => ({
    sku: l.sku,
    bookQty: l.bookQty,
    countedQty: l.countedQty,
    diffQty: l.countedQty - l.bookQty,
  }));
}

export function hasAnyDiff(diffs: readonly StocktakeDiff[]): boolean {
  return diffs.some((d) => d.diffQty !== 0);
}

// ---------------------------------------------------------------------------
// handler 层：入参校验 + 编排
// ---------------------------------------------------------------------------

export interface CreateStocktakeInput {
  readonly warehouse: string;
  readonly skus: readonly string[];
}

export interface ApproveStocktakeInput {
  readonly id: string;
  readonly lines: readonly StocktakeLine[];
}

function validateCreate(input: unknown): Result<CreateStocktakeInput> {
  if (!isRecord(input)) {
    return { ok: false, code: 'INVALID_ARGUMENT', message: '入参必须为对象' };
  }
  const warehouse = input['warehouse'];
  const skus = input['skus'];
  if (typeof warehouse !== 'string' || warehouse.trim().length === 0) {
    return { ok: false, code: 'INVALID_ARGUMENT', message: '仓库不能为空' };
  }
  if (!Array.isArray(skus) || skus.length === 0) {
    return { ok: false, code: 'INVALID_ARGUMENT', message: '至少选择一个 SKU' };
  }
  const normalized: string[] = [];
  for (const s of skus) {
    if (typeof s !== 'string' || s.trim().length === 0) {
      return { ok: false, code: 'INVALID_ARGUMENT', message: 'SKU 非法' };
    }
    normalized.push(s.trim());
  }
  if (new Set(normalized).size !== normalized.length) {
    return { ok: false, code: 'INVALID_ARGUMENT', message: 'SKU 重复' };
  }
  return { ok: true, data: { warehouse: warehouse.trim(), skus: normalized } };
}

function validateApprove(input: unknown): Result<ApproveStocktakeInput> {
  if (!isRecord(input)) {
    return { ok: false, code: 'INVALID_ARGUMENT', message: '入参必须为对象' };
  }
  const id = input['id'];
  const lines = input['lines'];
  if (typeof id !== 'string' || id.trim().length === 0) {
    return { ok: false, code: 'INVALID_ARGUMENT', message: '盘点单 ID 不能为空' };
  }
  if (!Array.isArray(lines) || lines.length === 0) {
    return { ok: false, code: 'INVALID_ARGUMENT', message: '盘点明细不能为空' };
  }
  const out: StocktakeLine[] = [];
  for (const raw of lines) {
    if (!isRecord(raw)) {
      return { ok: false, code: 'INVALID_ARGUMENT', message: '明细格式非法' };
    }
    const sku = raw['sku'];
    const bookQty = raw['bookQty'];
    const countedQty = raw['countedQty'];
    if (typeof sku !== 'string' || sku.trim().length === 0) {
      return { ok: false, code: 'INVALID_ARGUMENT', message: '明细 SKU 非法' };
    }
    if (typeof bookQty !== 'number' || !Number.isFinite(bookQty) || bookQty < 0) {
      return { ok: false, code: 'INVALID_ARGUMENT', message: '账面数量非法' };
    }
    if (typeof countedQty !== 'number' || !Number.isFinite(countedQty) || countedQty < 0) {
      return { ok: false, code: 'INVALID_ARGUMENT', message: '实盘数量非法' };
    }
    out.push({ sku: sku.trim(), bookQty, countedQty });
  }
  return { ok: true, data: { id: id.trim(), lines: out } };
}

/** 幂等键：同一盘点单 + 明细指纹，重复提交返回 DUPLICATE_SUBMIT。 */
export function approveFingerprint(id: string, lines: readonly StocktakeLine[]): string {
  const body = lines
    .map((l) => `${l.sku}:${l.bookQty}:${l.countedQty}`)
    .sort()
    .join('|');
  return `${id}#${body}`;
}

export class StocktakeHandler {
  private readonly submitted = new Set<string>();

  constructor(private readonly http: HttpClient) {}

  async list(): Promise<Result<StocktakeOrder[]>> {
    try {
      const data = await this.http.get<StocktakeOrder[]>('/stocktake');
      if (!Array.isArray(data)) {
        return { ok: false, code: 'SERVER_ERROR', message: '返回数据格式非法' };
      }
      return { ok: true, data };
    } catch (e) {
      return wrapError(e);
    }
  }

  async create(input: unknown): Promise<Result<StocktakeOrder>> {
    const v = validateCreate(input);
    if (!v.ok) return v;
    try {
      const data = await this.http.post<StocktakeOrder>('/stocktake', v.data);
      if (!isRecord(data) || typeof data['id'] !== 'string') {
        return { ok: false, code: 'SERVER_ERROR', message: '返回数据格式非法' };
      }
      return { ok: true, data };
    } catch (e) {
      return wrapError(e);
    }
  }

  async approve(input: unknown): Promise<Result<StocktakeDiff[]>> {
    const v = validateApprove(input);
    if (!v.ok) return v;
    const fp = approveFingerprint(v.data.id, v.data.lines);
    if (this.submitted.has(fp)) {
      return { ok: false, code: 'DUPLICATE_SUBMIT', message: '该盘点结果已提交，请勿重复操作' };
    }
    try {
      const data = await this.http.post<StocktakeDiff[]>(
        `/stocktake/${encodeURIComponent(v.data.id)}/approve`,
        { lines: v.data.lines },
      );
      if (!Array.isArray(data)) {
        return { ok: false, code: 'SERVER_ERROR', message: '返回数据格式非法' };
      }
      this.submitted.add(fp);
      return { ok: true, data };
    } catch (e) {
      const err = wrapError(e);
      if (err.code === 'DUPLICATE_SUBMIT') {
        this.submitted.add(fp);
      }
      return err;
    }
  }
}

// ---------------------------------------------------------------------------
// UI 组件
// ---------------------------------------------------------------------------

export interface StocktakePageProps {
  readonly http?: HttpClient;
}

export function StocktakePage(props: StocktakePageProps): React.ReactElement {
  const http = React.useMemo(() => props.http ?? createFetchClient(), [props.http]);
  const handler = React.useMemo(() => new StocktakeHandler(http), [http]);

  const [orders, setOrders] = React.useState<StocktakeOrder[]>([]);
  const [warehouse, setWarehouse] = React.useState('');
  const [skuText, setSkuText] = React.useState('');
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [counted, setCounted] = React.useState<Record<string, string>>({});
  const [diffs, setDiffs] = React.useState<StocktakeDiff[]>([]);
  const [message, setMessage] = React.useState<string>('');
  const [busy, setBusy] = React.useState(false);

  const refresh = React.useCallback(async () => {
    const r = await handler.list();
    if (r.ok) {
      setOrders(r.data);
    } else {
      setMessage(`${r.code}: ${r.message}`);
    }
  }, [handler]);

  React.useEffect(() => {
    void refresh();
  }, [refresh]);

  const selected = orders.find((o) => o.id === selectedId) ?? null;

  const onCreate = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    setBusy(true);
    setMessage('');
    const skus = skuText
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    const r = await handler.create({ warehouse, skus });
    setBusy(false);
    if (r.ok) {
      setMessage(`已创建盘点单 ${r.data.id}`);
      setWarehouse('');
      setSkuText('');
      await refresh();
    } else {
      setMessage(`${r.code}: ${r.message}`);
    }
  };

  const onApprove = async (): Promise<void> => {
    if (!selected) return;
    setBusy(true);
    setMessage('');
    const lines: StocktakeLine[] = selected.lines.map((l) => {
      const raw = counted[l.sku];
      const parsed = raw === undefined || raw.trim() === '' ? l.bookQty : Number(raw);
      return { sku: l.sku, bookQty: l.bookQty, countedQty: parsed };
    });
    const r = await handler.approve({ id: selected.id, lines });
    setBusy(false);
    if (r.ok) {
      setDiffs(r.data);
      setMessage(hasAnyDiff(r.data) ? '差额已处理' : '无差额，盘点完成');
      await refresh();
    } else {
      setMessage(`${r.code}: ${r.message}`);
    }
  };

  return (
    <div className="stocktake-page" data-testid="stocktake-page">
      <h1>盘点与差额处理</h1>

      <form className="stocktake-create" onSubmit={(e) => void onCreate(e)}>
        <label>
          仓库
          <input
            data-testid="warehouse-input"
            value={warehouse}
            onChange={(e) => setWarehouse(e.target.value)}
            placeholder="如 WH-01"
          />
        </label>
        <label>
          SKU（逗号分隔）
          <input
            data-testid="skus-input"
            value={skuText}
            onChange={(e) => setSkuText(e.target.value)}
            placeholder="SKU-1,SKU-2"
          />
        </label>
        <button type="submit" disabled={busy} data-testid="create-btn">
          新建盘点单
        </button>
      </form>

      {message !== '' && (
        <p className="stocktake-message" data-testid="message">
          {message}
        </p>
      )}

      <table className="stocktake-list" data-testid="stocktake-list">
        <thead>
          <tr>
            <th>ID</th>
            <th>仓库</th>
            <th>状态</th>
            <th>明细数</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((o) => (
            <tr key={o.id} data-testid={`row-${o.id}`}>
              <td>{o.id}</td>
              <td>{o.warehouse}</td>
              <td>{statusLabel(o.status)}</td>
              <td>{o.lines.length}</td>
              <td>
                <button type="button" onClick={() => setSelectedId(o.id)} data-testid={`select-${o.id}`}>
                  录入实盘
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {selected && (
        <section className="stocktake-detail" data-testid="stocktake-detail">
          <h2>盘点单 {selected.id}</h2>
          <table>
            <thead>
              <tr>
                <th>SKU</th>
                <th>账面</th>
                <th>实盘</th>
              </tr>
            </thead>
            <tbody>
              {selected.lines.map((l) => (
                <tr key={l.sku}>
                  <td>{l.sku}</td>
                  <td>{l.bookQty}</td>
                  <td>
                    <input
                      data-testid={`counted-${l.sku}`}
                      value={counted[l.sku] ?? ''}
                      onChange={(e) => setCounted((prev) => ({ ...prev, [l.sku]: e.target.value }))}
                      placeholder={String(l.bookQty)}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <button type="button" disabled={busy} onClick={() => void onApprove()} data-testid="approve-btn">
            提交差额处理
          </button>
        </section>
      )}

      {diffs.length > 0 && (
        <section className="stocktake-diffs" data-testid="stocktake-diffs">
          <h2>差额结果</h2>
          <ul>
            {diffs.map((d) => (
              <li key={d.sku}>
                {d.sku}: 账面 {d.bookQty} / 实盘 {d.countedQty} / 差额 {d.diffQty}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

export default StocktakePage;
