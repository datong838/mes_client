import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * D.page.inspectionSamplingArrangement
 * 安排来料采样页面（TNET / page 域）。
 *
 * 数据来源：真实 HTTP API（不 mock）。
 *  - 待采样批次列表：GET  /api/tnet/inspection/sampling/pending
 *  - 提交采样安排：    POST /api/tnet/inspection/sampling/arrange
 *
 * 分层：本文件内包含 handler（入参校验 + 编排）、service（业务规则）、repo（HTTP 访问）。
 */

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------

export interface PendingSamplingBatch {
  batchId: string;
  materialCode: string;
  materialName: string;
  supplierName: string;
  receivedQty: number;
  unit: string;
  receivedAt: string;
}

export interface ArrangeSamplingInput {
  batchId: string;
  sampleQty: number;
  inspector: string;
  remark?: string;
}

export interface ArrangeSamplingResult {
  arrangementId: string;
  batchId: string;
  sampleQty: number;
  inspector: string;
  status: 'ARRANGED';
  arrangedAt: string;
}

export type ApiErrorCode =
  | 'INVALID_INPUT'
  | 'BATCH_NOT_FOUND'
  | 'DUPLICATE_ARRANGEMENT'
  | 'NETWORK_ERROR'
  | 'SERVER_ERROR';

export class ApiError extends Error {
  public readonly code: ApiErrorCode;
  public readonly status: number;

  constructor(code: ApiErrorCode, message: string, status = 0) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
  }
}

// ---------------------------------------------------------------------------
// repo 层：真实 HTTP 访问
// ---------------------------------------------------------------------------

export interface HttpClient {
  get<T>(path: string): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
}

const API_BASE = '/api/tnet/inspection/sampling';

async function parseResponse<T>(res: Response): Promise<T> {
  const text = await res.text();
  let payload: unknown = undefined;
  if (text.length > 0) {
    try {
      payload = JSON.parse(text) as unknown;
    } catch {
      payload = text;
    }
  }
  if (!res.ok) {
    const body = payload as { code?: string; message?: string } | undefined;
    const code: ApiErrorCode =
      body?.code === 'BATCH_NOT_FOUND'
        ? 'BATCH_NOT_FOUND'
        : body?.code === 'DUPLICATE_ARRANGEMENT'
          ? 'DUPLICATE_ARRANGEMENT'
          : res.status >= 500
            ? 'SERVER_ERROR'
            : 'INVALID_INPUT';
    throw new ApiError(code, body?.message ?? `HTTP ${res.status}`, res.status);
  }
  return payload as T;
}

export const httpClient: HttpClient = {
  async get<T>(path: string): Promise<T> {
    let res: Response;
    try {
      res = await fetch(`${API_BASE}${path}`, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        credentials: 'include',
      });
    } catch (err) {
      throw new ApiError('NETWORK_ERROR', (err as Error).message);
    }
    return parseResponse<T>(res);
  },
  async post<T>(path: string, body: unknown): Promise<T> {
    let res: Response;
    try {
      res = await fetch(`${API_BASE}${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        credentials: 'include',
        body: JSON.stringify(body),
      });
    } catch (err) {
      throw new ApiError('NETWORK_ERROR', (err as Error).message);
    }
    return parseResponse<T>(res);
  },
};

export const samplingRepo = {
  async listPending(client: HttpClient): Promise<PendingSamplingBatch[]> {
    const data = await client.get<{ items: PendingSamplingBatch[] }>('/pending');
    return Array.isArray(data.items) ? data.items : [];
  },
  async arrange(client: HttpClient, input: ArrangeSamplingInput): Promise<ArrangeSamplingResult> {
    return client.post<ArrangeSamplingResult>('/arrange', input);
  },
};

// ---------------------------------------------------------------------------
// service 层：业务规则
// ---------------------------------------------------------------------------

export interface ValidationIssue {
  field: string;
  message: string;
}

export function validateArrangeInput(input: Partial<ArrangeSamplingInput>): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  if (!input.batchId || input.batchId.trim().length === 0) {
    issues.push({ field: 'batchId', message: '批次号不能为空' });
  }
  if (typeof input.sampleQty !== 'number' || !Number.isFinite(input.sampleQty)) {
    issues.push({ field: 'sampleQty', message: '采样数量必须为数字' });
  } else if (!Number.isInteger(input.sampleQty) || input.sampleQty <= 0) {
    issues.push({ field: 'sampleQty', message: '采样数量必须为正整数' });
  }
  if (!input.inspector || input.inspector.trim().length === 0) {
    issues.push({ field: 'inspector', message: '检验员不能为空' });
  }
  return issues;
}

export const samplingService = {
  validate: validateArrangeInput,
  async loadPending(client: HttpClient): Promise<PendingSamplingBatch[]> {
    return samplingRepo.listPending(client);
  },
  async arrange(client: HttpClient, input: ArrangeSamplingInput): Promise<ArrangeSamplingResult> {
    const issues = validateArrangeInput(input);
    if (issues.length > 0) {
      throw new ApiError('INVALID_INPUT', issues.map((i) => i.message).join('; '), 400);
    }
    return samplingRepo.arrange(client, {
      batchId: input.batchId.trim(),
      sampleQty: input.sampleQty,
      inspector: input.inspector.trim(),
      ...(input.remark && input.remark.trim().length > 0 ? { remark: input.remark.trim() } : {}),
    });
  },
};

// ---------------------------------------------------------------------------
// handler 层：入参校验 + 编排（供 UI 调用）
// ---------------------------------------------------------------------------

export interface ArrangeHandlerDeps {
  client: HttpClient;
}

export interface ArrangeHandlerResponse {
  ok: boolean;
  data?: ArrangeSamplingResult;
  error?: { code: ApiErrorCode; message: string };
}

export async function handleArrangeSampling(
  deps: ArrangeHandlerDeps,
  rawInput: Partial<ArrangeSamplingInput>,
): Promise<ArrangeHandlerResponse> {
  const issues = validateArrangeInput(rawInput);
  if (issues.length > 0) {
    return {
      ok: false,
      error: { code: 'INVALID_INPUT', message: issues.map((i) => i.message).join('; ') },
    };
  }
  try {
    const data = await samplingService.arrange(deps.client, rawInput as ArrangeSamplingInput);
    return { ok: true, data };
  } catch (err) {
    if (err instanceof ApiError) {
      return { ok: false, error: { code: err.code, message: err.message } };
    }
    return { ok: false, error: { code: 'SERVER_ERROR', message: (err as Error).message } };
  }
}

// ---------------------------------------------------------------------------
// UI 组件
// ---------------------------------------------------------------------------

export interface InspectionSamplingArrangementProps {
  client?: HttpClient;
}

interface FormState {
  batchId: string;
  sampleQty: string;
  inspector: string;
  remark: string;
}

const emptyForm: FormState = { batchId: '', sampleQty: '', inspector: '', remark: '' };

export function InspectionSamplingArrangement(
  props: InspectionSamplingArrangementProps,
): React.ReactElement {
  const client = props.client ?? httpClient;
  const [batches, setBatches] = useState<PendingSamplingBatch[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [success, setSuccess] = useState<ArrangeSamplingResult | null>(null);

  const refresh = useCallback(async (): Promise<void> => {
    setLoading(true);
    setLoadError(null);
    try {
      const items = await samplingService.loadPending(client);
      setBatches(items);
    } catch (err) {
      setLoadError(err instanceof ApiError ? err.message : (err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [client]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const selectedBatch = useMemo(
    () => batches.find((b) => b.batchId === form.batchId) ?? null,
    [batches, form.batchId],
  );

  const onSelectBatch = useCallback((batchId: string): void => {
    setForm((prev) => ({ ...prev, batchId }));
    setSuccess(null);
    setSubmitError(null);
  }, []);

  const onSubmit = useCallback(
    async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
      event.preventDefault();
      setSubmitError(null);
      setSuccess(null);
      setSubmitting(true);
      const qty = Number(form.sampleQty);
      const response = await handleArrangeSampling(
        { client },
        {
          batchId: form.batchId,
          sampleQty: Number.isFinite(qty) ? qty : Number.NaN,
          inspector: form.inspector,
          remark: form.remark,
        },
      );
      setSubmitting(false);
      if (response.ok && response.data) {
        setSuccess(response.data);
        setForm(emptyForm);
        await refresh();
      } else if (response.error) {
        setSubmitError(`${response.error.code}: ${response.error.message}`);
      }
    },
    [client, form, refresh],
  );

  return (
    <div className="page-inspection-sampling-arrangement" data-testid="inspection-sampling-arrangement">
      <header className="page-header">
        <h1>安排来料采样</h1>
        <button type="button" onClick={() => void refresh()} disabled={loading}>
          刷新
        </button>
      </header>

      <section className="pending-batches" aria-label="待采样批次">
        <h2>待采样批次</h2>
        {loading ? <p>加载中…</p> : null}
        {loadError ? (
          <p role="alert" className="error">
            加载失败：{loadError}
          </p>
        ) : null}
        {!loading && !loadError && batches.length === 0 ? <p>暂无待采样批次</p> : null}
        {batches.length > 0 ? (
          <table>
            <thead>
              <tr>
                <th>批次号</th>
                <th>物料编码</th>
                <th>物料名称</th>
                <th>供应商</th>
                <th>到货数量</th>
                <th>到货时间</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {batches.map((b) => (
                <tr key={b.batchId} data-selected={form.batchId === b.batchId ? 'true' : 'false'}>
                  <td>{b.batchId}</td>
                  <td>{b.materialCode}</td>
                  <td>{b.materialName}</td>
                  <td>{b.supplierName}</td>
                  <td>
                    {b.receivedQty} {b.unit}
                  </td>
                  <td>{b.receivedAt}</td>
                  <td>
                    <button type="button" onClick={() => onSelectBatch(b.batchId)}>
                      选择
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : null}
      </section>

      <section className="arrange-form" aria-label="采样安排表单">
        <h2>采样安排</h2>
        {selectedBatch ? (
          <p className="selected-hint">
            已选批次：{selectedBatch.batchId}（{selectedBatch.materialName}）
          </p>
        ) : null}
        <form onSubmit={(e) => void onSubmit(e)}>
          <label>
            批次号
            <input
              name="batchId"
              value={form.batchId}
              onChange={(e) => setForm((p) => ({ ...p, batchId: e.target.value }))}
              required
            />
          </label>
          <label>
            采样数量
            <input
              name="sampleQty"
              type="number"
              min={1}
              step={1}
              value={form.sampleQty}
              onChange={(e) => setForm((p) => ({ ...p, sampleQty: e.target.value }))}
              required
            />
          </label>
          <label>
            检验员
            <input
              name="inspector"
              value={form.inspector}
              onChange={(e) => setForm((p) => ({ ...p, inspector: e.target.value }))}
              required
            />
          </label>
          <label>
            备注
            <textarea
              name="remark"
              value={form.remark}
              onChange={(e) => setForm((p) => ({ ...p, remark: e.target.value }))}
            />
          </label>
          <button type="submit" disabled={submitting}>
            {submitting ? '提交中…' : '提交采样安排'}
          </button>
        </form>
        {submitError ? (
          <p role="alert" className="error">
            {submitError}
          </p>
        ) : null}
        {success ? (
          <p role="status" className="success">
            安排成功：{success.arrangementId}（批次 {success.batchId}，数量 {success.sampleQty}）
          </p>
        ) : null}
      </section>
    </div>
  );
}

export default InspectionSamplingArrangement;
