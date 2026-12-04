import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { statusLabel } from '../../../lib/statusLabel.js';

/**
 * T-D-blindStocktake
 * API: D.page.blindStocktake (module TNET, domain page)
 *
 * 盲盘（blind stocktake）录入页面：
 *  - 通过类型化 HTTP 客户端调用真实后端 API（不 mock）
 *  - 支持按盘点单号加载明细、逐行填写实盘数量、提交
 *  - 明确的输入校验与错误码
 */

export interface BlindStocktakeLine {
  lineId: string;
  skuCode: string;
  skuName: string;
  locationCode: string;
  bookQty: number;
  countedQty: number | null;
}

export interface BlindStocktakeOrder {
  orderNo: string;
  warehouseCode: string;
  status: 'DRAFT' | 'COUNTING' | 'SUBMITTED' | 'APPROVED';
  lines: BlindStocktakeLine[];
}

export interface SubmitCountedLine {
  lineId: string;
  countedQty: number;
}

export interface SubmitBlindStocktakeRequest {
  orderNo: string;
  lines: SubmitCountedLine[];
  idempotencyKey: string;
}

export interface SubmitBlindStocktakeResponse {
  orderNo: string;
  accepted: number;
  status: BlindStocktakeOrder['status'];
}

/** 类型化 HTTP 客户端的最小接口（由 T-D2-api-client 提供实现）。 */
export interface HttpClient {
  get<T>(path: string, query?: Record<string, string>): Promise<T>;
  post<T>(path: string, body: unknown, headers?: Record<string, string>): Promise<T>;
}

/** 页面错误码。 */
export const BlindStocktakeErrorCode = {
  INVALID_ORDER_NO: 'E_INVALID_ORDER_NO',
  INVALID_QTY: 'E_INVALID_QTY',
  EMPTY_LINES: 'E_EMPTY_LINES',
  DUPLICATE_SUBMIT: 'E_DUPLICATE_SUBMIT',
  NETWORK: 'E_NETWORK',
  SERVER: 'E_SERVER',
} as const;

export type BlindStocktakeErrorCodeType =
  (typeof BlindStocktakeErrorCode)[keyof typeof BlindStocktakeErrorCode];

export class BlindStocktakeError extends Error {
  public readonly code: BlindStocktakeErrorCodeType;
  public readonly status?: number;

  constructor(code: BlindStocktakeErrorCodeType, message: string, status?: number) {
    super(message);
    this.name = 'BlindStocktakeError';
    this.code = code;
    this.status = status;
  }
}

const ORDER_NO_PATTERN = /^[A-Za-z0-9_-]{4,32}$/;

/** 入参校验：盘点单号。 */
export function validateOrderNo(orderNo: string): string {
  const trimmed = (orderNo ?? '').trim();
  if (!ORDER_NO_PATTERN.test(trimmed)) {
    throw new BlindStocktakeError(
      BlindStocktakeErrorCode.INVALID_ORDER_NO,
      '盘点单号格式非法（4-32 位字母/数字/下划线/中划线）',
    );
  }
  return trimmed;
}

/** 入参校验：实盘数量。 */
export function validateCountedQty(raw: string | number | null | undefined): number {
  if (raw === null || raw === undefined || raw === '') {
    throw new BlindStocktakeError(BlindStocktakeErrorCode.INVALID_QTY, '实盘数量不能为空');
  }
  const num = typeof raw === 'number' ? raw : Number(String(raw).trim());
  if (!Number.isFinite(num) || !Number.isInteger(num) || num < 0) {
    throw new BlindStocktakeError(
      BlindStocktakeErrorCode.INVALID_QTY,
      '实盘数量必须为非负整数',
    );
  }
  return num;
}

/** 组装提交载荷（含幂等键），并做整体校验。 */
export function buildSubmitPayload(
  orderNo: string,
  counted: Record<string, string>,
  lines: BlindStocktakeLine[],
  idempotencyKey: string,
): SubmitBlindStocktakeRequest {
  const safeOrderNo = validateOrderNo(orderNo);
  const payloadLines: SubmitCountedLine[] = [];
  for (const line of lines) {
    const raw = counted[line.lineId];
    if (raw === undefined || raw === '') {
      continue;
    }
    payloadLines.push({ lineId: line.lineId, countedQty: validateCountedQty(raw) });
  }
  if (payloadLines.length === 0) {
    throw new BlindStocktakeError(BlindStocktakeErrorCode.EMPTY_LINES, '至少填写一行实盘数量');
  }
  if (!idempotencyKey || idempotencyKey.trim().length < 8) {
    throw new BlindStocktakeError(BlindStocktakeErrorCode.DUPLICATE_SUBMIT, '幂等键缺失或非法');
  }
  return { orderNo: safeOrderNo, lines: payloadLines, idempotencyKey };
}

/** 生成幂等键（同一盘点单 + 内容稳定）。 */
export function makeIdempotencyKey(orderNo: string, payloadLines: SubmitCountedLine[]): string {
  const body = payloadLines
    .slice()
    .sort((a, b) => a.lineId.localeCompare(b.lineId))
    .map((l) => `${l.lineId}:${l.countedQty}`)
    .join('|');
  return `bst:${orderNo}:${body}`;
}

/** 数据访问层：调用真实后端 API。 */
export class BlindStocktakeRepo {
  constructor(private readonly http: HttpClient) {}

  async fetchOrder(orderNo: string): Promise<BlindStocktakeOrder> {
    const safeOrderNo = validateOrderNo(orderNo);
    try {
      return await this.http.get<BlindStocktakeOrder>('/tnet/blind-stocktake/order', {
        orderNo: safeOrderNo,
      });
    } catch (err) {
      throw toBlindStocktakeError(err);
    }
  }

  async submit(req: SubmitBlindStocktakeRequest): Promise<SubmitBlindStocktakeResponse> {
    try {
      return await this.http.post<SubmitBlindStocktakeResponse>(
        '/tnet/blind-stocktake/submit',
        { orderNo: req.orderNo, lines: req.lines },
        { 'Idempotency-Key': req.idempotencyKey },
      );
    } catch (err) {
      throw toBlindStocktakeError(err);
    }
  }
}

function toBlindStocktakeError(err: unknown): BlindStocktakeError {
  if (err instanceof BlindStocktakeError) {
    return err;
  }
  const anyErr = err as { status?: number; code?: string; message?: string } | null;
  const status = anyErr?.status;
  if (status === 409) {
    return new BlindStocktakeError(
      BlindStocktakeErrorCode.DUPLICATE_SUBMIT,
      '该盘点单已提交，请勿重复提交',
      status,
    );
  }
  if (typeof status === 'number' && status >= 400) {
    return new BlindStocktakeError(
      BlindStocktakeErrorCode.SERVER,
      anyErr?.message ?? `服务端错误(${status})`,
      status,
    );
  }
  return new BlindStocktakeError(
    BlindStocktakeErrorCode.NETWORK,
    anyErr?.message ?? '网络异常，请稍后重试',
  );
}

/** 业务层：加载 + 提交编排。 */
export class BlindStocktakeService {
  private readonly repo: BlindStocktakeRepo;

  constructor(http: HttpClient) {
    this.repo = new BlindStocktakeRepo(http);
  }

  load(orderNo: string): Promise<BlindStocktakeOrder> {
    return this.repo.fetchOrder(orderNo);
  }

  submit(
    orderNo: string,
    counted: Record<string, string>,
    lines: BlindStocktakeLine[],
  ): Promise<SubmitBlindStocktakeResponse> {
    const draft = buildSubmitPayload(orderNo, counted, lines, 'placeholder-key');
    const key = makeIdempotencyKey(draft.orderNo, draft.lines);
    const payload = buildSubmitPayload(orderNo, counted, lines, key);
    return this.repo.submit(payload);
  }
}

export interface BlindStocktakePageProps {
  http: HttpClient;
  initialOrderNo?: string;
}

export function BlindStocktakePage(props: BlindStocktakePageProps): React.ReactElement {
  const service = useMemo(() => new BlindStocktakeService(props.http), [props.http]);
  const [orderNo, setOrderNo] = useState<string>(props.initialOrderNo ?? '');
  const [order, setOrder] = useState<BlindStocktakeOrder | null>(null);
  const [counted, setCounted] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [success, setSuccess] = useState<string>('');

  const loadOrder = useCallback(
    async (target: string) => {
      setError('');
      setSuccess('');
      setLoading(true);
      try {
        const data = await service.load(target);
        setOrder(data);
        const next: Record<string, string> = {};
        for (const line of data.lines) {
          next[line.lineId] = line.countedQty === null ? '' : String(line.countedQty);
        }
        setCounted(next);
      } catch (err) {
        setOrder(null);
        setError(err instanceof BlindStocktakeError ? `${err.code}: ${err.message}` : '加载失败');
      } finally {
        setLoading(false);
      }
    },
    [service],
  );

  useEffect(() => {
    if (props.initialOrderNo) {
      void loadOrder(props.initialOrderNo);
    }
  }, [props.initialOrderNo, loadOrder]);

  const onLoad = useCallback(async () => {
    try {
      const safe = validateOrderNo(orderNo);
      setOrderNo(safe);
      await loadOrder(safe);
    } catch (err) {
      setError(err instanceof BlindStocktakeError ? `${err.code}: ${err.message}` : '加载失败');
    }
  }, [orderNo, loadOrder]);

  const onQtyChange = useCallback((lineId: string, value: string) => {
    setCounted((prev) => ({ ...prev, [lineId]: value }));
  }, []);

  const onSubmit = useCallback(async () => {
    if (!order) {
      setError(`${BlindStocktakeErrorCode.INVALID_ORDER_NO}: 请先加载盘点单`);
      return;
    }
    setError('');
    setSuccess('');
    setSubmitting(true);
    try {
      const res = await service.submit(order.orderNo, counted, order.lines);
      setSuccess(`提交成功：${res.accepted} 行，状态 ${res.status}`);
      setOrder({ ...order, status: res.status });
    } catch (err) {
      setError(err instanceof BlindStocktakeError ? `${err.code}: ${err.message}` : '提交失败');
    } finally {
      setSubmitting(false);
    }
  }, [order, counted, service]);

  return (
    <div className="page-blind-stocktake" data-testid="page-blind-stocktake">
      <header className="page-blind-stocktake__header">
        <h1>盲盘录入</h1>
        <p className="page-blind-stocktake__hint">填写实盘数量后提交，账面数量对盘点人不可见。</p>
      </header>

      <section className="page-blind-stocktake__toolbar">
        <label htmlFor="bst-order-no">盘点单号</label>
        <input
          id="bst-order-no"
          data-testid="bst-order-no"
          value={orderNo}
          onChange={(e) => setOrderNo(e.target.value)}
          placeholder="例如 BST-20240101-001"
        />
        <button type="button" data-testid="bst-load" onClick={() => void onLoad()} disabled={loading}>
          {loading ? '加载中…' : '加载'}
        </button>
      </section>

      {error ? (
        <div className="page-blind-stocktake__error" role="alert" data-testid="bst-error">
          {error}
        </div>
      ) : null}
      {success ? (
        <div className="page-blind-stocktake__success" role="status" data-testid="bst-success">
          {success}
        </div>
      ) : null}

      {order ? (
        <section className="page-blind-stocktake__body">
          <div className="page-blind-stocktake__meta">
            <span>单号：{order.orderNo}</span>
            <span>仓库：{order.warehouseCode}</span>
            <span>状态：{statusLabel(order.status)}</span>
          </div>
          <table className="page-blind-stocktake__table">
            <thead>
              <tr>
                <th>行号</th>
                <th>SKU</th>
                <th>名称</th>
                <th>库位</th>
                <th>实盘数量</th>
              </tr>
            </thead>
            <tbody>
              {order.lines.map((line) => (
                <tr key={line.lineId} data-testid={`bst-row-${line.lineId}`}>
                  <td>{line.lineId}</td>
                  <td>{line.skuCode}</td>
                  <td>{line.skuName}</td>
                  <td>{line.locationCode}</td>
                  <td>
                    <input
                      data-testid={`bst-qty-${line.lineId}`}
                      inputMode="numeric"
                      value={counted[line.lineId] ?? ''}
                      onChange={(e) => onQtyChange(line.lineId, e.target.value)}
                      disabled={order.status === 'SUBMITTED' || order.status === 'APPROVED'}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <button
            type="button"
            data-testid="bst-submit"
            onClick={() => void onSubmit()}
            disabled={submitting || order.status === 'SUBMITTED' || order.status === 'APPROVED'}
          >
            {submitting ? '提交中…' : '提交实盘'}
          </button>
        </section>
      ) : null}
    </div>
  );
}

export default BlindStocktakePage;
