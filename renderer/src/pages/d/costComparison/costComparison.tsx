import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * D.page.costComparison (module TNET, domain page)
 *
 * 成本草算与参考方案对比页面。
 * 通过类型化 HTTP 客户端调用真实后端 API：
 *   - POST /api/cost/calculateDraft  (T-cost.calculateDraft)
 *   - GET  /api/cost/referencePlans (参考方案列表)
 *
 * 本文件同时包含：
 *   - 输入校验（handler 层职责）
 *   - 业务编排（service 层职责）
 *   - 数据访问（repo 层职责，基于 fetch 的类型化客户端）
 * 以便在 renderer 侧保持单文件可测、可运行。
 */

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------

export interface CostDraftInput {
  /** 项目标识 */
  projectId: string;
  /** 面积（平方米），必须 > 0 */
  areaSqm: number;
  /** 单价（元/平方米），必须 >= 0 */
  unitPrice: number;
  /** 可选：参考方案 ID */
  referencePlanId?: string;
}

export interface CostDraftResult {
  draftId: string;
  totalCost: number;
  currency: string;
  breakdown: Array<{ name: string; amount: number }>;
}

export interface ReferencePlan {
  id: string;
  name: string;
  totalCost: number;
  currency: string;
}

export interface ComparisonRow {
  name: string;
  draftAmount: number;
  referenceAmount: number;
  delta: number;
}

export interface ComparisonView {
  draft: CostDraftResult;
  reference: ReferencePlan | null;
  rows: ComparisonRow[];
  totalDelta: number;
}

/** 统一错误码 */
export type CostComparisonErrorCode =
  | 'INVALID_INPUT'
  | 'NETWORK_ERROR'
  | 'SERVER_ERROR'
  | 'NOT_FOUND';

export class CostComparisonError extends Error {
  public readonly code: CostComparisonErrorCode;
  public readonly status?: number;

  constructor(code: CostComparisonErrorCode, message: string, status?: number) {
    super(message);
    this.name = 'CostComparisonError';
    this.code = code;
    this.status = status;
  }
}

// ---------------------------------------------------------------------------
// 输入校验（handler 层）
// ---------------------------------------------------------------------------

export function validateDraftInput(input: unknown): CostDraftInput {
  if (typeof input !== 'object' || input === null) {
    throw new CostComparisonError('INVALID_INPUT', '输入必须为对象');
  }
  const raw = input as Record<string, unknown>;

  const projectId = raw.projectId;
  if (typeof projectId !== 'string' || projectId.trim().length === 0) {
    throw new CostComparisonError('INVALID_INPUT', 'projectId 必须为非空字符串');
  }

  const areaSqm = raw.areaSqm;
  if (typeof areaSqm !== 'number' || !Number.isFinite(areaSqm) || areaSqm <= 0) {
    throw new CostComparisonError('INVALID_INPUT', 'areaSqm 必须为大于 0 的数字');
  }

  const unitPrice = raw.unitPrice;
  if (typeof unitPrice !== 'number' || !Number.isFinite(unitPrice) || unitPrice < 0) {
    throw new CostComparisonError('INVALID_INPUT', 'unitPrice 必须为不小于 0 的数字');
  }

  const referencePlanId = raw.referencePlanId;
  if (
    referencePlanId !== undefined &&
    (typeof referencePlanId !== 'string' || referencePlanId.trim().length === 0)
  ) {
    throw new CostComparisonError('INVALID_INPUT', 'referencePlanId 若提供必须为非空字符串');
  }

  return {
    projectId: projectId.trim(),
    areaSqm,
    unitPrice,
    ...(typeof referencePlanId === 'string' ? { referencePlanId: referencePlanId.trim() } : {}),
  };
}

// ---------------------------------------------------------------------------
// 数据访问（repo 层）：类型化 HTTP 客户端，接真 API
// ---------------------------------------------------------------------------

export interface HttpClient {
  post<T>(path: string, body: unknown): Promise<T>;
  get<T>(path: string): Promise<T>;
}

/** 基于全局 fetch 的默认客户端实现 */
export function createFetchHttpClient(baseUrl = ''): HttpClient {
  const request = async <T,>(method: 'GET' | 'POST', path: string, body?: unknown): Promise<T> => {
    let res: Response;
    try {
      res = await fetch(`${baseUrl}${path}`, {
        method,
        headers: { 'Content-Type': 'application/json' },
        ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
      });
    } catch (err) {
      throw new CostComparisonError(
        'NETWORK_ERROR',
        `网络请求失败: ${err instanceof Error ? err.message : String(err)}`,
      );
    }

    if (res.status === 404) {
      throw new CostComparisonError('NOT_FOUND', `资源不存在: ${path}`, 404);
    }
    if (!res.ok) {
      throw new CostComparisonError('SERVER_ERROR', `服务端错误: ${res.status}`, res.status);
    }
    return (await res.json()) as T;
  };

  return {
    post:<T,>(path: string, body: unknown) => request<T>('POST', path, body),
    get:<T,>(path: string) => request<T>('GET', path),
  };
}

// ---------------------------------------------------------------------------
// 业务编排（service 层）
// ---------------------------------------------------------------------------

export interface CostComparisonService {
  calculateDraft(input: CostDraftInput): Promise<CostDraftResult>;
  listReferencePlans(): Promise<ReferencePlan[]>;
  buildComparison(draft: CostDraftResult, reference: ReferencePlan | null): ComparisonView;
}

export function createCostComparisonService(client: HttpClient): CostComparisonService {
  return {
    async calculateDraft(input: CostDraftInput): Promise<CostDraftResult> {
      const validated = validateDraftInput(input);
      const result = await client.post<CostDraftResult>('/api/cost/calculateDraft', validated);
      if (!result || typeof result.totalCost !== 'number') {
        throw new CostComparisonError('SERVER_ERROR', '服务端返回数据格式非法');
      }
      return result;
    },

    async listReferencePlans(): Promise<ReferencePlan[]> {
      const plans = await client.get<ReferencePlan[]>('/api/cost/referencePlans');
      if (!Array.isArray(plans)) {
        throw new CostComparisonError('SERVER_ERROR', '参考方案列表格式非法');
      }
      return plans;
    },

    buildComparison(draft: CostDraftResult, reference: ReferencePlan | null): ComparisonView {
      const refMap = new Map<string, number>();
      if (reference) {
        // 参考方案仅提供总额，按草算明细名称均摊展示差异
        const names = draft.breakdown.map((b) => b.name);
        const per = names.length > 0 ? reference.totalCost / names.length : 0;
        for (const name of names) {
          refMap.set(name, per);
        }
      }

      const rows: ComparisonRow[] = draft.breakdown.map((item) => {
        const referenceAmount = refMap.get(item.name) ?? 0;
        return {
          name: item.name,
          draftAmount: item.amount,
          referenceAmount,
          delta: item.amount - referenceAmount,
        };
      });

      const totalDelta = reference ? draft.totalCost - reference.totalCost : draft.totalCost;

      return { draft, reference, rows, totalDelta };
    },
  };
}

// ---------------------------------------------------------------------------
// React 页面组件
// ---------------------------------------------------------------------------

export interface CostComparisonPageProps {
  /** 可注入的 HTTP 客户端（默认使用 fetch 客户端接真 API） */
  client?: HttpClient;
}

export function CostComparisonPage({ client }: CostComparisonPageProps): React.ReactElement {
  const httpClient = useMemo(() => client ?? createFetchHttpClient(), [client]);
  const service = useMemo(() => createCostComparisonService(httpClient), [httpClient]);

  const [projectId, setProjectId] = useState('');
  const [areaSqm, setAreaSqm] = useState('100');
  const [unitPrice, setUnitPrice] = useState('1000');
  const [referencePlanId, setReferencePlanId] = useState('');

  const [plans, setPlans] = useState<ReferencePlan[]>([]);
  const [view, setView] = useState<ComparisonView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    service
      .listReferencePlans()
      .then((list) => {
        if (!cancelled) setPlans(list);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : String(err));
        }
      });
    return () => {
      cancelled = true;
    };
  }, [service]);

  const onSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setError(null);
      setLoading(true);
      try {
        const input: CostDraftInput = {
          projectId,
          areaSqm: Number(areaSqm),
          unitPrice: Number(unitPrice),
          ...(referencePlanId ? { referencePlanId } : {}),
        };
        const draft = await service.calculateDraft(input);
        const reference = plans.find((p) => p.id === referencePlanId) ?? null;
        setView(service.buildComparison(draft, reference));
      } catch (err: unknown) {
        if (err instanceof CostComparisonError) {
          setError(`[${err.code}] ${err.message}`);
        } else {
          setError(err instanceof Error ? err.message : String(err));
        }
      } finally {
        setLoading(false);
      }
    },
    [projectId, areaSqm, unitPrice, referencePlanId, plans, service],
  );

  return (
    <div className="cost-comparison-page" data-testid="cost-comparison-page">
      <h1>成本草算与参考方案对比</h1>

      <form onSubmit={onSubmit} data-testid="cost-comparison-form">
        <label>
          项目 ID
          <input
            data-testid="input-projectId"
            value={projectId}
            onChange={(e) => setProjectId(e.target.value)}
            placeholder="project-001"
          />
        </label>
        <label>
          面积 (㎡)
          <input
            data-testid="input-areaSqm"
            type="number"
            value={areaSqm}
            onChange={(e) => setAreaSqm(e.target.value)}
          />
        </label>
        <label>
          单价 (元/㎡)
          <input
            data-testid="input-unitPrice"
            type="number"
            value={unitPrice}
            onChange={(e) => setUnitPrice(e.target.value)}
          />
        </label>
        <label>
          参考方案
          <select
            data-testid="select-referencePlan"
            value={referencePlanId}
            onChange={(e) => setReferencePlanId(e.target.value)}
          >
            <option value="">（不对比）</option>
            {plans.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" disabled={loading} data-testid="btn-submit">
          {loading ? '计算中…' : '计算并对比'}
        </button>
      </form>

      {error ? (
        <div className="error" role="alert" data-testid="error-message">
          {error}
        </div>
      ) : null}

      {view ? (
        <section data-testid="comparison-result">
          <h2>对比结果</h2>
          <p data-testid="draft-total">
            草算总额：{view.draft.totalCost} {view.draft.currency}
          </p>
          {view.reference ? (
            <p data-testid="reference-total">
              参考方案：{view.reference.name} / {view.reference.totalCost} {view.reference.currency}
            </p>
          ) : null}
          <p data-testid="total-delta">差额：{view.totalDelta}</p>
          <table>
            <thead>
              <tr>
                <th>项目</th>
                <th>草算</th>
                <th>参考</th>
                <th>差额</th>
              </tr>
            </thead>
            <tbody>
              {view.rows.map((row) => (
                <tr key={row.name}>
                  <td>{row.name}</td>
                  <td>{row.draftAmount}</td>
                  <td>{row.referenceAmount}</td>
                  <td>{row.delta}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : null}
    </div>
  );
}

export default CostComparisonPage;
