import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-D-productionAllocation
 * API: D.page.productionAllocation (module TNET, domain page)
 *
 * 页面：安排生产需求
 * - 通过类型化 HTTP 客户端（T-D2-api-client）接真 API，不 mock。
 * - 页面长相对应原型「安排生产需求」域：需求列表 + 分配表单 + 提交结果。
 */

export interface ProductionDemand {
  id: string;
  demandNo: string;
  productCode: string;
  productName: string;
  quantity: number;
  unit: string;
  dueDate: string;
  status: 'PENDING' | 'ALLOCATED' | 'IN_PRODUCTION' | 'DONE';
}

export interface AllocationPayload {
  demandId: string;
  lineCode: string;
  plannedStart: string;
  plannedEnd: string;
  quantity: number;
  operator: string;
}

export interface AllocationResult {
  allocationId: string;
  demandId: string;
  lineCode: string;
  status: 'ALLOCATED';
  createdAt: string;
}

export interface ApiErrorShape {
  code: string;
  message: string;
}

export class ApiError extends Error {
  public readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
  }
}

/** 类型化 HTTP 客户端最小接口（由 T-D2-api-client 提供实现）。 */
export interface TypedHttpClient {
  get<T>(path: string, query?: Record<string, string | number | boolean>): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
}

export interface ProductionAllocationApi {
  listDemands(): Promise<ProductionDemand[]>;
  allocate(payload: AllocationPayload): Promise<AllocationResult>;
}

export const PRODUCTION_ALLOCATION_ENDPOINTS = {
  listDemands: '/api/tnet/production/demands',
  allocate: '/api/tnet/production/allocations',
} as const;

export function createProductionAllocationApi(client: TypedHttpClient): ProductionAllocationApi {
  return {
    async listDemands(): Promise<ProductionDemand[]> {
      const res = await client.get<{ items: ProductionDemand[] }>(
        PRODUCTION_ALLOCATION_ENDPOINTS.listDemands,
      );
      if (!res || !Array.isArray(res.items)) {
        throw new ApiError('E_BAD_RESPONSE', '需求列表响应格式非法');
      }
      return res.items;
    },
    async allocate(payload: AllocationPayload): Promise<AllocationResult> {
      const res = await client.post<AllocationResult>(
        PRODUCTION_ALLOCATION_ENDPOINTS.allocate,
        payload,
      );
      if (!res || typeof res.allocationId !== 'string') {
        throw new ApiError('E_BAD_RESPONSE', '分配响应格式非法');
      }
      return res;
    },
  };
}

/* ------------------------------ 输入校验 ------------------------------ */

export interface ValidationIssue {
  field: string;
  code: string;
  message: string;
}

export interface ValidationOutcome {
  ok: boolean;
  issues: ValidationIssue[];
}

const LINE_CODE_RE = /^[A-Z0-9-]{2,16}$/;
const OPERATOR_RE = /^[\w\u4e00-\u9fa5.-]{2,32}$/;
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2})?)?$/;

export function validateAllocationPayload(
  payload: Partial<AllocationPayload>,
  demand?: ProductionDemand,
): ValidationOutcome {
  const issues: ValidationIssue[] = [];

  if (!payload.demandId || typeof payload.demandId !== 'string') {
    issues.push({ field: 'demandId', code: 'E_REQUIRED', message: '需求 ID 必填' });
  }
  if (!payload.lineCode || !LINE_CODE_RE.test(payload.lineCode)) {
    issues.push({
      field: 'lineCode',
      code: 'E_INVALID_LINE',
      message: '产线编码需为 2-16 位大写字母/数字/短横线',
    });
  }
  if (!payload.operator || !OPERATOR_RE.test(payload.operator)) {
    issues.push({
      field: 'operator',
      code: 'E_INVALID_OPERATOR',
      message: '操作人需为 2-32 位合法字符',
    });
  }
  if (!payload.plannedStart || !ISO_DATE_RE.test(payload.plannedStart)) {
    issues.push({
      field: 'plannedStart',
      code: 'E_INVALID_DATE',
      message: '计划开始时间格式非法',
    });
  }
  if (!payload.plannedEnd || !ISO_DATE_RE.test(payload.plannedEnd)) {
    issues.push({
      field: 'plannedEnd',
      code: 'E_INVALID_DATE',
      message: '计划结束时间格式非法',
    });
  }
  if (
    payload.plannedStart &&
    payload.plannedEnd &&
    ISO_DATE_RE.test(payload.plannedStart) &&
    ISO_DATE_RE.test(payload.plannedEnd) &&
    new Date(payload.plannedStart).getTime() > new Date(payload.plannedEnd).getTime()
  ) {
    issues.push({
      field: 'plannedEnd',
      code: 'E_DATE_ORDER',
      message: '计划结束时间不得早于开始时间',
    });
  }
  if (
    typeof payload.quantity !== 'number' ||
    !Number.isFinite(payload.quantity) ||
    payload.quantity <= 0 ||
    !Number.isInteger(payload.quantity)
  ) {
    issues.push({
      field: 'quantity',
      code: 'E_INVALID_QUANTITY',
      message: '分配数量需为正整数',
    });
  } else if (demand && payload.quantity > demand.quantity) {
    issues.push({
      field: 'quantity',
      code: 'E_QUANTITY_EXCEED',
      message: `分配数量不得超过需求数量 ${demand.quantity}`,
    });
  }

  return { ok: issues.length === 0, issues };
}

/* ------------------------------ 幂等键 ------------------------------ */

export function buildIdempotencyKey(payload: AllocationPayload): string {
  return [
    payload.demandId,
    payload.lineCode,
    payload.plannedStart,
    payload.plannedEnd,
    String(payload.quantity),
    payload.operator,
  ].join('|');
}

/* ------------------------------ 页面组件 ------------------------------ */

export interface ProductionAllocationPageProps {
  api: ProductionAllocationApi;
}

type SubmitState =
  | { kind: 'idle' }
  | { kind: 'submitting' }
  | { kind: 'success'; result: AllocationResult }
  | { kind: 'error'; code: string; message: string };

const EMPTY_FORM = {
  lineCode: '',
  plannedStart: '',
  plannedEnd: '',
  quantity: '',
  operator: '',
};

export const ProductionAllocationPage: React.FC<ProductionAllocationPageProps> = ({ api }) => {
  const [demands, setDemands] = useState<ProductionDemand[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [issues, setIssues] = useState<ValidationIssue[]>([]);
  const [submit, setSubmit] = useState<SubmitState>({ kind: 'idle' });
  const [submittedKeys, setSubmittedKeys] = useState<Record<string, AllocationResult>>({});

  const reload = useCallback(async (): Promise<void> => {
    setLoading(true);
    setLoadError(null);
    try {
      const items = await api.listDemands();
      setDemands(items);
    } catch (err) {
      const e = err as Partial<ApiErrorShape>;
      setLoadError(e.message ?? '加载生产需求失败');
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const selected = useMemo<ProductionDemand | undefined>(
    () => demands.find((d) => d.id === selectedId),
    [demands, selectedId],
  );

  const onSelect = useCallback((demand: ProductionDemand): void => {
    setSelectedId(demand.id);
    setForm({ ...EMPTY_FORM, quantity: String(demand.quantity) });
    setIssues([]);
    setSubmit({ kind: 'idle' });
  }, []);

  const onFieldChange = useCallback(
    (field: keyof typeof EMPTY_FORM) =>
      (ev: React.ChangeEvent<HTMLInputElement>): void => {
        const value = ev.target.value;
        setForm((prev) => ({ ...prev, [field]: value }));
      },
    [],
  );

  const onSubmit = useCallback(
    async (ev: React.FormEvent<HTMLFormElement>): Promise<void> => {
      ev.preventDefault();
      if (!selected) {
        setIssues([{ field: 'demandId', code: 'E_REQUIRED', message: '请先选择生产需求' }]);
        return;
      }
      const quantityNum = Number(form.quantity);
      const payload: AllocationPayload = {
        demandId: selected.id,
        lineCode: form.lineCode.trim(),
        plannedStart: form.plannedStart.trim(),
        plannedEnd: form.plannedEnd.trim(),
        quantity: Number.isFinite(quantityNum) ? quantityNum : Number.NaN,
        operator: form.operator.trim(),
      };
      const outcome = validateAllocationPayload(payload, selected);
      setIssues(outcome.issues);
      if (!outcome.ok) {
        setSubmit({ kind: 'error', code: 'E_VALIDATION', message: '表单校验未通过' });
        return;
      }

      const key = buildIdempotencyKey(payload);
      const existing = submittedKeys[key];
      if (existing) {
        setSubmit({ kind: 'success', result: existing });
        return;
      }

      setSubmit({ kind: 'submitting' });
      try {
        const result = await api.allocate(payload);
        setSubmittedKeys((prev) => ({ ...prev, [key]: result }));
        setSubmit({ kind: 'success', result });
        setDemands((prev) =>
          prev.map((d) => (d.id === result.demandId ? { ...d, status: 'ALLOCATED' } : d)),
        );
      } catch (err) {
        const e = err as Partial<ApiErrorShape>;
        setSubmit({
          kind: 'error',
          code: e.code ?? 'E_UNKNOWN',
          message: e.message ?? '提交分配失败',
        });
      }
    },
    [api, form, selected, submittedKeys],
  );

  return (
    <div className="page-production-allocation" data-testid="page-production-allocation">
      <header className="page-header">
        <h1>安排生产需求</h1>
        <button type="button" onClick={() => void reload()} disabled={loading}>
          刷新
        </button>
      </header>

      {loadError ? (
        <div className="alert alert-error" role="alert" data-testid="load-error">
          {loadError}
        </div>
      ) : null}

      <section className="demand-list" aria-label="生产需求列表">
        {loading ? (
          <p data-testid="loading">加载中…</p>
        ) : demands.length === 0 ? (
          <p data-testid="empty">暂无待安排的生产需求</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>需求单号</th>
                <th>产品编码</th>
                <th>产品名称</th>
                <th>数量</th>
                <th>交期</th>
                <th>状态</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {demands.map((d) => (
                <tr
                  key={d.id}
                  data-testid={`demand-row-${d.id}`}
                  className={d.id === selectedId ? 'selected' : undefined}
                >
                  <td>{d.demandNo}</td>
                  <td>{d.productCode}</td>
                  <td>{d.productName}</td>
                  <td>
                    {d.quantity} {d.unit}
                  </td>
                  <td>{d.dueDate}</td>
                  <td>{d.status}</td>
                  <td>
                    <button type="button" onClick={() => onSelect(d)}>
                      安排生产
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {selected ? (
        <section className="allocation-form" aria-label="生产分配表单">
          <h2>分配：{selected.demandNo}</h2>
          <form onSubmit={(e) => void onSubmit(e)} noValidate>
            <label>
              产线编码
              <input
                name="lineCode"
                value={form.lineCode}
                onChange={onFieldChange('lineCode')}
                placeholder="如 LINE-A1"
              />
            </label>
            <label>
              计划开始
              <input
                name="plannedStart"
                value={form.plannedStart}
                onChange={onFieldChange('plannedStart')}
                placeholder="2025-01-01T08:00"
              />
            </label>
            <label>
              计划结束
              <input
                name="plannedEnd"
                value={form.plannedEnd}
                onChange={onFieldChange('plannedEnd')}
                placeholder="2025-01-01T18:00"
              />
            </label>
            <label>
              分配数量
              <input
                name="quantity"
                value={form.quantity}
                onChange={onFieldChange('quantity')}
                inputMode="numeric"
              />
            </label>
            <label>
              操作人
              <input
                name="operator"
                value={form.operator}
                onChange={onFieldChange('operator')}
                placeholder="张三"
              />
            </label>
            <button type="submit" disabled={submit.kind === 'submitting'}>
              {submit.kind === 'submitting' ? '提交中…' : '提交分配'}
            </button>
          </form>

          {issues.length > 0 ? (
            <ul className="issues" data-testid="validation-issues">
              {issues.map((i) => (
                <li key={`${i.field}-${i.code}`}>
                  [{i.code}] {i.message}
                </li>
              ))}
            </ul>
          ) : null}

          {submit.kind === 'success' ? (
            <div className="alert alert-success" data-testid="submit-success">
              分配成功：{submit.result.allocationId}（产线 {submit.result.lineCode}）
            </div>
          ) : null}
          {submit.kind === 'error' ? (
            <div className="alert alert-error" role="alert" data-testid="submit-error">
              [{submit.code}] {submit.message}
            </div>
          ) : null}
        </section>
      ) : null}
    </div>
  );
};

export default ProductionAllocationPage;
