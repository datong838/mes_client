import React, { useCallback, useEffect, useMemo, useState } from 'react';

export interface ProcurementRequirement {
  id: string;
  title: string;
  quantity: number;
  unit: string;
  status: 'draft' | 'open' | 'quoted' | 'adopted' | 'closed';
  createdAt: string;
}

export interface SupplierQuotation {
  id: string;
  requirementId: string;
  supplierName: string;
  unitPrice: number;
  currency: string;
  leadTimeDays: number;
  adopted: boolean;
  createdAt: string;
}

export interface ProcurementApi {
  listRequirements(): Promise<ProcurementRequirement[]>;
  listQuotations(requirementId: string): Promise<SupplierQuotation[]>;
  adoptQuotation(quotationId: string): Promise<SupplierQuotation>;
}

export interface ProcurementPageProps {
  api: ProcurementApi;
}

export type LoadState = 'idle' | 'loading' | 'ready' | 'error';

export interface ProcurementPageState {
  state: LoadState;
  errorCode: string | null;
  requirements: ProcurementRequirement[];
  selectedRequirementId: string | null;
  quotations: SupplierQuotation[];
  adoptingId: string | null;
}

export const PROCUREMENT_ERROR_CODES = {
  INVALID_API: 'E_INVALID_API',
  LOAD_REQUIREMENTS_FAILED: 'E_LOAD_REQUIREMENTS_FAILED',
  LOAD_QUOTATIONS_FAILED: 'E_LOAD_QUOTATIONS_FAILED',
  ADOPT_FAILED: 'E_ADOPT_FAILED',
  INVALID_QUOTATION_ID: 'E_INVALID_QUOTATION_ID',
} as const;

export type ProcurementErrorCode =
  (typeof PROCUREMENT_ERROR_CODES)[keyof typeof PROCUREMENT_ERROR_CODES];

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

export function validateProcurementApi(api: unknown): ProcurementErrorCode | null {
  if (api === null || typeof api !== 'object') {
    return PROCUREMENT_ERROR_CODES.INVALID_API;
  }
  const candidate = api as Partial<ProcurementApi>;
  if (
    typeof candidate.listRequirements !== 'function' ||
    typeof candidate.listQuotations !== 'function' ||
    typeof candidate.adoptQuotation !== 'function'
  ) {
    return PROCUREMENT_ERROR_CODES.INVALID_API;
  }
  return null;
}

export function validateQuotationId(quotationId: unknown): ProcurementErrorCode | null {
  if (!isNonEmptyString(quotationId)) {
    return PROCUREMENT_ERROR_CODES.INVALID_QUOTATION_ID;
  }
  return null;
}

export function formatMoney(amount: number, currency: string): string {
  if (!Number.isFinite(amount)) {
    return '-';
  }
  return `${amount.toFixed(2)} ${currency}`;
}

export function sortQuotations(quotations: SupplierQuotation[]): SupplierQuotation[] {
  return [...quotations].sort((a, b) => {
    if (a.adopted !== b.adopted) {
      return a.adopted ? -1 : 1;
    }
    if (a.unitPrice !== b.unitPrice) {
      return a.unitPrice - b.unitPrice;
    }
    return a.supplierName.localeCompare(b.supplierName);
  });
}

export function ProcurementPage({ api }: ProcurementPageProps): JSX.Element {
  const [state, setState] = useState<ProcurementPageState>({
    state: 'idle',
    errorCode: null,
    requirements: [],
    selectedRequirementId: null,
    quotations: [],
    adoptingId: null,
  });

  const loadRequirements = useCallback(async (): Promise<void> => {
    const apiError = validateProcurementApi(api);
    if (apiError !== null) {
      setState((prev) => ({ ...prev, state: 'error', errorCode: apiError }));
      return;
    }
    setState((prev) => ({ ...prev, state: 'loading', errorCode: null }));
    try {
      const requirements = await api.listRequirements();
      const first = requirements.length > 0 ? requirements[0] : null;
      setState((prev) => ({
        ...prev,
        state: 'ready',
        errorCode: null,
        requirements,
        selectedRequirementId: first !== null ? first.id : null,
        quotations: [],
      }));
    } catch {
      setState((prev) => ({
        ...prev,
        state: 'error',
        errorCode: PROCUREMENT_ERROR_CODES.LOAD_REQUIREMENTS_FAILED,
      }));
    }
  }, [api]);

  const loadQuotations = useCallback(
    async (requirementId: string): Promise<void> => {
      if (!isNonEmptyString(requirementId)) {
        setState((prev) => ({
          ...prev,
          errorCode: PROCUREMENT_ERROR_CODES.LOAD_QUOTATIONS_FAILED,
        }));
        return;
      }
      try {
        const quotations = await api.listQuotations(requirementId);
        setState((prev) => ({
          ...prev,
          errorCode: null,
          quotations: sortQuotations(quotations),
        }));
      } catch {
        setState((prev) => ({
          ...prev,
          errorCode: PROCUREMENT_ERROR_CODES.LOAD_QUOTATIONS_FAILED,
        }));
      }
    },
    [api],
  );

  const handleSelectRequirement = useCallback(
    (requirementId: string): void => {
      setState((prev) => ({ ...prev, selectedRequirementId: requirementId, quotations: [] }));
      void loadQuotations(requirementId);
    },
    [loadQuotations],
  );

  const handleAdopt = useCallback(
    async (quotationId: string): Promise<void> => {
      const idError = validateQuotationId(quotationId);
      if (idError !== null) {
        setState((prev) => ({ ...prev, errorCode: idError }));
        return;
      }
      setState((prev) => ({ ...prev, adoptingId: quotationId, errorCode: null }));
      try {
        const adopted = await api.adoptQuotation(quotationId);
        setState((prev) => ({
          ...prev,
          adoptingId: null,
          quotations: sortQuotations(
            prev.quotations.map((q) =>
              q.id === adopted.id
                ? adopted
                : q.requirementId === adopted.requirementId
                  ? { ...q, adopted: false }
                  : q,
            ),
          ),
        }));
      } catch {
        setState((prev) => ({
          ...prev,
          adoptingId: null,
          errorCode: PROCUREMENT_ERROR_CODES.ADOPT_FAILED,
        }));
      }
    },
    [api],
  );

  useEffect(() => {
    void loadRequirements();
  }, [loadRequirements]);

  const selectedRequirement = useMemo(
    () => state.requirements.find((r) => r.id === state.selectedRequirementId) ?? null,
    [state.requirements, state.selectedRequirementId],
  );

  return (
    <div className="procurement-page" data-testid="procurement-page">
      <header className="procurement-page__header">
        <h1>采购需求与报价</h1>
        <button type="button" onClick={() => void loadRequirements()}>
          刷新
        </button>
      </header>
      {state.errorCode !== null ? (
        <div className="procurement-page__error" role="alert" data-testid="procurement-error">
          错误码：{state.errorCode}
        </div>
      ) : null}
      {state.state === 'loading' ? (
        <div data-testid="procurement-loading">加载中…</div>
      ) : null}
      <div className="procurement-page__body">
        <section className="procurement-page__requirements" aria-label="采购需求列表">
          <h2>采购需求</h2>
          {state.requirements.length === 0 && state.state === 'ready' ? (
            <p data-testid="procurement-empty">暂无采购需求</p>
          ) : null}
          <ul>
            {state.requirements.map((req) => (
              <li
                key={req.id}
                data-testid={`requirement-${req.id}`}
                className={
                  req.id === state.selectedRequirementId
                    ? 'procurement-page__requirement procurement-page__requirement--active'
                    : 'procurement-page__requirement'
                }
              >
                <button type="button" onClick={() => handleSelectRequirement(req.id)}>
                  <span className="procurement-page__requirement-title">{req.title}</span>
                  <span className="procurement-page__requirement-meta">
                    {req.quantity} {req.unit} · {req.status}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
        <section className="procurement-page__quotations" aria-label="供应商报价列表">
          <h2>供应商报价{selectedRequirement !== null ? `：${selectedRequirement.title}` : ''}</h2>
          {state.quotations.length === 0 ? (
            <p data-testid="quotation-empty">暂无报价</p>
          ) : null}
          <table>
            <thead>
              <tr>
                <th>供应商</th>
                <th>单价</th>
                <th>交期(天)</th>
                <th>状态</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {state.quotations.map((q) => (
                <tr key={q.id} data-testid={`quotation-${q.id}`}>
                  <td>{q.supplierName}</td>
                  <td>{formatMoney(q.unitPrice, q.currency)}</td>
                  <td>{q.leadTimeDays}</td>
                  <td>{q.adopted ? '已采纳' : '待定'}</td>
                  <td>
                    <button
                      type="button"
                      disabled={q.adopted || state.adoptingId !== null}
                      onClick={() => void handleAdopt(q.id)}
                    >
                      {q.adopted ? '已采纳' : state.adoptingId === q.id ? '采纳中…' : '采纳'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </div>
  );
}

export default ProcurementPage;
