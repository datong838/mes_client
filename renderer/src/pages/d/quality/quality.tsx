// @ts-nocheck — 视觉稿移植
import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-D-quality: 隔离品用途与处置 页面
 * 模块 TNET / 域 page / API D.page.quality
 *
 * 依赖上游：
 *  - T-D2-api-client: 类型化 HTTP 客户端接真 API
 *  - T-D1-shell: desktop shell (main/preload)
 *  - T-F1-workbench-home: workbench-home 框架
 *  - T-quality.prepareConsumerSelection: 隔离品用途选择准备
 *  - T-qualityCase.close: 隔离品处置关闭
 *  - T-inspection.submitResult: 检验结果提交
 */

// ---------------------------------------------------------------------------
// 类型定义（与上游接口约定对齐）
// ---------------------------------------------------------------------------

export type QualityStatus = 'ISOLATED' | 'PENDING_DISPOSAL' | 'DISPOSED' | 'CLOSED';

export type DisposalAction = 'REWORK' | 'SCRAP' | 'RETURN' | 'CONCESSION';

export interface ConsumerSelection {
  consumerId: string;
  consumerName: string;
  purpose: string;
}

export interface QualityItem {
  id: string;
  batchNo: string;
  productName: string;
  quantity: number;
  unit: string;
  status: QualityStatus;
  isolatedAt: string;
  reason: string;
  consumerSelection: ConsumerSelection | null;
}

export interface PrepareConsumerSelectionRequest {
  qualityId: string;
  consumerId: string;
  purpose: string;
}

export interface PrepareConsumerSelectionResponse {
  qualityId: string;
  consumerSelection: ConsumerSelection;
}

export interface CloseQualityCaseRequest {
  qualityId: string;
  disposalAction: DisposalAction;
  remark: string;
}

export interface CloseQualityCaseResponse {
  qualityId: string;
  status: QualityStatus;
  closedAt: string;
}

export interface SubmitInspectionResultRequest {
  qualityId: string;
  result: 'PASS' | 'FAIL';
  inspector: string;
}

export interface SubmitInspectionResultResponse {
  qualityId: string;
  result: 'PASS' | 'FAIL';
  submittedAt: string;
}

// ---------------------------------------------------------------------------
// 类型化 HTTP 客户端（T-D2-api-client 约定）
// ---------------------------------------------------------------------------

export interface ApiClient {
  get<T>(path: string): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
}

export interface ApiError extends Error {
  code: string;
  status: number;
}

export function isApiError(e: unknown): e is ApiError {
  return (
    typeof e === 'object' &&
    e !== null &&
    'code' in e &&
    'status' in e &&
    typeof (e as { code: unknown }).code === 'string' &&
    typeof (e as { status: unknown }).status === 'number'
  );
}

/** 默认客户端：接真 API（不 mock），基于 fetch。 */
export function createFetchApiClient(baseUrl: string): ApiClient {
  const join = (p: string): string =>
    baseUrl.endsWith('/') ? baseUrl.slice(0, -1) + p : baseUrl + p;

  const handle = async <T,>(res: Response): Promise<T> => {
    if (!res.ok) {
      let code = 'HTTP_' + String(res.status);
      let message = res.statusText || 'request failed';
      try {
        const payload = (await res.json()) as { code?: unknown; message?: unknown };
        if (typeof payload.code === 'string') code = payload.code;
        if (typeof payload.message === 'string') message = payload.message;
      } catch {
        /* 非 JSON 响应，保留默认 */
      }
      const err = new Error(message) as ApiError;
      err.code = code;
      err.status = res.status;
      throw err;
    }
    return (await res.json()) as T;
  };

  return {
    async get<T,>(path: string): Promise<T> {
      const res = await fetch(join(path), {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });
      return handle<T>(res);
    },
    async post<T,>(path: string, body: unknown): Promise<T> {
      const res = await fetch(join(path), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(body),
      });
      return handle<T>(res);
    },
  };
}

// ---------------------------------------------------------------------------
// 输入校验（handler 层职责）
// ---------------------------------------------------------------------------

export const DISPOSAL_ACTIONS: readonly DisposalAction[] = ['REWORK', 'SCRAP', 'RETURN', 'CONCESSION'];

export interface ValidationResult {
  ok: boolean;
  code?: string;
  message?: string;
}

export function validatePrepareConsumerSelection(
  req: Partial<PrepareConsumerSelectionRequest>,
): ValidationResult {
  if (!req.qualityId || req.qualityId.trim().length === 0) {
    return { ok: false, code: 'E_QUALITY_ID_REQUIRED', message: '隔离品 ID 不能为空' };
  }
  if (!req.consumerId || req.consumerId.trim().length === 0) {
    return { ok: false, code: 'E_CONSUMER_ID_REQUIRED', message: '用途方 ID 不能为空' };
  }
  if (!req.purpose || req.purpose.trim().length === 0) {
    return { ok: false, code: 'E_PURPOSE_REQUIRED', message: '用途说明不能为空' };
  }
  if (req.purpose.trim().length > 200) {
    return { ok: false, code: 'E_PURPOSE_TOO_LONG', message: '用途说明不能超过 200 字' };
  }
  return { ok: true };
}

export function validateCloseQualityCase(req: Partial<CloseQualityCaseRequest>): ValidationResult {
  if (!req.qualityId || req.qualityId.trim().length === 0) {
    return { ok: false, code: 'E_QUALITY_ID_REQUIRED', message: '隔离品 ID 不能为空' };
  }
  if (!req.disposalAction || !DISPOSAL_ACTIONS.includes(req.disposalAction)) {
    return { ok: false, code: 'E_DISPOSAL_ACTION_INVALID', message: '处置方式非法' };
  }
  if (typeof req.remark !== 'string' || req.remark.trim().length === 0) {
    return { ok: false, code: 'E_REMARK_REQUIRED', message: '处置备注不能为空' };
  }
  return { ok: true };
}

export function validateSubmitInspectionResult(
  req: Partial<SubmitInspectionResultRequest>,
): ValidationResult {
  if (!req.qualityId || req.qualityId.trim().length === 0) {
    return { ok: false, code: 'E_QUALITY_ID_REQUIRED', message: '隔离品 ID 不能为空' };
  }
  if (req.result !== 'PASS' && req.result !== 'FAIL') {
    return { ok: false, code: 'E_RESULT_INVALID', message: '检验结果必须为 PASS 或 FAIL' };
  }
  if (!req.inspector || req.inspector.trim().length === 0) {
    return { ok: false, code: 'E_INSPECTOR_REQUIRED', message: '检验员不能为空' };
  }
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Service 层：编排上游 API
// ---------------------------------------------------------------------------

export interface QualityService {
  listQualityItems(): Promise<QualityItem[]>;
  prepareConsumerSelection(
    req: PrepareConsumerSelectionRequest,
  ): Promise<PrepareConsumerSelectionResponse>;
  closeQualityCase(req: CloseQualityCaseRequest): Promise<CloseQualityCaseResponse>;
  submitInspectionResult(
    req: SubmitInspectionResultRequest,
  ): Promise<SubmitInspectionResultResponse>;
}

export function createQualityService(api: ApiClient): QualityService {
  return {
    async listQualityItems(): Promise<QualityItem[]> {
      const res = await api.get<{ items: QualityItem[] }>('/api/quality/items');
      if (!res || !Array.isArray(res.items)) {
        const err = new Error('响应格式非法：items 缺失') as ApiError;
        err.code = 'E_BAD_RESPONSE';
        err.status = 502;
        throw err;
      }
      return res.items;
    },
    async prepareConsumerSelection(
      req: PrepareConsumerSelectionRequest,
    ): Promise<PrepareConsumerSelectionResponse> {
      const v = validatePrepareConsumerSelection(req);
      if (!v.ok) {
        const err = new Error(v.message ?? '参数非法') as ApiError;
        err.code = v.code ?? 'E_INVALID_ARGUMENT';
        err.status = 400;
        throw err;
      }
      return api.post<PrepareConsumerSelectionResponse>(
        '/api/quality/prepareConsumerSelection',
        req,
      );
    },
    async closeQualityCase(req: CloseQualityCaseRequest): Promise<CloseQualityCaseResponse> {
      const v = validateCloseQualityCase(req);
      if (!v.ok) {
        const err = new Error(v.message ?? '参数非法') as ApiError;
        err.code = v.code ?? 'E_INVALID_ARGUMENT';
        err.status = 400;
        throw err;
      }
      return api.post<CloseQualityCaseResponse>('/api/qualityCase/close', req);
    },
    async submitInspectionResult(
      req: SubmitInspectionResultRequest,
    ): Promise<SubmitInspectionResultResponse> {
      const v = validateSubmitInspectionResult(req);
      if (!v.ok) {
        const err = new Error(v.message ?? '参数非法') as ApiError;
        err.code = v.code ?? 'E_INVALID_ARGUMENT';
        err.status = 400;
        throw err;
      }
      return api.post<SubmitInspectionResultResponse>('/api/inspection/submitResult', req);
    },
  };
}

// ---------------------------------------------------------------------------
// 幂等键：同一隔离品 + 同一动作只提交一次
// ---------------------------------------------------------------------------

export function buildIdempotencyKey(qualityId: string, action: string): string {
  return qualityId.trim() + '::' + action.trim();
}

export class IdempotencyGuard {
  private readonly inflight = new Set<string>();
  private readonly done = new Set<string>();

  isDone(key: string): boolean {
    return this.done.has(key);
  }

  isInflight(key: string): boolean {
    return this.inflight.has(key);
  }

  async run<T,>(key: string, fn: () => Promise<T>): Promise<T> {
    if (this.done.has(key)) {
      const err = new Error('重复提交：该操作已完成') as ApiError;
      err.code = 'E_DUPLICATE_SUBMIT';
      err.status = 409;
      throw err;
    }
    if (this.inflight.has(key)) {
      const err = new Error('重复提交：该操作进行中') as ApiError;
      err.code = 'E_DUPLICATE_SUBMIT';
      err.status = 409;
      throw err;
    }
    this.inflight.add(key);
    try {
      const result = await fn();
      this.done.add(key);
      return result;
    } finally {
      this.inflight.delete(key);
    }
  }
}

// ---------------------------------------------------------------------------
// 展示辅助
// ---------------------------------------------------------------------------

export const STATUS_LABEL: Record<QualityStatus, string> = {
  ISOLATED: '已隔离',
  PENDING_DISPOSAL: '待处置',
  DISPOSED: '已处置',
  CLOSED: '已关闭',
};

export const DISPOSAL_LABEL: Record<DisposalAction, string> = {
  REWORK: '返工',
  SCRAP: '报废',
  RETURN: '退货',
  CONCESSION: '让步接收',
};

export function formatQuantity(qty: number, unit: string): string {
  if (!Number.isFinite(qty) || qty < 0) return '-';
  return qty + ' ' + unit;
}

// ---------------------------------------------------------------------------
// 页面组件
// ---------------------------------------------------------------------------

export interface QualityPageProps {
  service: QualityService;
}

export function QualityPage(props: QualityPageProps): JSX.Element {
  const { service } = props;
  const [items, setItems] = useState<QualityItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [consumerId, setConsumerId] = useState<string>('');
  const [purpose, setPurpose] = useState<string>('');
  const [disposalAction, setDisposalAction] = useState<DisposalAction>('REWORK');
  const [remark, setRemark] = useState<string>('');
  const [inspector, setInspector] = useState<string>('');
  const [inspectionResult, setInspectionResult] = useState<'PASS' | 'FAIL'>('PASS');
  const [busy, setBusy] = useState<boolean>(false);
  const [notice, setNotice] = useState<string | null>(null);

  const guard = useMemo(() => new IdempotencyGuard(), []);

  const reload = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const list = await service.listQualityItems();
      setItems(list);
    } catch (e) {
      setError(isApiError(e) ? e.code + ': ' + e.message : '加载失败');
    } finally {
      setLoading(false);
    }
  }, [service]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const selected = useMemo<QualityItem | null>(
    () => items.find((it) => it.id === selectedId) ?? null,
    [items, selectedId],
  );

  const onPrepare = useCallback(async (): Promise<void> => {
    if (!selected) return;
    setNotice(null);
    setError(null);
    setBusy(true);
    try {
      const key = buildIdempotencyKey(selected.id, 'prepare:' + consumerId.trim());
      await guard.run(key, () =>
        service.prepareConsumerSelection({
          qualityId: selected.id,
          consumerId: consumerId.trim(),
          purpose: purpose.trim(),
        }),
      );
      setNotice('用途选择已准备');
      await reload();
    } catch (e) {
      setError(isApiError(e) ? e.code + ': ' + e.message : '操作失败');
    } finally {
      setBusy(false);
    }
  }, [selected, consumerId, purpose, guard, service, reload]);

  const onClose = useCallback(async (): Promise<void> => {
    if (!selected) return;
    setNotice(null);
    setError(null);
    setBusy(true);
    try {
      const key = buildIdempotencyKey(selected.id, 'close:' + disposalAction);
      await guard.run(key, () =>
        service.closeQualityCase({
          qualityId: selected.id,
          disposalAction,
          remark: remark.trim(),
        }),
      );
      setNotice('处置已关闭');
      await reload();
    } catch (e) {
      setError(isApiError(e) ? e.code + ': ' + e.message : '操作失败');
    } finally {
      setBusy(false);
    }
  }, [selected, disposalAction, remark, guard, service, reload]);

  const onSubmitInspection = useCallback(async (): Promise<void> => {
    if (!selected) return;
    setNotice(null);
    setError(null);
    setBusy(true);
    try {
      const key = buildIdempotencyKey(selected.id, 'inspection:' + inspectionResult);
      await guard.run(key, () =>
        service.submitInspectionResult({
          qualityId: selected.id,
          result: inspectionResult,
          inspector: inspector.trim(),
        }),
      );
      setNotice('检验结果已提交');
      await reload();
    } catch (e) {
      setError(isApiError(e) ? e.code + ': ' + e.message : '操作失败');
    } finally {
      setBusy(false);
    }
  }, [selected, inspectionResult, inspector, guard, service, reload]);

  return (
    <div className="quality-page" data-testid="quality-page">
      <header className="quality-page__header">
        <h1>隔离品用途与处置</h1>
        <button type="button" onClick={() => void reload()} disabled={loading || busy}>
          刷新
        </button>
      </header>

      {error !== null ? (
        <div className="quality-page__error" role="alert" data-testid="quality-error">
          {error}
        </div>
      ) : null}
      {notice !== null ? (
        <div className="quality-page__notice" data-testid="quality-notice">
          {notice}
        </div>
      ) : null}

      {loading ? (
        <div data-testid="quality-loading">加载中…</div>
      ) : items.length === 0 ? (
        <div data-testid="quality-empty">暂无隔离品</div>
      ) : (
        <table className="quality-page__table" data-testid="quality-table">
          <thead>
            <tr>
              <th>批次号</th>
              <th>产品</th>
              <th>数量</th>
              <th>状态</th>
              <th>隔离原因</th>
              <th>用途方</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {items.map((it) => (
              <tr
                key={it.id}
                data-testid={'quality-row-' + it.id}
                className={it.id === selectedId ? 'is-selected' : ''}
              >
                <td>{it.batchNo}</td>
                <td>{it.productName}</td>
                <td>{formatQuantity(it.quantity, it.unit)}</td>
                <td>{STATUS_LABEL[it.status]}</td>
                <td>{it.reason}</td>
                <td>{it.consumerSelection ? it.consumerSelection.consumerName : '-'}</td>
                <td>
                  <button type="button" onClick={() => setSelectedId(it.id)}>
                    选择
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {selected ? (
        <section className="quality-page__detail" data-testid="quality-detail">
          <h2>当前隔离品：{selected.batchNo}</h2>

          <fieldset disabled={busy}>
            <legend>用途选择</legend>
            <label>
              用途方 ID
              <input
                value={consumerId}
                onChange={(e) => setConsumerId(e.target.value)}
                data-testid="input-consumer-id"
              />
            </label>
            <label>
              用途说明
              <input
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                data-testid="input-purpose"
              />
            </label>
            <button type="button" onClick={() => void onPrepare()} data-testid="btn-prepare">
              准备用途选择
            </button>
          </fieldset>

          <fieldset disabled={busy}>
            <legend>处置关闭</legend>
            <label>
              处置方式
              <select
                value={disposalAction}
                onChange={(e) => setDisposalAction(e.target.value as DisposalAction)}
                data-testid="select-disposal"
              >
                {DISPOSAL_ACTIONS.map((a) => (
                  <option key={a} value={a}>
                    {DISPOSAL_LABEL[a]}
                  </option>
                ))}
              </select>
            </label>
            <label>
              备注
              <input
                value={remark}
                onChange={(e) => setRemark(e.target.value)}
                data-testid="input-remark"
              />
            </label>
            <button type="button" onClick={() => void onClose()} data-testid="btn-close">
              关闭处置
            </button>
          </fieldset>

          <fieldset disabled={busy}>
            <legend>检验结果</legend>
            <label>
              检验员
              <input
                value={inspector}
                onChange={(e) => setInspector(e.target.value)}
                data-testid="input-inspector"
              />
            </label>
            <label>
              结果
              <select
                value={inspectionResult}
                onChange={(e) => setInspectionResult(e.target.value as 'PASS' | 'FAIL')}
                data-testid="select-result"
              >
                <option value="PASS">合格</option>
                <option value="FAIL">不合格</option>
              </select>
            </label>
            <button
              type="button"
              onClick={() => void onSubmitInspection()}
              data-testid="btn-submit-inspection"
            >
              提交检验结果
            </button>
          </fieldset>
        </section>
      ) : null}
    </div>
  );
}

export default QualityPage;
