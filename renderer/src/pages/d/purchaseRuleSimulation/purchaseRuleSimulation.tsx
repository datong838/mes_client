import React, { useCallback, useEffect, useMemo, useState } from 'react';

export interface PurchaseRuleSimulationInput {
  supplierId: string;
  categoryCode: string;
  amount: number;
  currency: string;
  quantity: number;
}

export interface PurchaseRuleSimulationResult {
  ruleId: string;
  ruleName: string;
  matched: boolean;
  approvalLevel: number;
  approvers: string[];
  reason: string;
}

export interface PurchaseRuleSimulationResponse {
  requestId: string;
  input: PurchaseRuleSimulationInput;
  results: PurchaseRuleSimulationResult[];
  finalApprovalLevel: number;
  simulatedAt: string;
}

export interface ApiErrorShape {
  code: string;
  message: string;
}

export class PurchaseRuleSimulationApiError extends Error {
  public readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'PurchaseRuleSimulationApiError';
    this.code = code;
  }
}

export interface HttpClientLike {
  post<TResponse>(path: string, body: unknown): Promise<TResponse>;
}

export const PURCHASE_RULE_SIMULATION_ENDPOINT = '/api/tnet/purchase/rule/simulate';

export interface ValidationIssue {
  field: string;
  message: string;
}

export function validateSimulationInput(input: PurchaseRuleSimulationInput): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  if (!input.supplierId || input.supplierId.trim().length === 0) {
    issues.push({ field: 'supplierId', message: '供应商不能为空' });
  }
  if (!input.categoryCode || input.categoryCode.trim().length === 0) {
    issues.push({ field: 'categoryCode', message: '采购品类不能为空' });
  }
  if (!Number.isFinite(input.amount) || input.amount <= 0) {
    issues.push({ field: 'amount', message: '采购金额必须为正数' });
  }
  if (!Number.isFinite(input.quantity) || input.quantity <= 0 || !Number.isInteger(input.quantity)) {
    issues.push({ field: 'quantity', message: '采购数量必须为正整数' });
  }
  if (!input.currency || !/^[A-Z]{3}$/.test(input.currency)) {
    issues.push({ field: 'currency', message: '币种必须为三位大写字母' });
  }
  return issues;
}

export function buildIdempotencyKey(input: PurchaseRuleSimulationInput): string {
  return [
    input.supplierId.trim(),
    input.categoryCode.trim(),
    input.amount.toFixed(2),
    input.currency.trim().toUpperCase(),
    String(input.quantity),
  ].join('|');
}

export interface SimulationServiceDeps {
  http: HttpClientLike;
  now?: () => string;
}

export interface SimulationService {
  simulate(input: PurchaseRuleSimulationInput): Promise<PurchaseRuleSimulationResponse>;
}

export function createSimulationService(deps: SimulationServiceDeps): SimulationService {
  const now = deps.now ?? (() => new Date().toISOString());
  const inflight = new Map<string, Promise<PurchaseRuleSimulationResponse>>();
  const cache = new Map<string, PurchaseRuleSimulationResponse>();

  return {
    async simulate(input: PurchaseRuleSimulationInput): Promise<PurchaseRuleSimulationResponse> {
      const issues = validateSimulationInput(input);
      if (issues.length > 0) {
        throw new PurchaseRuleSimulationApiError(
          'INVALID_INPUT',
          issues.map((i) => `${i.field}: ${i.message}`).join('; '),
        );
      }
      const key = buildIdempotencyKey(input);
      const cached = cache.get(key);
      if (cached) {
        return cached;
      }
      const pending = inflight.get(key);
      if (pending) {
        return pending;
      }
      const payload: PurchaseRuleSimulationInput = {
        supplierId: input.supplierId.trim(),
        categoryCode: input.categoryCode.trim(),
        amount: Number(input.amount.toFixed(2)),
        currency: input.currency.trim().toUpperCase(),
        quantity: input.quantity,
      };
      const task = (async () => {
        try {
          const response = await deps.http.post<PurchaseRuleSimulationResponse>(
            PURCHASE_RULE_SIMULATION_ENDPOINT,
            { ...payload, idempotencyKey: key, requestedAt: now() },
          );
          if (!response || !Array.isArray(response.results)) {
            throw new PurchaseRuleSimulationApiError('BAD_RESPONSE', '服务端返回数据格式不正确');
          }
          cache.set(key, response);
          return response;
        } catch (err) {
          if (err instanceof PurchaseRuleSimulationApiError) {
            throw err;
          }
          const message = err instanceof Error ? err.message : '未知错误';
          throw new PurchaseRuleSimulationApiError('NETWORK_ERROR', message);
        } finally {
          inflight.delete(key);
        }
      })();
      inflight.set(key, task);
      return task;
    },
  };
}

export interface PurchaseRuleSimulationPageProps {
  http: HttpClientLike;
}

const defaultInput: PurchaseRuleSimulationInput = {
  supplierId: '',
  categoryCode: '',
  amount: 0,
  currency: 'CNY',
  quantity: 1,
};

export function PurchaseRuleSimulationPage(props: PurchaseRuleSimulationPageProps): JSX.Element {
  const service = useMemo(() => createSimulationService({ http: props.http }), [props.http]);
  const [form, setForm] = useState<PurchaseRuleSimulationInput>(defaultInput);
  const [issues, setIssues] = useState<ValidationIssue[]>([]);
  const [result, setResult] = useState<PurchaseRuleSimulationResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);

  useEffect(() => {
    setIssues([]);
  }, [form]);

  const onSubmit = useCallback(
    async (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      const localIssues = validateSimulationInput(form);
      setIssues(localIssues);
      if (localIssues.length > 0) {
        setError(null);
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const response = await service.simulate(form);
        setResult(response);
      } catch (err) {
        if (err instanceof PurchaseRuleSimulationApiError) {
          setError(`${err.code}: ${err.message}`);
        } else {
          setError(err instanceof Error ? err.message : '试算失败');
        }
      } finally {
        setLoading(false);
      }
    },
    [form, service],
  );

  return (
    <div className="purchase-rule-simulation-page" data-testid="purchase-rule-simulation-page">
      <header className="page-header">
        <h1>采购金额审核规则试算</h1>
        <p className="page-subtitle">输入采购要素，试算命中的审核规则与审批层级</p>
      </header>
      <form className="simulation-form" onSubmit={onSubmit} noValidate>
        <label>
          供应商
          <input
            name="supplierId"
            value={form.supplierId}
            onChange={(e) => setForm({ ...form, supplierId: e.target.value })}
          />
        </label>
        <label>
          采购品类
          <input
            name="categoryCode"
            value={form.categoryCode}
            onChange={(e) => setForm({ ...form, categoryCode: e.target.value })}
          />
        </label>
        <label>
          采购金额
          <input
            name="amount"
            type="number"
            value={String(form.amount)}
            onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })}
          />
        </label>
        <label>
          币种
          <input
            name="currency"
            value={form.currency}
            onChange={(e) => setForm({ ...form, currency: e.target.value })}
          />
        </label>
        <label>
          数量
          <input
            name="quantity"
            type="number"
            value={String(form.quantity)}
            onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })}
          />
        </label>
        <button type="submit" disabled={loading}>
          {loading ? '试算中…' : '开始试算'}
        </button>
      </form>
      {issues.length > 0 && (
        <ul className="validation-issues" data-testid="validation-issues">
          {issues.map((issue) => (
            <li key={issue.field}>{`${issue.field}: ${issue.message}`}</li>
          ))}
        </ul>
      )}
      {error && (
        <div className="error-banner" data-testid="error-banner">
          {error}
        </div>
      )}
      {result && (
        <section className="simulation-result" data-testid="simulation-result">
          <h2>试算结果</h2>
          <p>{`最终审批层级：${result.finalApprovalLevel}`}</p>
          <table>
            <thead>
              <tr>
                <th>规则</th>
                <th>是否命中</th>
                <th>审批层级</th>
                <th>审批人</th>
                <th>说明</th>
              </tr>
            </thead>
            <tbody>
              {result.results.map((r) => (
                <tr key={r.ruleId}>
                  <td>{r.ruleName}</td>
                  <td>{r.matched ? '是' : '否'}</td>
                  <td>{r.approvalLevel}</td>
                  <td>{r.approvers.join('、')}</td>
                  <td>{r.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
}

export default PurchaseRuleSimulationPage;
