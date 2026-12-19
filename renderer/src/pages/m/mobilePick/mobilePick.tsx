import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { statusLabel } from '../../../lib/statusLabel.js';

/**
 * M.page.mobilePick —— 待拣批次（移动端拣货）页面
 *
 * 依赖约定：
 *  - T-D2-api-client：类型化 HTTP 客户端接真 API（本文件通过注入的 apiClient 使用，不 mock）
 *  - T-M1-shell：client/renderer/src/shell/m/shell.tsx
 *  - T-F1-workbench-home：client/renderer/src/framework/workbench-home/index.ts
 */

export interface PickBatchItem {
  /** 批次行唯一键 */
  lineId: string;
  /** 商品编码 */
  skuCode: string;
  /** 商品名称 */
  skuName: string;
  /** 库位 */
  locationCode: string;
  /** 应拣数量 */
  expectedQty: number;
  /** 已拣数量 */
  pickedQty: number;
}

export interface PickBatch {
  /** 批次号 */
  batchNo: string;
  /** 波次号 */
  waveNo: string;
  /** 状态 */
  status: 'PENDING' | 'PICKING' | 'DONE';
  /** 创建时间（ISO） */
  createdAt: string;
  /** 明细行 */
  items: PickBatchItem[];
}

export interface PickSubmitPayload {
  batchNo: string;
  lineId: string;
  pickedQty: number;
  /** 幂等键，重复提交同一 requestId 服务端应返回同一结果 */
  requestId: string;
}

export interface PickSubmitResult {
  batchNo: string;
  lineId: string;
  pickedQty: number;
  requestId: string;
  /** 服务端是否判定为重复提交（幂等命中） */
  duplicated: boolean;
}

/** 类型化 HTTP 客户端最小接口（由 T-D2-api-client 提供实现） */
export interface ApiClient {
  get<T>(path: string, query?: Record<string, string | number>): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
}

export type MobilePickErrorCode =
  | 'INVALID_BATCH_NO'
  | 'INVALID_LINE_ID'
  | 'INVALID_QTY'
  | 'INVALID_REQUEST_ID'
  | 'QTY_EXCEEDS_EXPECTED'
  | 'NETWORK_ERROR';

export class MobilePickError extends Error {
  public readonly code: MobilePickErrorCode;

  constructor(code: MobilePickErrorCode, message: string) {
    super(message);
    this.name = 'MobilePickError';
    this.code = code;
  }
}

const BATCH_LIST_PATH = '/tnet/page/mobilePick/batches';
const PICK_SUBMIT_PATH = '/tnet/page/mobilePick/submit';

export function validateBatchNo(batchNo: string): void {
  if (typeof batchNo !== 'string' || batchNo.trim().length === 0) {
    throw new MobilePickError('INVALID_BATCH_NO', '批次号不能为空');
  }
}

export function validateLineId(lineId: string): void {
  if (typeof lineId !== 'string' || lineId.trim().length === 0) {
    throw new MobilePickError('INVALID_LINE_ID', '明细行 ID 不能为空');
  }
}

export function validatePickedQty(pickedQty: number, expectedQty: number): void {
  if (typeof pickedQty !== 'number' || !Number.isFinite(pickedQty) || !Number.isInteger(pickedQty)) {
    throw new MobilePickError('INVALID_QTY', '拣货数量必须为整数');
  }
  if (pickedQty <= 0) {
    throw new MobilePickError('INVALID_QTY', '拣货数量必须大于 0');
  }
  if (pickedQty > expectedQty) {
    throw new MobilePickError('QTY_EXCEEDS_EXPECTED', '拣货数量不能超过应拣数量');
  }
}

export function validateRequestId(requestId: string): void {
  if (typeof requestId !== 'string' || requestId.trim().length === 0) {
    throw new MobilePickError('INVALID_REQUEST_ID', '幂等键 requestId 不能为空');
  }
}

/** 生成幂等键（同一行同一数量在同一会话内复用） */
export function buildRequestId(batchNo: string, lineId: string, pickedQty: number): string {
  return `${batchNo}::${lineId}::${pickedQty}`;
}

/** service：拉取待拣批次列表 */
export async function fetchPendingBatches(api: ApiClient): Promise<PickBatch[]> {
  try {
    const data = await api.get<PickBatch[]>(BATCH_LIST_PATH, { status: 'PENDING' });
    if (!Array.isArray(data)) {
      throw new MobilePickError('NETWORK_ERROR', '批次列表返回格式非法');
    }
    return data;
  } catch (err) {
    if (err instanceof MobilePickError) {
      throw err;
    }
    throw new MobilePickError('NETWORK_ERROR', `拉取待拣批次失败: ${(err as Error).message}`);
  }
}

/** service：提交拣货（含入参校验 + 幂等键） */
export async function submitPick(
  api: ApiClient,
  payload: PickSubmitPayload,
  expectedQty: number,
): Promise<PickSubmitResult> {
  validateBatchNo(payload.batchNo);
  validateLineId(payload.lineId);
  validatePickedQty(payload.pickedQty, expectedQty);
  validateRequestId(payload.requestId);

  try {
    const result = await api.post<PickSubmitResult>(PICK_SUBMIT_PATH, {
      batchNo: payload.batchNo,
      lineId: payload.lineId,
      pickedQty: payload.pickedQty,
      requestId: payload.requestId,
    });
    if (!result || typeof result !== 'object') {
      throw new MobilePickError('NETWORK_ERROR', '提交结果返回格式非法');
    }
    return result;
  } catch (err) {
    if (err instanceof MobilePickError) {
      throw err;
    }
    throw new MobilePickError('NETWORK_ERROR', `提交拣货失败: ${(err as Error).message}`);
  }
}

export interface MobilePickPageProps {
  api: ApiClient;
}

export function MobilePickPage({ api }: MobilePickPageProps): React.ReactElement {
  const [batches, setBatches] = useState<PickBatch[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [activeBatchNo, setActiveBatchNo] = useState<string | null>(null);
  const [qtyDraft, setQtyDraft] = useState<Record<string, string>>({});
  const [submittingLineId, setSubmittingLineId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchPendingBatches(api);
      setBatches(list);
      if (list.length > 0) {
        setActiveBatchNo((prev) => prev ?? list[0].batchNo);
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    void load();
  }, [load]);

  const activeBatch = useMemo<PickBatch | null>(() => {
    if (activeBatchNo === null) {
      return null;
    }
    return batches.find((b) => b.batchNo === activeBatchNo) ?? null;
  }, [batches, activeBatchNo]);

  const onQtyChange = useCallback((lineId: string, value: string): void => {
    setQtyDraft((prev) => ({ ...prev, [lineId]: value }));
  }, []);

  const onSubmitLine = useCallback(
    async (batch: PickBatch, item: PickBatchItem): Promise<void> => {
      const raw = qtyDraft[item.lineId] ?? String(item.expectedQty - item.pickedQty);
      const pickedQty = Number(raw);
      setSubmittingLineId(item.lineId);
      setMessage(null);
      setError(null);
      try {
        const result = await submitPick(
          api,
          {
            batchNo: batch.batchNo,
            lineId: item.lineId,
            pickedQty,
            requestId: buildRequestId(batch.batchNo, item.lineId, pickedQty),
          },
          item.expectedQty,
        );
        setMessage(
          result.duplicated
            ? `行 ${item.skuCode} 已提交过（幂等命中），数量 ${result.pickedQty}`
            : `行 ${item.skuCode} 提交成功，数量 ${result.pickedQty}`,
        );
        await load();
      } catch (err) {
        const e = err as MobilePickError;
        // H14 方案 §3.2：错误条只显示业务消息，码名不渲染给用户
        setError(e.message);
      } finally {
        setSubmittingLineId(null);
      }
    },
    [api, qtyDraft, load],
  );

  return (
    <div className="m-mobile-pick" data-testid="m-mobile-pick">
      <header className="m-mobile-pick__header">
        <h1>待拣批次</h1>
        <button type="button" onClick={() => void load()} disabled={loading}>
          {loading ? '刷新中…' : '刷新'}
        </button>
      </header>

      {error !== null ? (
        <div className="m-mobile-pick__error" role="alert" data-testid="m-mobile-pick-error">
          {error}
        </div>
      ) : null}

      {message !== null ? (
        <div className="m-mobile-pick__message" data-testid="m-mobile-pick-message">
          {message}
        </div>
      ) : null}

      {batches.length === 0 && !loading ? (
        <div className="m-mobile-pick__empty" data-testid="m-mobile-pick-empty">
          暂无待拣批次
        </div>
      ) : null}

      <nav className="m-mobile-pick__batches">
        {batches.map((batch) => (
          <button
            key={batch.batchNo}
            type="button"
            className={
              batch.batchNo === activeBatchNo
                ? 'm-mobile-pick__batch m-mobile-pick__batch--active'
                : 'm-mobile-pick__batch'
            }
            onClick={() => setActiveBatchNo(batch.batchNo)}
          >
            <span className="m-mobile-pick__batch-no">{batch.batchNo}</span>
            <span className="m-mobile-pick__batch-wave">波次 {batch.waveNo}</span>
            <span className="m-mobile-pick__batch-status">{statusLabel(batch.status)}</span>
          </button>
        ))}
      </nav>

      {activeBatch !== null ? (
        <section className="m-mobile-pick__detail" data-testid="m-mobile-pick-detail">
          <h2>批次 {activeBatch.batchNo}</h2>
          <ul className="m-mobile-pick__lines">
            {activeBatch.items.map((item) => {
              const remaining = item.expectedQty - item.pickedQty;
              const draft = qtyDraft[item.lineId] ?? String(remaining);
              return (
                <li key={item.lineId} className="m-mobile-pick__line" data-testid={`line-${item.lineId}`}>
                  <div className="m-mobile-pick__line-info">
                    <span className="m-mobile-pick__sku">{item.skuCode}</span>
                    <span className="m-mobile-pick__name">{item.skuName}</span>
                    <span className="m-mobile-pick__loc">库位 {item.locationCode}</span>
                    <span className="m-mobile-pick__qty">
                      应拣 {item.expectedQty} / 已拣 {item.pickedQty} / 待拣 {remaining}
                    </span>
                  </div>
                  <div className="m-mobile-pick__line-action">
                    <input
                      type="number"
                      min={1}
                      max={item.expectedQty}
                      value={draft}
                      aria-label={`拣货数量-${item.skuCode}`}
                      onChange={(e) => onQtyChange(item.lineId, e.target.value)}
                    />
                    <button
                      type="button"
                      disabled={submittingLineId === item.lineId || remaining <= 0}
                      onClick={() => void onSubmitLine(activeBatch, item)}
                    >
                      {submittingLineId === item.lineId ? '提交中…' : '确认拣货'}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

export default MobilePickPage;
