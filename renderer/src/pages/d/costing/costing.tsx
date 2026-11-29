import React, { useCallback, useEffect, useMemo, useState } from 'react';

export interface CostLine {
  id: string;
  itemCode: string;
  itemName: string;
  qty: number;
  unitCost: number;
  amount: number;
  source: string;
}

export interface CostingDraft {
  workOrderNo: string;
  costSource: string;
  currency: string;
  lines: CostLine[];
  totalAmount: number;
  calculatedAt: string;
}

export interface CostingApi {
  calculateDraft(workOrderNo: string, costSource: string): Promise<CostingDraft>;
}

export type CostingErrorCode =
  | 'INVALID_WORK_ORDER_NO'
  | 'INVALID_COST_SOURCE'
  | 'DUPLICATE_SUBMIT'
  | 'API_ERROR';

export interface CostingError {
  code: CostingErrorCode;
  message: string;
}

export interface CostingPageProps {
  api: CostingApi;
  initialWorkOrderNo?: string;
  initialCostSource?: string;
}

const WORK_ORDER_PATTERN = /^PO-\d{4}-\d{2,}$/;
const COST_SOURCE_PATTERN = /^[A-Za-z][A-Za-z0-9_-]{1,31}$/;

export function validateCostingInput(
  workOrderNo: string,
  costSource: string,
): CostingError | null {
  const wo = workOrderNo.trim();
  const cs = costSource.trim();
  if (!WORK_ORDER_PATTERN.test(wo)) {
    return {
      code: 'INVALID_WORK_ORDER_NO',
      message: '工单号格式非法，应形如 PO-2026-26',
    };
  }
  if (!COST_SOURCE_PATTERN.test(cs)) {
    return {
      code: 'INVALID_COST_SOURCE',
      message: '成本来源非法，需为 2-32 位字母数字下划线连字符',
    };
  }
  return null;
}

export function formatAmount(value: number, currency: string): string {
  const safe = Number.isFinite(value) ? value : 0;
  return `${currency} ${safe.toFixed(2)}`;
}

export function CostingPage(props: CostingPageProps): JSX.Element {
  const { api, initialWorkOrderNo = 'PO-2026-26', initialCostSource = 'STANDARD' } = props;
  const [workOrderNo, setWorkOrderNo] = useState<string>(initialWorkOrderNo);
  const [costSource, setCostSource] = useState<string>(initialCostSource);
  const [draft, setDraft] = useState<CostingDraft | null>(null);
  const [error, setError] = useState<CostingError | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);

  const totalDisplay = useMemo<string>(() => {
    if (!draft) return formatAmount(0, 'CNY');
    return formatAmount(draft.totalAmount, draft.currency || 'CNY');
  }, [draft]);

  const runCalculate = useCallback(async (): Promise<void> => {
    const invalid = validateCostingInput(workOrderNo, costSource);
    if (invalid) {
      setError(invalid);
      return;
    }
    if (submitting) {
      setError({ code: 'DUPLICATE_SUBMIT', message: '正在计算中，请勿重复提交' });
      return;
    }
    setSubmitting(true);
    setLoading(true);
    setError(null);
    try {
      const result = await api.calculateDraft(workOrderNo.trim(), costSource.trim());
      setDraft(result);
    } catch (e) {
      const message = e instanceof Error ? e.message : '成本计算失败';
      setError({ code: 'API_ERROR', message });
    } finally {
      setLoading(false);
      setSubmitting(false);
    }
  }, [api, costSource, submitting, workOrderNo]);

  useEffect(() => {
    void runCalculate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <section className="costing-page" data-testid="costing-page">
      <header className="costing-page__header">
        <h1>成本核算</h1>
        <p className="costing-page__subtitle">工单 {workOrderNo} · 成本来源 {costSource}</p>
      </header>

      <form
        className="costing-page__form"
        onSubmit={(ev) => {
          ev.preventDefault();
          void runCalculate();
        }}
      >
        <label htmlFor="costing-work-order">工单号</label>
        <input
          id="costing-work-order"
          data-testid="costing-work-order"
          value={workOrderNo}
          onChange={(ev) => setWorkOrderNo(ev.target.value)}
          placeholder="PO-2026-26"
        />

        <label htmlFor="costing-cost-source">成本来源</label>
        <input
          id="costing-cost-source"
          data-testid="costing-cost-source"
          value={costSource}
          onChange={(ev) => setCostSource(ev.target.value)}
          placeholder="STANDARD"
        />

        <button type="submit" data-testid="costing-submit" disabled={loading || submitting}>
          {loading ? '计算中…' : '计算成本'}
        </button>
      </form>

      {error ? (
        <div className="costing-page__error" data-testid="costing-error" role="alert">
          [{error.code}] {error.message}
        </div>
      ) : null}

      <div className="costing-page__summary" data-testid="costing-summary">
        <span>合计：</span>
        <strong data-testid="costing-total">{totalDisplay}</strong>
      </div>

      <table className="costing-page__table" data-testid="costing-table">
        <thead>
          <tr>
            <th>物料编码</th>
            <th>物料名称</th>
            <th>数量</th>
            <th>单位成本</th>
            <th>金额</th>
            <th>来源</th>
          </tr>
        </thead>
        <tbody>
          {draft && draft.lines.length > 0 ? (
            draft.lines.map((line) => (
              <tr key={line.id} data-testid={`costing-row-${line.id}`}>
                <td>{line.itemCode}</td>
                <td>{line.itemName}</td>
                <td>{line.qty}</td>
                <td>{formatAmount(line.unitCost, draft.currency || 'CNY')}</td>
                <td>{formatAmount(line.amount, draft.currency || 'CNY')}</td>
                <td>{line.source}</td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={6} data-testid="costing-empty">
                暂无成本明细
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </section>
  );
}

export default CostingPage;
