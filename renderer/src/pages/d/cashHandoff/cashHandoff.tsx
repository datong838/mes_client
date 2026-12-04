import React, { useCallback, useEffect, useMemo, useState } from 'react';

import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

/**
 * T-D-cashHandoff
 * 现金交接核对页面（模块 TNET / 域 page）。
 *
 * 页面职责：
 *  - 展示待交接的现金批次（真 API 拉取，不 mock）
 *  - 录入实点金额、备注，提交交接核对
 *  - 幂等：同一批次 + 同一 requestId 重复提交只生效一次
 *
 * 分层（同文件内）：
 *  - handler: 入参校验 + 编排 + 错误码
 *  - service: 业务规则（差额计算、状态流转）
 *  - repo:   数据访问（HTTP 客户端）
 */

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------

export type CashHandoffStatus = 'PENDING' | 'CONFIRMED' | 'REJECTED';

export interface CashHandoffBatch {
  batchId: string;
  cashierId: string;
  cashierName: string;
  currency: string;
  expectedAmount: number;
  countedAmount: number | null;
  status: CashHandoffStatus;
  updatedAt: string;
}

export interface CashHandoffSubmitInput {
  batchId: string;
  countedAmount: number;
  remark?: string;
  requestId: string;
}

export interface CashHandoffSubmitResult {
  batchId: string;
  status: CashHandoffStatus;
  difference: number;
  idempotentReplay: boolean;
}

export type CashHandoffErrorCode =
  | 'INVALID_BATCH_ID'
  | 'INVALID_AMOUNT'
  | 'INVALID_REQUEST_ID'
  | 'BATCH_NOT_FOUND'
  | 'BATCH_ALREADY_CONFIRMED'
  | 'NETWORK_ERROR';

export class CashHandoffError extends Error {
  public readonly code: CashHandoffErrorCode;
  constructor(code: CashHandoffErrorCode, message: string) {
    super(message);
    this.name = 'CashHandoffError';
    this.code = code;
  }
}

// ---------------------------------------------------------------------------
// 类型化 HTTP 客户端（上游 T-D2-api-client 约定：接真 API）
// ---------------------------------------------------------------------------

export interface HttpClient {
  get<T>(path: string): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
}

/**
 * 默认客户端：基于 fetch 的真实 HTTP 调用。
 * baseUrl 由运行时注入（window.__MES_API_BASE__），缺省走同源 /api。
 */
export function createFetchHttpClient(baseUrl?: string): HttpClient {
  const resolveBase = (): string => {
    if (baseUrl && baseUrl.length > 0) return baseUrl.replace(/\/$/, '');
    const g = globalThis as unknown as { __MES_API_BASE__?: string };
    if (typeof g.__MES_API_BASE__ === 'string' && g.__MES_API_BASE__.length > 0) {
      return g.__MES_API_BASE__.replace(/\/$/, '');
    }
    return '/api';
  };

  const request = async <T,>(method: 'GET' | 'POST', path: string, body?: unknown): Promise<T> => {
    const url = `${resolveBase()}${path}`;
    let res: Response;
    try {
      res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch (err) {
      throw new CashHandoffError(
        'NETWORK_ERROR',
        `网络请求失败: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
    if (!res.ok) {
      throw new CashHandoffError('NETWORK_ERROR', `HTTP ${res.status} ${res.statusText}`);
    }
    return (await res.json()) as T;
  };

  return {
    get: <T,>(path: string) => request<T>('GET', path),
    post: <T,>(path: string, body: unknown) => request<T>('POST', path, body),
  };
}

// ---------------------------------------------------------------------------
// repo：数据访问
// ---------------------------------------------------------------------------

export interface CashHandoffRepo {
  listPending(): Promise<CashHandoffBatch[]>;
  submit(input: CashHandoffSubmitInput): Promise<CashHandoffSubmitResult>;
}

export function createCashHandoffRepo(http: HttpClient): CashHandoffRepo {
  return {
    async listPending(): Promise<CashHandoffBatch[]> {
      // 2026-12-05：原路径 `/tnet/cash-handoff/pending` 后端不存在（服务端注册名是复数 `cash-handoffs`）。
      // 注意 base 默认 '/api'，这里只能用 `/tnet/...` 相对段，否则拼成 /api/api/tnet/…。
      const data = await http.get<{ items: CashHandoffBatch[] }>('/tnet/cash-handoffs/pending');
      if (!data || !Array.isArray(data.items)) {
        throw new CashHandoffError('NETWORK_ERROR', '待交接列表响应格式非法');
      }
      return data.items;
    },
    async submit(input: CashHandoffSubmitInput): Promise<CashHandoffSubmitResult> {
      // 2026-12-05：真实契约是 POST cash-handoffs/{batchId}/submit（batchId 在路径里，不在 body）
      return http.post<CashHandoffSubmitResult>(
        `/tnet/cash-handoffs/${encodeURIComponent(input.batchId)}/submit`,
        input,
      );
    },
  };
}

// ---------------------------------------------------------------------------
// service：业务规则
// ---------------------------------------------------------------------------

export interface CashHandoffService {
  loadPending(): Promise<CashHandoffBatch[]>;
  submit(input: CashHandoffSubmitInput): Promise<CashHandoffSubmitResult>;
  computeDifference(batch: CashHandoffBatch, countedAmount: number): number;
}

export function createCashHandoffService(repo: CashHandoffRepo): CashHandoffService {
  return {
    loadPending: () => repo.listPending(),
    computeDifference(batch: CashHandoffBatch, countedAmount: number): number {
      return round2(countedAmount - batch.expectedAmount);
    },
    async submit(input: CashHandoffSubmitInput): Promise<CashHandoffSubmitResult> {
      return repo.submit(input);
    },
  };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

// ---------------------------------------------------------------------------
// handler：入参校验 + 编排 + 错误码
// ---------------------------------------------------------------------------

export interface CashHandoffHandler {
  list(): Promise<CashHandoffBatch[]>;
  submit(raw: unknown): Promise<CashHandoffSubmitResult>;
}

export function createCashHandoffHandler(service: CashHandoffService): CashHandoffHandler {
  return {
    async list(): Promise<CashHandoffBatch[]> {
      return service.loadPending();
    },
    async submit(raw: unknown): Promise<CashHandoffSubmitResult> {
      const input = validateSubmitInput(raw);
      return service.submit(input);
    },
  };
}

export function validateSubmitInput(raw: unknown): CashHandoffSubmitInput {
  if (typeof raw !== 'object' || raw === null) {
    throw new CashHandoffError('INVALID_BATCH_ID', '提交参数必须为对象');
  }
  const obj = raw as Record<string, unknown>;

  const batchId = obj.batchId;
  if (typeof batchId !== 'string' || batchId.trim().length === 0) {
    throw new CashHandoffError('INVALID_BATCH_ID', 'batchId 不能为空');
  }

  const countedAmount = obj.countedAmount;
  if (
    typeof countedAmount !== 'number' ||
    !Number.isFinite(countedAmount) ||
    countedAmount < 0
  ) {
    throw new CashHandoffError('INVALID_AMOUNT', 'countedAmount 必须为非负有限数字');
  }

  const requestId = obj.requestId;
  if (typeof requestId !== 'string' || requestId.trim().length === 0) {
    throw new CashHandoffError('INVALID_REQUEST_ID', 'requestId 不能为空（幂等键）');
  }

  const remark = obj.remark;
  if (remark !== undefined && typeof remark !== 'string') {
    throw new CashHandoffError('INVALID_REQUEST_ID', 'remark 必须为字符串');
  }

  return {
    batchId: batchId.trim(),
    countedAmount: round2(countedAmount),
    requestId: requestId.trim(),
    ...(typeof remark === 'string' && remark.length > 0 ? { remark } : {}),
  };
}

// ---------------------------------------------------------------------------
// 幂等键生成
// ---------------------------------------------------------------------------

export function makeRequestId(batchId: string, countedAmount: number): string {
  return `${batchId}:${round2(countedAmount).toFixed(2)}`;
}

// ---------------------------------------------------------------------------
// React 页面
// ---------------------------------------------------------------------------

export interface CashHandoffPageProps {
  /** 可注入的 handler（测试/宿主注入）；缺省用 fetch 真 API 构建 */
  handler?: CashHandoffHandler;
}

interface FormState {
  countedAmount: string;
  remark: string;
}

export function CashHandoffPage(props: CashHandoffPageProps): JSX.Element {
  const handler = useMemo<CashHandoffHandler>(() => {
    if (props.handler) return props.handler;
    const http = createFetchHttpClient();
    const repo = createCashHandoffRepo(http);
    const service = createCashHandoffService(repo);
    return createCashHandoffHandler(service);
  }, [props.handler]);

  const [batches, setBatches] = useState<CashHandoffBatch[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>({ countedAmount: '', remark: '' });
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [lastResult, setLastResult] = useState<CashHandoffSubmitResult | null>(null);

  const refresh = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const items = await handler.list();
      setBatches(items);
      setSelectedId((prev) => {
        if (prev && items.some((b) => b.batchId === prev)) return prev;
        return items.length > 0 ? items[0].batchId : null;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }, [handler]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const selected = useMemo<CashHandoffBatch | null>(() => {
    if (!selectedId) return null;
    return batches.find((b) => b.batchId === selectedId) ?? null;
  }, [batches, selectedId]);

  const countedNumber = useMemo<number | null>(() => {
    const trimmed = form.countedAmount.trim();
    if (trimmed.length === 0) return null;
    const n = Number(trimmed);
    return Number.isFinite(n) ? n : null;
  }, [form.countedAmount]);

  const difference = useMemo<number | null>(() => {
    if (!selected || countedNumber === null) return null;
    return round2(countedNumber - selected.expectedAmount);
  }, [selected, countedNumber]);

  const onSubmit = useCallback(
    async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
      event.preventDefault();
      if (!selected) {
        setError('请先选择待交接批次');
        return;
      }
      setSubmitting(true);
      setError(null);
      setLastResult(null);
      try {
        const payload = {
          batchId: selected.batchId,
          countedAmount: countedNumber === null ? Number.NaN : countedNumber,
          remark: form.remark,
          requestId: makeRequestId(
            selected.batchId,
            countedNumber === null ? Number.NaN : countedNumber,
          ),
        };
        const result = await handler.submit(payload);
        setLastResult(result);
        await refresh();
      } catch (err) {
        if (err instanceof CashHandoffError) {
          setError(`[${err.code}] ${err.message}`);
        } else {
          setError(err instanceof Error ? err.message : String(err));
        }
      } finally {
        setSubmitting(false);
      }
    },
    [handler, selected, countedNumber, form.remark, refresh],
  );

  return (
    <div className="tnet-cash-handoff" data-testid="cash-handoff-page">
      <ProtoPage
        eyebrow="FI-05 / 现金交接核对"
        title="现金交接核对"
        hint={
          <>
            收银员交班时把<strong>账面应收</strong>与<strong>实点现金</strong>对一遍：差额为 0 才算平。
            负数应收表示当日退款多于收款，不是录错——先看差额再定性。
          </>
        }
        tabs={[
          { label: '现金交接（本步骤）', path: '/finance/cash-handoff', current: true },
          { label: '移动端现金交接', path: '/page/mobile-cash-handoff' },
          { label: '班次交接', path: '/page/shift-handoff' },
          { label: '结算来源', path: '/page/settlement-source' },
        ]}
        stepLabel={{ title: '资金链', note: '收款 → 交班 → 核对 → 上缴 → 对账' }}
        steps={[
          { title: '收款', owner: '收银' },
          { title: '交班', owner: '收银', state: 'done' },
          { title: '核对', owner: '收银 / 财务', state: 'current' },
          { title: '上缴', owner: '出纳' },
          { title: '对账', owner: '财务' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '待交接批次', value: `${batches.length} 条` },
              { label: '已选批次', value: selectedId || '未选', tone: 'amber' },
              { label: '本次差额', value: difference === null ? '—' : difference.toFixed(2) },
            ]}
          />
        }
      >
      <ProtoSection
        title="待交接批次"
        meta={`${batches.length} 条`}
        lead="选中一行再录入实点金额。同一批次重复提交按 requestId 幂等，不会重复入账——但差额要自己看清。"
      >
      <div className="toolbar">
        <button type="button" onClick={() => void refresh()} disabled={loading}>
          {loading ? '刷新中…' : '刷新'}
        </button>
      </div>

      {error ? (
        <div className="notice" role="alert" data-testid="cash-handoff-error">
          <span>{error}</span>
        </div>
      ) : null}

        {batches.length === 0 && !loading ? (
          <p data-testid="cash-handoff-empty">暂无待交接批次</p>
        ) : (
          <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>批次号</th>
                <th>收银员</th>
                <th>币种</th>
                <th>应收金额</th>
                <th>状态</th>
              </tr>
            </thead>
            <tbody>
              {batches.map((b) => (
                <tr
                  key={b.batchId}
                  data-testid={`cash-handoff-row-${b.batchId}`}
                  aria-selected={b.batchId === selectedId}
                  onClick={() => setSelectedId(b.batchId)}
                >
                  <td>{b.batchId}</td>
                  <td>{b.cashierName || b.cashierId || '来源缺失'}</td>
                  <td>{b.currency || '来源缺失'}</td>
                  <td>{b.expectedAmount.toFixed(2)}</td>
                  <td>{b.status === 'PENDING' ? '待交接' : b.status === 'CONFIRMED' ? '已确认' : b.status === 'REJECTED' ? '已驳回' : (b.status || '来源缺失')}</td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        )}
      </ProtoSection>

      <ProtoSection
        title="核对录入"
        meta={selectedId ? `批次 ${selectedId}` : '未选批次'}
        lead="实点金额填真实点到的钱；备注写清差异原因（如「找零备用金 200 未计入」），不要只写「差异」。"
      >
        {selected ? (
          <form onSubmit={(e) => void onSubmit(e)}>
            <div>
              <label htmlFor="countedAmount">实点金额</label>
              <input
                id="countedAmount"
                name="countedAmount"
                type="number"
                step="0.01"
                min="0"
                value={form.countedAmount}
                onChange={(e) => setForm((f) => ({ ...f, countedAmount: e.target.value }))}
              />
            </div>
            <div>
              <label htmlFor="remark">备注</label>
              <input
                id="remark"
                name="remark"
                type="text"
                value={form.remark}
                onChange={(e) => setForm((f) => ({ ...f, remark: e.target.value }))}
              />
            </div>
            <div data-testid="cash-handoff-diff">
              差额：{difference === null ? '—' : difference.toFixed(2)}
            </div>
            <button type="submit" disabled={submitting || countedNumber === null}>
              {submitting ? '提交中…' : '提交核对'}
            </button>
          </form>
        ) : (
          <p>请选择批次</p>
        )}

        {lastResult ? (
          <div data-testid="cash-handoff-result">
            批次 {lastResult.batchId} 已{lastResult.status === 'CONFIRMED' ? '确认' : '处理'}，差额{' '}
            {lastResult.difference.toFixed(2)}
            {lastResult.idempotentReplay ? '（重复提交已幂等忽略）' : ''}
          </div>
        ) : null}
      </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default CashHandoffPage;
